import aiohttp
import asyncio
from bs4 import BeautifulSoup
from typing import List, Dict, Any
import logging
import re
from datetime import datetime

logger = logging.getLogger(__name__)

class DiscoveryAgent:
    """Agent responsible for discovering job postings from real sources"""
    
    def __init__(self, db):
        self.db = db
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        }
    
    async def discover_jobs(self, target_roles: List[str], target_countries: List[str], 
                           intake_year: int, max_results: int = 10) -> List[Dict[str, Any]]:
        """Discover jobs from multiple real sources"""
        jobs = []
        
        logger.info(f"Starting job discovery for roles: {target_roles}, countries: {target_countries}")
        
        # Scrape from multiple sources
        tasks = []
        
        # 1. Indeed jobs
        for country in target_countries[:3]:  # Limit to avoid rate limiting
            for role in target_roles[:2]:
                tasks.append(self._scrape_indeed(role, country, intake_year))
        
        # 2. LinkedIn jobs
        for role in target_roles[:2]:
            tasks.append(self._scrape_linkedin_google(role, intake_year))
        
        # 3. Company career pages (major tech companies)
        tasks.append(self._scrape_company_pages(target_roles, target_countries, intake_year))
        
        # Execute all scraping tasks
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Collect results
        for result in results:
            if isinstance(result, list):
                jobs.extend(result)
            elif isinstance(result, Exception):
                logger.warning(f"Scraping task failed: {result}")
        
        logger.info(f"Discovered {len(jobs)} total jobs")
        
        # Remove duplicates by URL
        seen_urls = set()
        unique_jobs = []
        for job in jobs:
            if job['url'] not in seen_urls:
                seen_urls.add(job['url'])
                unique_jobs.append(job)
        
        return unique_jobs[:max_results]
    
    async def _scrape_indeed(self, role: str, country: str, intake_year: int) -> List[Dict[str, Any]]:
        """Scrape Indeed for graduate jobs"""
        jobs = []
        
        # Country-specific Indeed domains
        indeed_domains = {
            'Germany': 'de.indeed.com',
            'UAE': 'ae.indeed.com',
            'Singapore': 'sg.indeed.com',
            'Japan': 'jp.indeed.com',
            'Poland': 'pl.indeed.com',
            'India': 'in.indeed.com',
            'UK': 'uk.indeed.com',
            'Dubai': 'ae.indeed.com',
            'Abu Dhabi': 'ae.indeed.com'
        }
        
        domain = indeed_domains.get(country, 'www.indeed.com')
        query = f"graduate {role} {intake_year}"
        url = f"https://{domain}/jobs?q={query.replace(' ', '+')}&l={country.replace(' ', '+')}"
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, headers=self.headers, timeout=15) as response:
                    if response.status == 200:
                        html = await response.text()
                        soup = BeautifulSoup(html, 'html.parser')
                        
                        # Parse Indeed job cards
                        job_cards = soup.find_all('div', class_=re.compile('job_seen_beacon|jobsearch-SerpJobCard'))
                        
                        for card in job_cards[:5]:  # Limit to 5 per search
                            try:
                                title_elem = card.find('h2', class_=re.compile('jobTitle'))
                                company_elem = card.find('span', class_=re.compile('companyName'))
                                location_elem = card.find('div', class_=re.compile('companyLocation'))
                                
                                if title_elem and company_elem:
                                    title_link = title_elem.find('a')
                                    if title_link and 'href' in title_link.attrs:
                                        job_url = f"https://{domain}{title_link['href']}"
                                        
                                        jobs.append({
                                            'company_name': company_elem.get_text(strip=True),
                                            'title': title_elem.get_text(strip=True),
                                            'url': job_url,
                                            'jd_text': '',  # Will be fetched later if needed
                                            'posting_date': datetime.now().strftime('%Y-%m-%d'),
                                            'country': country,
                                            'role_tags': [role],
                                            'intake_year': intake_year,
                                            'training_flag': False,
                                            'source': 'Indeed'
                                        })
                            except Exception as e:
                                logger.debug(f"Error parsing Indeed job card: {e}")
                                continue
                        
                        logger.info(f"Found {len(jobs)} jobs on Indeed for {role} in {country}")
        
        except Exception as e:
            logger.error(f"Failed to scrape Indeed ({country}, {role}): {e}")
        
    
    async def _scrape_company_pages(self, target_roles: List[str], target_countries: List[str], 
                                   intake_year: int) -> List[Dict[str, Any]]:
        """Scrape major company career pages"""
        jobs = []
        
        # Major companies with graduate programs
        companies = [
            {'name': 'Deloitte', 'careers_url': 'https://www2.deloitte.com/global/en/pages/careers/topics/students-graduates.html'},
            {'name': 'PwC', 'careers_url': 'https://www.pwc.com/gx/en/careers/experienced-careers.html'},
            {'name': 'EY', 'careers_url': 'https://www.ey.com/en_gl/careers/experienced'},
            {'name': 'KPMG', 'careers_url': 'https://home.kpmg/xx/en/home/careers/students-and-graduates.html'},
        ]
        
        for company in companies[:2]:  # Limit to avoid timeout
            try:
                async with aiohttp.ClientSession() as session:
                    async with session.get(company['careers_url'], headers=self.headers, timeout=10) as response:
                        if response.status == 200:
                            html = await response.text()
                            soup = BeautifulSoup(html, 'html.parser')
                            
                            # Look for graduate program mentions
                            links = soup.find_all('a', href=True, text=re.compile('graduate|trainee|entry', re.I))
                            
                            for link in links[:2]:
                                jobs.append({
                                    'company_name': company['name'],
                                    'title': f"Graduate Program - {intake_year}",
                                    'url': link['href'] if link['href'].startswith('http') else f"{company['careers_url']}{link['href']}",
                                    'jd_text': '',
                                    'posting_date': datetime.now().strftime('%Y-%m-%d'),
                                    'country': 'Multiple',
                                    'role_tags': target_roles,
                                    'intake_year': intake_year,
                                    'training_flag': True,
                                    'source': company['name']
                                })
            
            except Exception as e:
                logger.debug(f"Failed to scrape {company['name']}: {e}")
        
        return jobs
        return jobs
    
    async def _scrape_linkedin_google(self, role: str, intake_year: int) -> List[Dict[str, Any]]:
        """Use Google search to find LinkedIn jobs"""
        jobs = []
        
        query = f"site:linkedin.com/jobs graduate {role} {intake_year}"
        search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}"
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(search_url, headers=self.headers, timeout=15) as response:
                    if response.status == 200:
                        html = await response.text()
                        soup = BeautifulSoup(html, 'html.parser')
                        
                        # Find LinkedIn job links in Google results
                        for link in soup.find_all('a', href=re.compile('linkedin.com/jobs/view')):
                            href = link.get('href')
                            if 'linkedin.com/jobs/view' in href:
                                # Extract actual URL from Google redirect
                                match = re.search(r'https://[^&]+linkedin\.com/jobs/view/[^&]+', href)
                                if match:
                                    job_url = match.group(0)
                                    
                                    # Get title from link text
                                    title_elem = link.find('h3')
                                    title = title_elem.get_text(strip=True) if title_elem else f"Graduate {role} Position"
                                    
                                    jobs.append({
                                        'company_name': 'LinkedIn Job',
                                        'title': title,
                                        'url': job_url,
                                        'jd_text': '',
                                        'posting_date': datetime.now().strftime('%Y-%m-%d'),
                                        'country': 'Multiple',
                                        'role_tags': [role],
                                        'intake_year': intake_year,
                                        'training_flag': False,
                                        'source': 'LinkedIn'
                                    })
                                    
                                    if len(jobs) >= 3:
                                        break
        
        except Exception as e:
            logger.error(f"Failed to search LinkedIn via Google: {e}")
        
        return jobs
