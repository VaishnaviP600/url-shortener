from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from database import get_db
from models import User
from schemas import URLCreate, URLOut, URLUpdate
from auth import get_current_user, require_auth
from services.url_service import URLService
from redis_client import check_rate_limit
from config import settings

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

@router.post("/shorten", response_model=URLOut)
async def shorten_url(
    url_data: URLCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """Shorten a URL. Auth optional — anonymous URLs are supported."""
    await check_rate_limit(request, current_user.id if current_user else None)
    
    service = URLService(db)
    try:
        url = await service.create_url(
            original_url=str(url_data.original_url),
            owner_id=current_user.id if current_user else None,
            custom_code=url_data.custom_code,
            title=url_data.title,
            expires_at=url_data.expires_at,
            click_limit=url_data.click_limit
        )
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    
    return url_to_out(url, settings.BASE_URL)

@router.get("/my-urls", response_model=List[URLOut])
async def get_my_urls(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    """Get all URLs for the authenticated user"""
    service = URLService(db)
    urls = await service.get_user_urls(current_user.id)
    return [url_to_out(u, settings.BASE_URL) for u in urls]

@router.get("/{url_id}", response_model=URLOut)
async def get_url(
    url_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    service = URLService(db)
    url = await service.get_url_by_id(url_id, current_user.id)
    if not url:
        raise HTTPException(status_code=404, detail="URL not found")
    return url_to_out(url, settings.BASE_URL)

@router.patch("/{url_id}", response_model=URLOut)
async def update_url(
    url_id: str,
    url_update: URLUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    service = URLService(db)
    update_data = url_update.model_dump(exclude_none=True)
    url = await service.update_url(url_id, current_user.id, **update_data)
    if not url:
        raise HTTPException(status_code=404, detail="URL not found")
    return url_to_out(url, settings.BASE_URL)

@router.delete("/{url_id}")
async def delete_url(
    url_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_auth)
):
    service = URLService(db)
    deleted = await service.delete_url(url_id, current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="URL not found")
    return {"message": "URL deleted successfully"}
