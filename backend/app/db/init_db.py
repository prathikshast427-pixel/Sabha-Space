from sqlalchemy import inspect
from app.db.database import Base, check_database_connection, engine
import app.models  # noqa: F401  -- ensures all models are registered on Base.metadata


def init_db() -> list[str]:
    """Create all SQLite tables if they do not exist and return table names."""
    check_database_connection()
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    return sorted(inspector.get_table_names())


if __name__ == "__main__":
    tables = init_db()
    print(f"Database connected successfully. Created/verified {len(tables)} tables:")
    for table_name in tables:
        print(f" - {table_name}")
