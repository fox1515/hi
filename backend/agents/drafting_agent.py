from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
import json
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)

class DraftingAgent:
    """Agent responsible for generating personalized email drafts using LLM"""
    
    def __init__(self):
        self.api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not self.api_key:
            logger.error("EMERGENT_LLM_KEY not found in environment")
    
    async def generate_drafts(self, job_entry: Any, candidate_profile: Any) -> Dict[str, Any]:
        """Generate email drafts for a job application"""
        
        # Build prompt
        prompt = self._build_prompt(job_entry, candidate_profile)
        
        # Initialize LLM chat
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"draft_{job_entry.job_id}",
            system_message="You are a concise human recruiter-friendly writer. Generate professional job application emails."
        )
        chat.with_model("openai", "gpt-4o")
        
        # Create message
        user_message = UserMessage(text=prompt)
        
        # Get response
        response = await chat.send_message(user_message)
        
        # Parse response (expecting JSON format)
        try:
            # Extract JSON from response
            json_match = response.strip()
            if json_match.startswith("```json"):
                json_match = json_match[7:]
            if json_match.endswith("```"):
                json_match = json_match[:-3]
            
            result = json.loads(json_match.strip())
            
            return {
                "subjects": result.get("subjects", ["Application for Graduate Position"]),
                "drafts": result.get("drafts", [{"body": "Draft generation failed", "variant": "A"}]),
                "day30": result.get("day30", ""),
                "resume_blurb": result.get("resume_blurb", "")
            }
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response: {e}")
            logger.error(f"Response was: {response}")
            
            # Fallback: return simple draft
            return self._create_fallback_draft(job_entry, candidate_profile)
    
    def _build_prompt(self, job_entry: Any, candidate_profile: Any) -> str:
        """Build the prompt for LLM"""
        projects_str = ", ".join([f"{p['title']}: {p['short']}" for p in candidate_profile.projects])
        
        prompt = f"""You are a concise human recruiter-friendly writer. Generate 2 subject lines and 2 short email drafts (3-5 sentences) for a 2026 graduate application. Use inputs below.

Candidate:
- name: {candidate_profile.name}
- grad: {candidate_profile.graduation}
- one_line: {candidate_profile.one_line}
- projects: {projects_str}
- skills: {', '.join(candidate_profile.skills)}

Job:
- company: {job_entry.company_name}
- title: {job_entry.title}
- jd: {job_entry.jd_text[:500]}...

Personalization: {job_entry.news_snippet or 'Company is actively hiring for graduate program.'}
HR name: {job_entry.hr_name or 'Hiring Team'}

Constraints:
- Map 1-2 candidate skills/projects to explicit JD requirements (quote brief phrase from JD when possible).
- Keep tone human, slightly imperfect (avoid AI-sounding lists).
- End with a clear ask: "Is the 2026 intake open and the best way to apply?"
- Output JSON only: {{"subjects":[...], "drafts":[{{"body":"...","variant":"A"}}, ...], "day30":"...", "resume_blurb":"..."}}

Output ONLY valid JSON, no markdown or explanation."""
        
        return prompt
    
    def _create_fallback_draft(self, job_entry: Any, candidate_profile: Any) -> Dict[str, Any]:
        """Create a simple fallback draft if LLM fails"""
        subject = f"Graduate {job_entry.title} - {candidate_profile.name}"
        
        body = f"""Dear {job_entry.hr_name or 'Hiring Team'},

I'm {candidate_profile.name}, graduating {candidate_profile.graduation}. I noticed your {job_entry.title} position and I'm very interested.

I have experience with {', '.join(candidate_profile.skills[:3])}, and I've worked on projects including {candidate_profile.projects[0]['title']}. This aligns well with your requirements.

{job_entry.news_snippet or 'I am excited about the opportunity to join your team.'}

Is the 2026 intake open and what's the best way to apply?

Best regards,
{candidate_profile.name}"""
        
        return {
            "subjects": [subject],
            "drafts": [{"body": body, "variant": "A"}],
            "day30": "Within 30 days, I can contribute to your data analysis workflows.",
            "resume_blurb": candidate_profile.one_line
        }
