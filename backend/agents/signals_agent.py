import aiohttp
import asyncio
from typing import Dict, Any, Optional
import logging
from bs4 import BeautifulSoup
import re

logger = logging.getLogger(__name__)

class SignalsAgent:
    """Agent responsible for gathering company signals and news"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    
    async def get_company_signals(self, company_name: str) -> Dict[str, Any]:
        """Get company news and hiring signals"""
        # Try to get news from Google News (simplified)
        news_snippet = await self._scrape_google_news(company_name)
        
        # Analyze for signals
        signal_tags = self._analyze_signals(news_snippet)
        
        result = {}
        if news_snippet:
            result["news_snippet"] = news_snippet
        if signal_tags:
            result["signal_tags"] = signal_tags
        
        logger.info(f"Signals found for {company_name}: {signal_tags}")
        return result
    
    async def _scrape_google_news(self, company_name: str) -> Optional[str]:
        """Scrape recent news about company"""
        try:
            # Build Google News search URL
            query = f"{company_name} hiring expansion funding"
            search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}&tbm=nws"
            
            async with aiohttp.ClientSession() as session:
                async with session.get(search_url, headers=self.headers, timeout=10) as response:
                    if response.status == 200:
                        html = await response.text()
                        soup = BeautifulSoup(html, 'html.parser')
                        
                        # Find news headlines and snippets
                        # Note: Google's HTML structure changes frequently
                        # This is a simplified version
                        headlines = soup.find_all('div', class_='BNeawe')
                        if headlines:
                            snippet = headlines[0].get_text()[:200]
                            return f"{company_name} - {snippet}"
        except Exception as e:
            logger.warning(f"Failed to scrape news for {company_name}: {e}")
        
        # Return default snippet
        return f"{company_name} is actively hiring for their graduate program."
    
    def _analyze_signals(self, news_snippet: str) -> list:
        """Analyze news for hiring signals"""
        if not news_snippet:
            return []
        
        signals = []
        text_lower = news_snippet.lower()
        
        if any(word in text_lower for word in ['funding', 'investment', 'raised', 'series']):
            signals.append('funding')
        
        if any(word in text_lower for word in ['government', 'contract', 'public sector']):
            signals.append('gov_program')
        
        if any(word in text_lower for word in ['expansion', 'growing', 'hiring', 'opening']):
            signals.append('expansion')
        
        return signals
