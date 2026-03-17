from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from collections import Counter

from database import get_db
from models import User, URL, Click
from schemas import URLWithAnalytics, URLOut, AnalyticsSummary, ClickOut
from auth import require_auth
from config import settings
from typing import List

router = APIRouter()

def url_to_out(url, base_url: str) -> URLOut:
    return URLOut(
        id=url.id,
        original_url=url.original_url,
        short_code=url.short_code,
        short_url=f"{base_url}/{url.short_code}",
        title=url.title,
        is_active=url.is_active,
        total_clicks=url.total_clicks,
        expires_at=url.expires_at,
        click_limit=url.click_limit,
        created_at=url.created_at
    )

async def compute_analytics(clicks: list) -> AnalyticsSummary:
    countries = [c.country for c in clicks if c.country and c.country != 'Unknown']
    referrers = [c.referrer for c in clicks if c.referrer]
    browsers = [c.browser for c in clicks if c.browser]
    devices = [c.device_type for c in clicks if c.device_type]
    
    # Clicks over time (by day)
    from collections import defaultdict
    daily = defaultdict(int)
    for c in clicks:
        day = c.clicked_at.strftime('%Y-%m-%d')
        daily[day] += 1
    
    clicks_over_time = [
        {"date": k, "clicks": v}
        for k, v in sorted(daily.items())
    ]
    
    def top_n(items, n=5):
        counts = Counter(items)
        return [{"name": k, "count": v} for k, v in counts.most_common(n)]
    
    return AnalyticsSummary(
        total_clicks=len(clicks),
        unique_countries=len(set(countries)),
        top_countries=top_n(countries),
        top_referrers=top_n(referrers),
        top_browsers=top_n(browsers),
        top_devices=top_n(devices),
        clicks_over_time=clicks_over_time
    )

@router.get("/{url_id}", response_model=URLWithAnalytics)
async def get_url_analytics(
    url_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Get analytics for a specific URL"""
    result = await db.execute(
        select(URL).where(URL.id == url_id, URL.owner_id == current_user.id)
    )
    url = result.scalar_one_or_none()
    if not url:
        raise HTTPException(status_code=404, detail="URL not found")
    
    clicks_result = await db.execute(
        select(Click).where(Click.url_id == url_id).order_by(desc(Click.clicked_at))
    )
    clicks = clicks_result.scalars().all()
    
    analytics = await compute_analytics(clicks)
    
    return URLWithAnalytics(
        url=url_to_out(url, settings.BASE_URL),
        analytics=analytics
    )

@router.get("/{url_id}/clicks", response_model=List[ClickOut])
async def get_url_clicks(
    url_id: str,
    limit: int = 100,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Get paginated click history for a URL"""
    # Verify ownership
    result = await db.execute(
        select(URL).where(URL.id == url_id, URL.owner_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="URL not found")
    
    clicks_result = await db.execute(
        select(Click)
        .where(Click.url_id == url_id)
        .order_by(desc(Click.clicked_at))
        .limit(limit)
        .offset(offset)
    )
    return clicks_result.scalars().all()

@router.get("/dashboard/summary")
async def dashboard_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Overall dashboard stats for the user"""
    urls_result = await db.execute(
        select(URL).where(URL.owner_id == current_user.id)
    )
    urls = urls_result.scalars().all()
    
    if not urls:
        return {
            "total_urls": 0,
            "total_clicks": 0,
            "active_urls": 0,
            "top_urls": []
        }
    
    url_ids = [u.id for u in urls]
    total_clicks = sum(u.total_clicks for u in urls)
    active_urls = sum(1 for u in urls if u.is_active)
    
    top_urls = sorted(urls, key=lambda u: u.total_clicks, reverse=True)[:5]
    
    return {
        "total_urls": len(urls),
        "total_clicks": total_clicks,
        "active_urls": active_urls,
        "top_urls": [
            {
                "id": u.id,
                "short_code": u.short_code,
                "title": u.title or u.original_url[:50],
                "clicks": u.total_clicks,
                "short_url": f"{settings.BASE_URL}/{u.short_code}"
            }
            for u in top_urls
        ]
    }
