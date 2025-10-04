# Job Radar 🎯

**An AI-Powered Multi-Agent Job Discovery & Application System**

Job Radar is an autonomous system that continuously discovers verified graduate/early-career roles, enriches each lead with company signals and HR contacts, and generates highly personalized application emails using LLM technology.

---

## 🌟 Features

### 🔍 **Intelligent Job Discovery**
- Multi-country job search (EU, UAE, Singapore, Japan, Poland, India)
- Role-specific filtering (Data Analyst, ML Engineer, Python Developer, DevOps)
- 2026 intake year targeting
- Training and onboarding detection

### ✅ **Anti-Scam Verification**
- Domain and company validation
- LinkedIn presence checking
- Scam keyword detection
- Email authenticity verification

### 📧 **AI-Powered Email Generation**
- LLM-generated personalized drafts (OpenAI GPT-4o)
- Multiple variants per job
- Human-like, professional tone
- Skills-to-JD mapping
- Company news integration

### 📊 **Human-in-the-Loop Control**
- Review and edit drafts before sending
- Manual approval system
- Track application outcomes
- Performance analytics

### 📈 **Analytics & Feedback**
- Reply rate tracking
- Interview conversion metrics
- Performance insights
- Continuous learning from outcomes

---

## 🏗️ Architecture

### Multi-Agent System

1. **Discovery Agent** - Scrapes and discovers job postings
2. **Filter Agent** - Applies role and intake year filters
3. **Verification Agent** - Validates jobs and detects scams
4. **Contact Agent** - Finds HR emails and contacts
5. **Signals Agent** - Gathers company news and hiring signals
6. **Drafting Agent** - Generates personalized emails (LLM)
7. **Review UI** - Human approval interface
8. **Outreach Agent** - Manages email sending
9. **Feedback Agent** - Tracks outcomes and learns

### Tech Stack

**Backend:**
- FastAPI (Python)
- MongoDB (Database)
- OpenAI GPT-4o (via Emergent LLM Key)
- BeautifulSoup + Requests (Scraping)
- Motor (Async MongoDB driver)

**Frontend:**
- React 19
- Shadcn UI Components
- Tailwind CSS
- React Router
- Axios

---

## 🚀 Quick Start

### 1. Set Up Your Profile

Navigate to the **Profile** page and fill in:
- Your full name
- Graduation date
- Skills (comma-separated)
- One-line summary
- Projects (JSON format)

### 2. Start Job Discovery

From the **Dashboard**, click **"Start Job Discovery"**. The system will:
- Discover jobs across multiple sources
- Filter and verify each opportunity
- Extract HR contact information
- Gather company news and signals

### 3. Review Jobs

Go to **Jobs** page to see all discovered opportunities:
- View job details, company info, and JD
- Check verification status
- Generate email drafts for verified jobs

### 4. Review & Approve Drafts

In the **Drafts** page:
- Review AI-generated email drafts
- Edit subject lines and body text
- Approve or reject drafts
- Send approved emails

### 5. Track Outreach

Monitor your applications in the **Outreach** page:
- Mark emails as opened/replied
- Track interview scheduling
- View performance analytics

---

## 🎯 Key Endpoints

```bash
# Start Discovery
POST /api/discover

# Get Jobs
GET /api/jobs

# Generate Draft
POST /api/generate-drafts/{job_id}

# Get Analytics
GET /api/analytics
```

---

## 🎨 Beautiful UI

The system features a modern, professional interface with:
- Glass-morphism effects
- Purple-indigo gradient theme
- Smooth animations
- Responsive design
- Shadcn UI components

---

## 📈 Success Metrics

**Target KPIs:**
- 20-50 verified jobs/week
- 20 personalized drafts/week
- ≥5% reply rate (targeting 10%)
- 1-3 interviews per month

---

🎯 **Job Radar - Your AI-Powered Career Companion**

*Made with ❤️ for 2026 Graduates*
