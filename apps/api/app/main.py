from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel
from app.crm import router


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


app = FastAPI(title="Insurance Agent Copilot", version="0.2.0")
app.include_router(router)


@app.get("/health", response_model=HealthResponse, tags=["system"])
def health() -> HealthResponse:
    return HealthResponse()
