import re
import aiohttp
from typing import Dict, Any, Optional
import logging
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

class ContactAgent:
    """Agent responsible for finding HR contacts"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    
    async def find_contacts(self, job_data: Dict[str, Any]) -> Dict[str, Any]:
        """Find HR contact information for a job"""
        company_name = job_data.get("company_name", "")
        url = job_data.get("url", "")
        
        # Try to extract email from job page
        email = await self._extract_email_from_url(url)
        
        # If not found, generate common patterns
        if not email:
            email = self._generate_email_pattern(company_name)
        
        result = {}
        if email:
            result["hr_email"] = email
            result["hr_name"] = "Hiring Team"  # Default, would need LinkedIn API for real names
        
        logger.info(f"Contact found for {company_name}: {email}")
        return result
    
    async def _extract_email_from_url(self, url: str) -> Optional[str]:
        """Try to extract email from webpage"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, headers=self.headers, timeout=10) as response:
                    if response.status == 200:
                        html = await response.text()
                        # Look for email patterns
                        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
                        emails = re.findall(email_pattern, html)
                        
                        # Filter out common non-HR emails
                        hr_emails = [e for e in emails if any(x in e.lower() for x in 
                                   ['career', 'recruit', 'hr', 'talent', 'jobs'])]
                        
                        if hr_emails:
                            return hr_emails[0]
                        elif emails:
                            return emails[0]
        except Exception as e:
            logger.warning(f"Failed to extract email from {url}: {e}")
        
        return None
    
    def _generate_email_pattern(self, company_name: str) -> str:
        """Generate common email patterns for company"""
        # Clean company name
        clean_name = re.sub(r'[^a-zA-Z]', '', company_name).lower()
        
        # Common patterns
        patterns = [
            f"careers@{clean_name}.com",
            f"recruitment@{clean_name}.com",
            f"hr@{clean_name}.com",
            f"jobs@{clean_name}.com"
        ]
        
        return patterns[0]  # Return most common pattern
