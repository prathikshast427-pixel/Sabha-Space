# SabhaSpace Backend (FastAPI + SQLite + SQLAlchemy)

## Folder Structure
- `app/main.py` — FastAPI application, Swagger UI (`/docs`), startup DB init, and health/schema routes.
- `app/core/config.py` — Environment configuration using `pydantic-settings` and `.env`.
- `app/core/exceptions.py` — Global JSON error handlers (`HTTPException`, `RequestValidationError`, `SQLAlchemyError`).
- `app/db/database.py` — SQLAlchemy engine, `SessionLocal`, `Base`, `get_db`, and SQLite foreign-key enforcement.
- `app/db/init_db.py` — Database initialization script that creates all 7 tables.
- `app/models/` — SQLAlchemy ORM models (`users`, `halls`, `hall_authorisations`, `verification_records`, `bookings`, `payments`, `reviews`).
- `app/schemas/` — Pydantic validation & response schemas.

## Installation (Windows PowerShell)
```powershell
cd C:\Users\PRATHIKSHA\.gemini\antigravity\scratch\CommunityHallManagement\backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```
*(If creating a fresh virtual environment, use Python 3.11+ and `python -m venv venv`.)*

## Database Initialisation & Verification
```powershell
.\venv\Scripts\python.exe -m app.db.init_db
```
This creates `../database/sabhaspace.db` and prints all created tables.

## Running the Backend Server
```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **ReDoc:** `http://127.0.0.1:8000/redoc`
- **Health Check:** `http://127.0.0.1:8000/health`
- **Schema Inspection:** `http://127.0.0.1:8000/api/v1/schema/tables`
