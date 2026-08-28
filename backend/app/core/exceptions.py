import logging
from typing import Any, Dict, List, Optional
from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from sqlalchemy.exc import (
    SQLAlchemyError,
    OperationalError,
    InterfaceError,
    DBAPIError,
)
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("app.exceptions")


def create_error_response(
    status_code: int,
    error_code: str,
    message: str,
    details: Optional[Any] = None,
    headers: Optional[Dict[str, str]] = None,
) -> JSONResponse:
    """Helper to generate RFC 7807 compliant structured JSON error responses."""
    content: Dict[str, Any] = {
        "status": status_code,
        "error": error_code,
        "message": message,
    }
    if details is not None:
        content["details"] = details

    return JSONResponse(status_code=status_code, content=content, headers=headers)


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """
    Handle invalid payload & schema validation errors (422 Unprocessable Entity).
    Provides structured field-by-field error breakdowns.
    """
    errors: List[Dict[str, Any]] = []
    for err in exc.errors():
        field_loc = " -> ".join([str(loc) for loc in err.get("loc", []) if loc != "body"])
        errors.append({
            "field": field_loc if field_loc else "body",
            "message": err.get("msg", "Invalid value"),
            "type": err.get("type", "validation_error"),
        })

    return create_error_response(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        error_code="VALIDATION_ERROR",
        message="Request payload failed validation schema checks.",
        details=errors,
    )


async def rate_limit_exception_handler(
    request: Request, exc: RateLimitExceeded
) -> JSONResponse:
    """Handle SlowAPI Rate Limit Exceeded (429 Too Many Requests)."""
    retry_after = "60"
    if hasattr(exc, "detail") and exc.detail:
        retry_after = str(getattr(exc, "detail", "60"))

    headers = {"Retry-After": retry_after}
    return create_error_response(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        error_code="RATE_LIMIT_EXCEEDED",
        message="Rate limit exceeded. Maximum 30 requests per minute allowed.",
        details={"limit": "30 requests/minute", "retry_after_seconds": retry_after},
        headers=headers,
    )


async def http_exception_handler(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    """Handle standard Starlette / FastAPI HTTPExceptions (404, 405, etc)."""
    return create_error_response(
        status_code=exc.status_code,
        error_code="HTTP_ERROR",
        message=str(exc.detail),
        headers=exc.headers,
    )


async def database_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """
    Handle PostgreSQL & SQLAlchemy database connection and query errors gracefully.
    Returns HTTP 503 Service Unavailable with diagnostic error codes.
    """
    logger.error(f"Database error encountered: {exc}", exc_info=True)
    
    error_detail = "Database connection failed or operation timed out."
    if isinstance(exc, (OperationalError, InterfaceError)):
        error_detail = "Unable to establish connection to PostgreSQL server."
    elif isinstance(exc, DBAPIError):
        error_detail = "Database driver error during transaction execution."

    return create_error_response(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        error_code="DATABASE_CONNECTION_ERROR",
        message="Database service is temporarily unavailable. Please retry shortly.",
        details=error_detail,
    )


async def generic_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    """Catch-all for unhandled exceptions."""
    logger.error(f"Unhandled server error: {exc}", exc_info=True)
    return create_error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        error_code="INTERNAL_SERVER_ERROR",
        message="An unexpected server error occurred.",
    )
