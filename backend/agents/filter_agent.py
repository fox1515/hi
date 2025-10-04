import re
from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)

class FilterAgent:
    """Agent responsible for filtering jobs based on criteria"""
    
    def __init__(self):
        self.required_keywords = [
            "graduate", "entry level", "junior", "trainee", 
            "intern", "2026", "training", "onboarding"
        ]
        self.negative_keywords = [
            "senior", "lead", "manager", "director", "5+ years",
            "experienced", "expert"
        ]
    
    def filter_job(self, job_data: Dict[str, Any], target_roles: List[str], 
                   intake_year: int) -> float:
        """Filter job and return match score (0.0 to 1.0)"""
        score = 0.0
        text = f"{job_data.get('title', '')} {job_data.get('jd_text', '')}".lower()
        
        # Check for intake year (high priority)
        if str(intake_year) in text:
            score += 0.3
            job_data["intake_year"] = intake_year
        
        # Check for graduate/training keywords
        training_matches = sum(1 for keyword in self.required_keywords if keyword in text)
        score += min(training_matches * 0.1, 0.3)
        
        if training_matches > 0:
            job_data["training_flag"] = True
        
        # Check for role match
        role_match = any(role.lower() in text for role in target_roles)
        if role_match:
            score += 0.2
            matched_roles = [role for role in target_roles if role.lower() in text]
            job_data["role_tags"] = matched_roles
        
        # Penalty for negative keywords
        negative_matches = sum(1 for keyword in self.negative_keywords if keyword in text)
        score -= min(negative_matches * 0.15, 0.3)
        
        # Ensure score is between 0 and 1
        score = max(0.0, min(1.0, score))
        
        logger.info(f"Filter score for {job_data.get('title')}: {score}")
        return score
