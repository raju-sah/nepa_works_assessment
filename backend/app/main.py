import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy.exc import SQLAlchemyError, OperationalError, InterfaceError, DBAPIError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import get_settings
from app.core.exceptions import (
    generic_exception_handler,
    http_exception_handler,
    rate_limit_exception_handler,
    database_exception_handler,
    validation_exception_handler,
)
from app.core.rate_limit import limiter
from app.api.routes_health import router as health_router
from app.api.routes_events import router as events_router
from app.api.routes_analytics import router as analytics_router
from app.api.websocket import router as websocket_router

# Setup structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("app.main")
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context manager for startup and shutdown hooks."""
    logger.info(f"Starting Real-Time Event API in {settings.ENVIRONMENT} mode...")
    yield
    logger.info("Shutting down Real-Time Event API...")


def create_app() -> FastAPI:
    """FastAPI Application Factory."""
    app = FastAPI(
        title="Real-Time Event Dashboard & API",
        description=(
            "A high-performance REST and WebSocket API for ingesting, displaying, "
            "filtering, and analyzing real-time user activity logs."
        ),
        version="1.0.0",
        lifespan=lifespan,
    )

    # Attach Rate Limiter state
    app.state.limiter = limiter
    app.add_middleware(SlowAPIMiddleware)

    # Configure CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register RFC 7807 Exception Handlers
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(RateLimitExceeded, rate_limit_exception_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(OperationalError, database_exception_handler)
    app.add_exception_handler(InterfaceError, database_exception_handler)
    app.add_exception_handler(DBAPIError, database_exception_handler)
    app.add_exception_handler(SQLAlchemyError, database_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)

    # Include Routers
    app.include_router(health_router)
    app.include_router(events_router)
    app.include_router(analytics_router)
    app.include_router(websocket_router)

    return app


app = create_app()
