import aiohttp
import re
from typing import Dict, Any
import logging
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

class VerificationAgent:
    """Agent responsible for verifying job postings and detecting scams"""
    
    def __init__(self):
        self.scam_indicators = [
            "pay", "investment", "deposit", "fee", "payment required",
            "send money", "western union", "moneygram"
        ]
        self.free_email_providers = [
            "gmail.com", "yahoo.com", "hotmail.com", "outlook.com",
            "aol.com", "mail.com"
        ]
    
    async def verify_job(self, job_data: Dict[str, Any]) -> Dict[str, Any]:
        """Verify job posting and return verification results"""
        verification_reasons = []
        verified = True
        
        # Check 1: URL domain validation
        try:
            domain = urlparse(job_data.get("url", "")).netloc
            if domain:
                verification_reasons.append("valid_url")
            else:
                verified = False
                verification_reasons.append("invalid_url")
        except:
            verified = False
            verification_reasons.append("invalid_url")
        
        # Check 2: Company name presence
        if job_data.get("company_name"):
            verification_reasons.append("company_name_present")
        else:
            verified = False
        
        # Check 3: JD text length (scam jobs often have very short descriptions)
        jd_text = job_data.get("jd_text", "")
        if len(jd_text) > 60:
            verification_reasons.append("detailed_jd")
        else:
            verified = False
            verification_reasons.append("insufficient_jd")
        
        # Check 4: Scam keyword detection
        text_lower = jd_text.lower()
        scam_matches = [word for word in self.scam_indicators if word in text_lower]
        if scam_matches:
            verified = False
            verification_reasons.append(f"scam_keywords:{','.join(scam_matches)}")
        
        # Check 5: Company LinkedIn presence (simplified - would need API in production)
        # For MVP, we'll assume companies with domains are legit
        if domain and not any(free in domain for free in self.free_email_providers):
            verification_reasons.append("company_domain")
        
        logger.info(f"Verification for {job_data.get('company_name')}: {verified}")
        
        return {
            "verified": verified,
            "verification_reasons": verification_reasons
        }
