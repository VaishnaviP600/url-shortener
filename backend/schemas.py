from pydantic import BaseModel, EmailStr, HttpUrl, validator
from typing import Optional, List
from datetime import datetime

# Auth Schemas
class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    
    @validator('username')
    def username_alphanumeric(cls, v):
        assert v.isalnum(), 'Username must be alphanumeric'
        assert len(v) >= 3, 'Username must be at least 3 characters'
        return v
    
    @validator('password')
    def password_strength(cls, v):
        assert len(v) >= 8, 'Password must be at least 8 characters'
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    email: str
    username: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

# URL Schemas
class URLCreate(BaseModel):
    original_url: str
    custom_code: Optional[str] = None
    title: Optional[str] = None
    expires_at: Optional[datetime] = None
    click_limit: Optional[int] = None
    
    @validator('custom_code')
    def validate_custom_code(cls, v):
        if v is not None:
            assert len(v) >= 3, 'Custom code must be at least 3 characters'
            assert len(v) <= 20, 'Custom code must be at most 20 characters'
            assert v.isalnum() or all(c.isalnum() or c in '-_' for c in v), \
                'Custom code must be alphanumeric (dashes and underscores allowed)'
        return v

class URLOut(BaseModel):
    id: str
    original_url: str
    short_code: str
    short_url: str
    title: Optional[str]
    is_active: bool
    total_clicks: int
    expires_at: Optional[datetime]
    click_limit: Optional[int]
    created_at: datetime
    
    class Config:
        from_attributes = True

class URLUpdate(BaseModel):
    title: Optional[str] = None
    is_active: Optional[bool] = None
    expires_at: Optional[datetime] = None
    click_limit: Optional[int] = None

# Analytics Schemas
class ClickOut(BaseModel):
    id: str
    ip_address: Optional[str]
    referrer: Optional[str]
    country: Optional[str]
    country_code: Optional[str]
    city: Optional[str]
    browser: Optional[str]
    os: Optional[str]
    device_type: Optional[str]
    clicked_at: datetime
    
    class Config:
        from_attributes = True

class AnalyticsSummary(BaseModel):
    total_clicks: int
    unique_countries: int
    top_countries: List[dict]
    top_referrers: List[dict]
    top_browsers: List[dict]
    top_devices: List[dict]
    clicks_over_time: List[dict]

class URLWithAnalytics(BaseModel):
    url: URLOut
    analytics: AnalyticsSummary
