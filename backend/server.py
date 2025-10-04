from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import asyncio
from agents.discovery_agent import DiscoveryAgent
from agents.filter_agent import FilterAgent
from agents.verification_agent import VerificationAgent
from agents.contact_agent import ContactAgent
from agents.signals_agent import SignalsAgent
from agents.drafting_agent import DraftingAgent
from agents.outreach_agent import OutreachAgent
from agents.feedback_agent import FeedbackAgent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Job Radar", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Initialize agents
discovery_agent = DiscoveryAgent(db)
filter_agent = FilterAgent()
verification_agent = VerificationAgent()
contact_agent = ContactAgent()
signals_agent = SignalsAgent()
drafting_agent = DraftingAgent()
outreach_agent = OutreachAgent(db)
feedback_agent = FeedbackAgent(db)

# ==================== Models ====================

class CandidateProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    graduation: str
    skills: List[str]
    projects: List[Dict[str, str]]
    one_line: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CandidateProfileCreate(BaseModel):
    name: str
    graduation: str
    skills: List[str]
    projects: List[Dict[str, str]]
    one_line: str

class JobEntry(BaseModel):
    job_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_name: str
    title: str
    url: str
    jd_text: str = ""
    posting_date: Optional[str] = None
    country: str = ""
    role_tags: List[str] = []
    intake_year: int = 2026
    training_flag: bool = False
    verified: bool = False
    verification_reasons: List[str] = []
    hr_email: Optional[str] = None
    hr_name: Optional[str] = None
    news_snippet: Optional[str] = None
    match_score: float = 0.0
    status: str = "Discovered"  # Discovered, Filtered, Verified, Draft Ready, Approved, Sent, Replied
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DraftEntry(BaseModel):
    draft_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    subjects: List[str] = []
    drafts: List[Dict[str, str]] = []
    day30: str = ""
    resume_blurb: str = ""
    status: str = "Pending Review"  # Pending Review, Approved, Rejected, Sent
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OutreachLog(BaseModel):
    log_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    job_id: str
    draft_id: str
    recipient_email: str
    subject: str
    body: str
    sent_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    opened: bool = False
    replied: bool = False
    interview_scheduled: bool = False

class DiscoveryRequest(BaseModel):
    target_roles: List[str] = ["Data Analyst", "ML Engineer", "Python Developer", "DevOps Engineer"]
    target_countries: List[str] = ["Germany", "UAE", "Singapore", "Japan", "Poland", "India"]
    intake_year: int = 2026
    max_results: int = 10

class DraftApproval(BaseModel):
    draft_id: str
    approved: bool
    edited_subject: Optional[str] = None
    edited_body: Optional[str] = None

# ==================== Routes ====================

@api_router.get("/")
async def root():
    return {"message": "Job Radar API is running", "version": "1.0.0"}

# Candidate Profile Routes
@api_router.post("/candidate", response_model=CandidateProfile)
async def create_candidate(candidate: CandidateProfileCreate):
    """Create or update candidate profile"""
    profile = CandidateProfile(**candidate.dict())
    await db.candidates.delete_many({})  # Keep only one profile for now
    await db.candidates.insert_one(profile.dict())
    return profile

@api_router.get("/candidate", response_model=Optional[CandidateProfile])
async def get_candidate():
    """Get current candidate profile"""
    candidate = await db.candidates.find_one()
    if candidate:
        return CandidateProfile(**candidate)
    return None

# Job Discovery & Pipeline Routes
@api_router.post("/discover")
async def start_discovery(request: DiscoveryRequest, background_tasks: BackgroundTasks):
    """Start job discovery process"""
    background_tasks.add_task(run_discovery_pipeline, request)
    return {"message": "Discovery started", "status": "running"}

@api_router.get("/jobs", response_model=List[JobEntry])
async def get_jobs(status: Optional[str] = None, verified: Optional[bool] = None):
    """Get all jobs with optional filtering"""
    query = {}
    if status:
        query["status"] = status
    if verified is not None:
        query["verified"] = verified
    
    jobs = await db.jobs.find(query).sort("created_at", -1).to_list(100)
    return [JobEntry(**job) for job in jobs]

@api_router.get("/jobs/{job_id}", response_model=JobEntry)
async def get_job(job_id: str):
    """Get specific job details"""
    job = await db.jobs.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobEntry(**job)

@api_router.delete("/jobs/{job_id}")
async def delete_job(job_id: str):
    """Delete a job entry"""
    result = await db.jobs.delete_one({"job_id": job_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"message": "Job deleted successfully"}

# Draft Routes
@api_router.get("/drafts", response_model=List[DraftEntry])
async def get_drafts(status: Optional[str] = None):
    """Get all drafts with optional filtering"""
    query = {}
    if status:
        query["status"] = status
    
    drafts = await db.drafts.find(query).sort("created_at", -1).to_list(100)
    return [DraftEntry(**draft) for draft in drafts]

@api_router.get("/drafts/job/{job_id}", response_model=Optional[DraftEntry])
async def get_draft_by_job(job_id: str):
    """Get draft for specific job"""
    draft = await db.drafts.find_one({"job_id": job_id})
    if draft:
        return DraftEntry(**draft)
    return None

@api_router.post("/drafts/{draft_id}/approve")
async def approve_draft(draft_id: str, approval: DraftApproval):
    """Approve or reject a draft"""
    draft = await db.drafts.find_one({"draft_id": draft_id})
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    
    if approval.approved:
        # Update draft with edits if provided
        if approval.edited_subject or approval.edited_body:
            update_data = {"status": "Approved"}
            if approval.edited_subject:
                draft["subjects"][0] = approval.edited_subject
            if approval.edited_body:
                draft["drafts"][0]["body"] = approval.edited_body
            await db.drafts.update_one({"draft_id": draft_id}, {"$set": draft})
        else:
            await db.drafts.update_one({"draft_id": draft_id}, {"$set": {"status": "Approved"}})
        
        # Update job status
        await db.jobs.update_one({"job_id": draft["job_id"]}, {"$set": {"status": "Approved"}})
    else:
        await db.drafts.update_one({"draft_id": draft_id}, {"$set": {"status": "Rejected"}})
    
    return {"message": "Draft updated", "status": "Approved" if approval.approved else "Rejected"}

@api_router.post("/drafts/{draft_id}/send")
async def send_draft(draft_id: str):
    """Send approved draft (manual send for MVP)"""
    draft = await db.drafts.find_one({"draft_id": draft_id})
    if not draft or draft["status"] != "Approved":
        raise HTTPException(status_code=400, detail="Draft must be approved first")
    
    job = await db.jobs.find_one({"job_id": draft["job_id"]})
    if not job or not job.get("hr_email"):
        raise HTTPException(status_code=400, detail="No HR email found for this job")
    
    # Create outreach log
    log = OutreachLog(
        job_id=draft["job_id"],
        draft_id=draft_id,
        recipient_email=job["hr_email"],
        subject=draft["subjects"][0],
        body=draft["drafts"][0]["body"]
    )
    await db.outreach_logs.insert_one(log.dict())
    
    # Update statuses
    await db.drafts.update_one({"draft_id": draft_id}, {"$set": {"status": "Sent"}})
    await db.jobs.update_one({"job_id": draft["job_id"]}, {"$set": {"status": "Sent"}})
    
    return {"message": "Draft marked as sent", "recipient": job["hr_email"]}

# Outreach & Analytics Routes
@api_router.get("/outreach", response_model=List[OutreachLog])
async def get_outreach_logs():
    """Get all outreach logs"""
    logs = await db.outreach_logs.find().sort("sent_at", -1).to_list(100)
    return [OutreachLog(**log) for log in logs]

@api_router.post("/outreach/{log_id}/update")
async def update_outreach_status(log_id: str, opened: bool = False, replied: bool = False, interview: bool = False):
    """Update outreach status"""
    update_data = {}
    if opened:
        update_data["opened"] = True
    if replied:
        update_data["replied"] = True
    if interview:
        update_data["interview_scheduled"] = True
    
    result = await db.outreach_logs.update_one({"log_id": log_id}, {"$set": update_data})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Log not found")
    
    return {"message": "Status updated"}

@api_router.get("/analytics")
async def get_analytics():
    """Get analytics dashboard data"""
    total_jobs = await db.jobs.count_documents({})
    verified_jobs = await db.jobs.count_documents({"verified": True})
    drafts_pending = await db.drafts.count_documents({"status": "Pending Review"})
    drafts_approved = await db.drafts.count_documents({"status": "Approved"})
    total_sent = await db.outreach_logs.count_documents({})
    total_replied = await db.outreach_logs.count_documents({"replied": True})
    total_interviews = await db.outreach_logs.count_documents({"interview_scheduled": True})
    
    reply_rate = (total_replied / total_sent * 100) if total_sent > 0 else 0
    interview_rate = (total_interviews / total_sent * 100) if total_sent > 0 else 0
    
    return {
        "total_jobs": total_jobs,
        "verified_jobs": verified_jobs,
        "drafts_pending": drafts_pending,
        "drafts_approved": drafts_approved,
        "total_sent": total_sent,
        "total_replied": total_replied,
        "total_interviews": total_interviews,
        "reply_rate": round(reply_rate, 2),
        "interview_rate": round(interview_rate, 2)
    }

@api_router.post("/generate-drafts/{job_id}")
async def generate_draft_for_job(job_id: str):
    """Generate email drafts for a specific job"""
    job = await db.jobs.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if not job.get("verified"):
        raise HTTPException(status_code=400, detail="Job must be verified first")
    
    # Check if draft already exists
    existing_draft = await db.drafts.find_one({"job_id": job_id})
    if existing_draft:
        return {"message": "Draft already exists", "draft_id": existing_draft["draft_id"]}
    
    # Get candidate profile
    candidate = await db.candidates.find_one()
    if not candidate:
        raise HTTPException(status_code=400, detail="No candidate profile found. Please create one first.")
    
    # Generate draft
    job_entry = JobEntry(**job)
    candidate_profile = CandidateProfile(**candidate)
    
    try:
        draft_data = await drafting_agent.generate_drafts(job_entry, candidate_profile)
        draft = DraftEntry(job_id=job_id, **draft_data)
        await db.drafts.insert_one(draft.dict())
        
        # Update job status
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "Draft Ready"}})
        
        return {"message": "Draft generated successfully", "draft_id": draft.draft_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate draft: {str(e)}")

# ==================== Background Tasks ====================

async def run_discovery_pipeline(request: DiscoveryRequest):
    """Run the complete discovery and enrichment pipeline"""
    try:
        logger.info(f"Starting discovery pipeline with: {request}")
        
        # Step 1: Discovery
        raw_jobs = await discovery_agent.discover_jobs(
            request.target_roles,
            request.target_countries,
            request.intake_year,
            request.max_results
        )
        logger.info(f"Discovered {len(raw_jobs)} jobs")
        
        # Step 2: Filter
        for job_data in raw_jobs:
            # Apply filters
            match_score = filter_agent.filter_job(
                job_data,
                request.target_roles,
                request.intake_year
            )
            
            if match_score > 0.3:  # Threshold for keeping jobs
                job_data["match_score"] = match_score
                job_data["status"] = "Filtered"
                
                # Step 3: Verification
                verification_result = await verification_agent.verify_job(job_data)
                job_data.update(verification_result)
                
                if job_data.get("verified"):
                    job_data["status"] = "Verified"
                    
                    # Step 4: Contact Discovery
                    contact_info = await contact_agent.find_contacts(job_data)
                    job_data.update(contact_info)
                    
                    # Step 5: Signals/News
                    signals_info = await signals_agent.get_company_signals(job_data["company_name"])
                    job_data.update(signals_info)
                
                # Save job to database
                job = JobEntry(**job_data)
                await db.jobs.insert_one(job.dict())
                logger.info(f"Saved job: {job.title} at {job.company_name}")
        
        logger.info("Discovery pipeline completed")
    
    except Exception as e:
        logger.error(f"Error in discovery pipeline: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
