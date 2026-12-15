from typing import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


DATABASE_URL = settings.resolved_database_url


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, connection_record) -> None:
    """Ensure SQLite enforces foreign key constraints on every connection."""
    if DATABASE_URL.startswith("sqlite"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


is_sqlite = DATABASE_URL.startswith("sqlite")
engine_kwargs = {
    "connect_args": {"check_same_thread": False} if is_sqlite else {"prepare_threshold": None},
    "pool_pre_ping": True,
    "echo": settings.DEBUG,
    "future": True,
}
if not is_sqlite:
    # Recycle pooled connections before Neon serverless idle timeouts close them.
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, class_=Session)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> bool:
    """Verify the SQLite database connection is active."""
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return True
