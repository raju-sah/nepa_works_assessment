from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.config import get_settings

settings = get_settings()


def get_real_client_ip(request: Request) -> str:
    """
    Extract real client IP address, checking reverse-proxy headers
    (X-Forwarded-For, X-Real-IP) before falling back to client host.
    """
    # Check X-Forwarded-For header
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        # First IP in the list is the original client IP
        return forwarded.split(",")[0].strip()

    # Check X-Real-IP header
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()

    # Fallback to direct client host
    return get_remote_address(request) or "127.0.0.1"


# Initialize global SlowAPI Limiter instance
limiter = Limiter(
    key_func=get_real_client_ip,
    default_limits=[f"{settings.RATE_LIMIT_PER_MINUTE}/minute"],
    headers_enabled=True,
    strategy="moving-window",
)
