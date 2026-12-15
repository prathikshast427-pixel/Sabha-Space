from typing import Any, List, Optional
from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    success: bool = Field(default=False, description="Always false for error responses")
    status_code: int = Field(..., description="HTTP status code")
    error: str = Field(..., description="Error category")
    message: str = Field(..., description="Human-readable error message")
    timestamp: str = Field(..., description="UTC ISO-8601 timestamp")
    details: Optional[Any] = Field(default=None, description="Optional validation details")


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    app_name: str
    version: str
    environment: str
    database_connected: bool
    tables: List[str]
