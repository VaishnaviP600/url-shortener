from fastapi import FastAPI, HTTPException, Depends, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from contextlib import asynccontextmanager
import uvicorn

from database import engine, Base
from routers import auth, urls, analytics
from config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    # Shutdown
    await engine.dispose()

app = FastAPI(
    title="URL Shortener API",
    description="A full-featured URL shortener with analytics, auth, and rate limiting",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(urls.router, prefix="/api/urls", tags=["URLs"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}

@app.get("/{short_code}")
async def redirect_url(short_code: str, request: Request):
    """Public redirect endpoint"""
    from services.url_service import URLService
    from database import AsyncSessionLocal
    
    async with AsyncSessionLocal() as db:
        service = URLService(db)
        url = await service.get_url_by_code(short_code)
        if not url:
            raise HTTPException(status_code=404, detail="Short URL not found")
        
        # Track click asynchronously
        await service.track_click(url.id, request)
        
        return RedirectResponse(url=url.original_url, status_code=301)

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
