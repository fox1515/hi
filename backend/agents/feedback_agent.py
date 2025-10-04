from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)

class FeedbackAgent:
    """Agent responsible for learning from outcomes and improving system"""
    
    def __init__(self, db):
        self.db = db
    
    async def analyze_performance(self) -> Dict[str, Any]:
        """Analyze outreach performance and generate insights"""
        # Get all outreach logs
        logs = await self.db.outreach_logs.find().to_list(1000)
        
        if not logs:
            return {"message": "No data yet"}
        
        total = len(logs)
        replied = sum(1 for log in logs if log.get('replied'))
        interviews = sum(1 for log in logs if log.get('interview_scheduled'))
        
        # Analyze which subject lines work best
        subject_performance = {}
        for log in logs:
            subject = log.get('subject', '')
            if subject:
                if subject not in subject_performance:
                    subject_performance[subject] = {'sent': 0, 'replied': 0}
                subject_performance[subject]['sent'] += 1
                if log.get('replied'):
                    subject_performance[subject]['replied'] += 1
        
        # Calculate reply rates for each subject
        best_subjects = []
        for subject, stats in subject_performance.items():
            rate = stats['replied'] / stats['sent'] if stats['sent'] > 0 else 0
            best_subjects.append({
                'subject': subject,
                'reply_rate': round(rate * 100, 2),
                'sent': stats['sent']
            })
        
        best_subjects.sort(key=lambda x: x['reply_rate'], reverse=True)
        
        return {
            'total_sent': total,
            'total_replied': replied,
            'total_interviews': interviews,
            'overall_reply_rate': round(replied / total * 100, 2) if total > 0 else 0,
            'best_performing_subjects': best_subjects[:3],
            'insights': self._generate_insights(best_subjects)
        }
    
    def _generate_insights(self, subject_performance: List[Dict]) -> List[str]:
        """Generate actionable insights from performance data"""
        insights = []
        
        if not subject_performance:
            insights.append("Send more emails to gather performance data")
            return insights
        
        best = subject_performance[0]
        if best['reply_rate'] > 10:
            insights.append(f"Subject '{best['subject'][:50]}...' performs exceptionally well (>{best['reply_rate']}% reply rate)")
        
        if len(subject_performance) > 2:
            worst = subject_performance[-1]
            if worst['reply_rate'] < 3:
                insights.append(f"Consider revising subject lines with <3% reply rate")
        
        insights.append("Continue A/B testing different subject line styles")
        
        return insights
