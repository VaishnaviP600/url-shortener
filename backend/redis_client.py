import redis.asyncio as redis
from config import settings
from fastapi import HTTPException, Request

redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)

async def get_redis():
    return redis_client

async def check_rate_limit(request: Request, identifier: str = None):
    """Rate limit by IP address or user identifier"""
    client_ip = request.client.host
    key = f"rate_limit:{identifier or client_ip}"
    
    try:
        current = await redis_client.get(key)
        
        if current is None:
            await redis_client.setex(key, settings.RATE_LIMIT_WINDOW, 1)
            return True
        
        count = int(current)
        if count >= settings.RATE_LIMIT_REQUESTS:
            ttl = await redis_client.ttl(key)
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. Try again in {ttl} seconds.",
                headers={"Retry-After": str(ttl)}
            )
        
        await redis_client.incr(key)
        return True
    except HTTPException:
        raise
    except Exception:
        # If Redis is down, allow the request
        return True

async def cache_url(short_code: str, original_url: str, ttl: int = 3600):
    """Cache URL mapping in Redis"""
    try:
        await redis_client.setex(f"url:{short_code}", ttl, original_url)
    except Exception:
        pass

async def get_cached_url(short_code: str) -> str | None:
    """Get cached URL from Redis"""
    try:
        return await redis_client.get(f"url:{short_code}")
    except Exception:
        return None

async def invalidate_url_cache(short_code: str):
    """Remove URL from cache"""
    try:
        await redis_client.delete(f"url:{short_code}")
    except Exception:
        pass
