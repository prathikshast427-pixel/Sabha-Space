from pathlib import Path
from typing import List, Optional
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BASE_DIR.parent
DEFAULT_DB_PATH = (PROJECT_ROOT / "database" / "sabhaspace.db").resolve()


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    APP_NAME: str = "SabhaSpace Community Hall API"
    APP_VERSION: str = "0.2.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    DATABASE_URL_UNPOOLED: Optional[str] = None
    CORS_ORIGINS: str = "http://127.0.0.1:5174,http://localhost:5174"
    UPLOAD_DIR: str = str((PROJECT_ROOT / "uploads").resolve())

    # Security & JWT configuration (loaded strictly from environment / .env)
    SECRET_KEY: str = Field(..., min_length=32, description="JWT signing secret key")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    ADMIN_SETUP_KEY: str = Field(..., min_length=16, description="Bootstrap key for admin setup")

    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR / ".env"), str(PROJECT_ROOT / ".env.local")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip().rstrip("/") for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @staticmethod
    def _normalize_db_url(raw_url: str) -> str:
        db_url = raw_url.strip()
        if db_url.startswith("postgres://"):
            return db_url.replace("postgres://", "postgresql+psycopg://", 1)
        if db_url.startswith("postgresql+psycopg2://"):
            return db_url.replace("postgresql+psycopg2://", "postgresql+psycopg://", 1)
        if db_url.startswith("postgresql://"):
            return db_url.replace("postgresql://", "postgresql+psycopg://", 1)
        if db_url.startswith("sqlite:///") and not db_url.startswith("sqlite:////"):
            rel_path = db_url.replace("sqlite:///", "", 1)
            candidate = Path(rel_path)
            if not candidate.is_absolute():
                abs_path = (BASE_DIR / candidate).resolve()
                abs_path.parent.mkdir(parents=True, exist_ok=True)
                return f"sqlite:///{abs_path.as_posix()}"
            candidate.parent.mkdir(parents=True, exist_ok=True)
        return db_url

    @property
    def resolved_database_url(self) -> str:
        """Resolve relative SQLite paths and normalize PostgreSQL URLs for psycopg3."""
        return self._normalize_db_url(self.DATABASE_URL)

    @property
    def migration_database_url(self) -> str:
        """Prefer unpooled direct PostgreSQL URL for DDL/schema initialization when available."""
        if self.DATABASE_URL_UNPOOLED and self.DATABASE_URL_UNPOOLED.strip():
            return self._normalize_db_url(self.DATABASE_URL_UNPOOLED)
        return self.resolved_database_url


settings = Settings()
