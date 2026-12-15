from sqlalchemy import create_engine, inspect, text
from app.core.config import settings
from app.db.database import Base, check_database_connection, engine
import app.models  # noqa: F401  -- ensures all models are registered on Base.metadata


def init_db() -> list[str]:
    """Create all database tables if they do not exist and return table names."""
    migration_url = settings.migration_database_url
    if migration_url != settings.resolved_database_url and not migration_url.startswith("sqlite"):
        # Prefer Neon's direct (unpooled) connection for DDL table creation.
        migration_engine = create_engine(
            migration_url,
            connect_args={"prepare_threshold": None},
            pool_pre_ping=True,
            future=True,
        )
        try:
            with migration_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            Base.metadata.create_all(bind=migration_engine)
            inspector = inspect(migration_engine)
            return sorted(inspector.get_table_names())
        finally:
            migration_engine.dispose()

    check_database_connection()
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    return sorted(inspector.get_table_names())


if __name__ == "__main__":
    tables = init_db()
    print(f"Database connected successfully. Created/verified {len(tables)} tables:")
    for table_name in tables:
        print(f" - {table_name}")
