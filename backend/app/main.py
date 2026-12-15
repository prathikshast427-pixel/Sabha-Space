from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.api.v1.admin import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.bookings import router as bookings_router
from app.api.v1.halls import router as halls_router
from app.api.v1.manager import router as manager_router
from app.api.v1.owner import router as owner_router
from app.api.v1.payments import router as payments_router
from app.api.v1.portals import router as portals_router
from app.api.v1.public import router as public_router
from app.api.v1.reviews import router as reviews_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.storage import get_hall_photos_dir
from app.db.database import check_database_connection, engine, get_db
from app.db.init_db import init_db
from app.schemas.common import ErrorResponse, HealthResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLite tables on application startup."""
    init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Backend API for the SabhaSpace Community Hall Booking and Management System. "
        "Includes SQLite + SQLAlchemy ORM persistence, Pydantic validation, and Swagger documentation."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
    responses={
        422: {"model": ErrorResponse, "description": "Validation Error"},
        500: {"model": ErrorResponse, "description": "Internal Server Error"},
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)
app.include_router(auth_router)
app.include_router(portals_router)
app.include_router(public_router)
app.include_router(owner_router)
app.include_router(manager_router)
app.include_router(admin_router)
app.include_router(halls_router)
app.include_router(bookings_router)
app.include_router(payments_router)
app.include_router(reviews_router)

# Serve ONLY public hall photographs (never private_verification/)
app.mount("/media/hall_photos", StaticFiles(directory=str(get_hall_photos_dir())), name="hall_photos")


@app.get("/", tags=["System"], summary="API Root")
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", response_model=HealthResponse, tags=["System"], summary="Database & Service Health Check")
def health_check(db: Session = Depends(get_db)):
    connected = check_database_connection()
    inspector = inspect(engine)
    tables = sorted(inspector.get_table_names())
    return HealthResponse(
        status="ok" if connected else "degraded",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        database_connected=connected,
        tables=tables,
    )


@app.get("/api/v1/schema/tables", tags=["Database"], summary="Inspect Created SQLite Tables & Foreign Keys")
def inspect_tables():
    inspector = inspect(engine)
    result = {}
    for table_name in sorted(inspector.get_table_names()):
        columns = [col["name"] for col in inspector.get_columns(table_name)]
        fks = [
            {
                "column": fk["constrained_columns"],
                "references": f"{fk['referred_table']}.{fk['referred_columns']}",
            }
            for fk in inspector.get_foreign_keys(table_name)
        ]
        result[table_name] = {"columns": columns, "foreign_keys": fks}
    return {"tables_count": len(result), "tables": result}


@app.get("/api/v1/system/test-error", tags=["System"], summary="Test Global Error Handler")
def test_error():
    raise HTTPException(status_code=400, detail="Sample structured error response from SabhaSpace API.")
