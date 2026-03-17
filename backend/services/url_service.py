import random
import string
import httpx
from datetime import datetime
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from fastapi import Request

from models import URL, Click
from config import settings
from redis_client import cache_url, get_cached_url, invalidate_url_cache

def generate_short_code(length: int = 6) -> str:
    chars = string.ascii_letters + string.digits
    return ''.join(random.choices(chars, k=length))

def parse_user_agent(ua_string: str) -> dict:
    """Simple UA parser without external dependency"""
    ua_lower = ua_string.lower()
    
    # Device type
    if any(m in ua_lower for m in ['mobile', 'android', 'iphone', 'ipod']):
        device_type = 'mobile'
    elif any(t in ua_lower for t in ['tablet', 'ipad']):
        device_type = 'tablet'
    else:
        device_type = 'desktop'
    
    # Browser
    if 'edg/' in ua_lower or 'edge/' in ua_lower:
        browser = 'Edge'
    elif 'chrome/' in ua_lower and 'chromium' not in ua_lower:
        browser = 'Chrome'
    elif 'firefox/' in ua_lower:
        browser = 'Firefox'
    elif 'safari/' in ua_lower and 'chrome' not in ua_lower:
        browser = 'Safari'
    elif 'opera/' in ua_lower or 'opr/' in ua_lower:
        browser = 'Opera'
    else:
        browser = 'Other'
    
    # OS
    if 'windows' in ua_lower:
        os = 'Windows'
    elif 'mac os' in ua_lower or 'macos' in ua_lower:
        os = 'macOS'
    elif 'linux' in ua_lower:
        os = 'Linux'
    elif 'android' in ua_lower:
        os = 'Android'
    elif 'ios' in ua_lower or 'iphone' in ua_lower or 'ipad' in ua_lower:
        os = 'iOS'
    else:
        os = 'Other'
    
    return {'browser': browser, 'os': os, 'device_type': device_type}

async def get_geo_info(ip: str) -> dict:
    """Get geolocation from IP using free API"""
    if ip in ('127.0.0.1', 'localhost', '::1'):
        return {'country': 'Local', 'country_code': 'LO', 'city': 'Localhost', 'region': ''}
    
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"http://ip-api.com/json/{ip}?fields=country,countryCode,city,regionName")
            if resp.status_code == 200:
                data = resp.json()
                return {
                    'country': data.get('country', 'Unknown'),
                    'country_code': data.get('countryCode', ''),
                    'city': data.get('city', ''),
                    'region': data.get('regionName', '')
                }
    except Exception:
        pass
    return {'country': 'Unknown', 'country_code': '', 'city': '', 'region': ''}

class URLService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_url(self, original_url: str, owner_id: str = None, 
                          custom_code: str = None, title: str = None,
                          expires_at=None, click_limit: int = None) -> URL:
        # Generate or validate short code
        if custom_code:
            result = await self.db.execute(select(URL).where(URL.short_code == custom_code))
            if result.scalar_one_or_none():
                raise ValueError(f"Short code '{custom_code}' is already taken")
            short_code = custom_code
        else:
            # Generate unique code
            for _ in range(10):
                short_code = generate_short_code(settings.SHORT_CODE_LENGTH)
                result = await self.db.execute(select(URL).where(URL.short_code == short_code))
                if not result.scalar_one_or_none():
                    break
        
        url = URL(
            original_url=original_url,
            short_code=short_code,
            title=title,
            owner_id=owner_id,
            expires_at=expires_at,
            click_limit=click_limit
        )
        self.db.add(url)
        await self.db.commit()
        await self.db.refresh(url)
        
        # Cache it
        await cache_url(short_code, original_url)
        return url
    
    async def get_url_by_code(self, short_code: str) -> Optional[URL]:
        result = await self.db.execute(
            select(URL).where(URL.short_code == short_code, URL.is_active == True)
        )
        url = result.scalar_one_or_none()
        
        if url:
            # Check expiry
            if url.expires_at and url.expires_at < datetime.utcnow():
                return None
            # Check click limit
            if url.click_limit and url.total_clicks >= url.click_limit:
                return None
        return url
    
    async def track_click(self, url_id: str, request: Request):
        """Record click with analytics data"""
        client_ip = request.client.host
        user_agent = request.headers.get('user-agent', '')
        referrer = request.headers.get('referer', '')
        
        # Parse UA
        ua_data = parse_user_agent(user_agent)
        
        # Get geo (non-blocking)
        geo_data = await get_geo_info(client_ip)
        
        click = Click(
            url_id=url_id,
            ip_address=client_ip,
            user_agent=user_agent,
            referrer=referrer or None,
            **ua_data,
            **geo_data
        )
        self.db.add(click)
        
        # Increment counter
        await self.db.execute(
            update(URL).where(URL.id == url_id).values(total_clicks=URL.total_clicks + 1)
        )
        await self.db.commit()
    
    async def get_user_urls(self, owner_id: str) -> list[URL]:
        result = await self.db.execute(
            select(URL).where(URL.owner_id == owner_id).order_by(URL.created_at.desc())
        )
        return result.scalars().all()
    
    async def get_url_by_id(self, url_id: str, owner_id: str) -> Optional[URL]:
        result = await self.db.execute(
            select(URL).where(URL.id == url_id, URL.owner_id == owner_id)
        )
        return result.scalar_one_or_none()
    
    async def update_url(self, url_id: str, owner_id: str, **kwargs) -> Optional[URL]:
        url = await self.get_url_by_id(url_id, owner_id)
        if not url:
            return None
        
        for key, value in kwargs.items():
            if value is not None:
                setattr(url, key, value)
        
        await self.db.commit()
        await self.db.refresh(url)
        
        if not url.is_active:
            await invalidate_url_cache(url.short_code)
        return url
    
    async def delete_url(self, url_id: str, owner_id: str) -> bool:
        url = await self.get_url_by_id(url_id, owner_id)
        if not url:
            return False
        
        await invalidate_url_cache(url.short_code)
        await self.db.delete(url)
        await self.db.commit()
        return True
