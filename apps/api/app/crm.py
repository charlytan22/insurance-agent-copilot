"""Agent-scoped CRM requests. Supabase checks the user's token and table policies."""

import os
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import AwareDatetime, BaseModel, Field

from app.schedule import zone_info

router = APIRouter(prefix="/crm")
bearer = HTTPBearer()
Stage = Literal["new", "contacted", "in_discussion", "won", "lost"]


class Lead(BaseModel):
    display_name: str = Field(min_length=1, max_length=200)
    contact: str | None = Field(default=None, max_length=500)
    stage: Stage = "new"


class Note(BaseModel):
    body: str = Field(min_length=1, max_length=8000)
    channel: Literal["phone", "whatsapp", "email", "in_person", "note"]


class Schedule(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    due_at: AwareDatetime


async def session(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise HTTPException(503, "Konfigurasi Supabase belum lengkap.")
    try:
        async with httpx.AsyncClient(
            base_url=url.rstrip("/") + "/",
            headers={"apikey": key, "Authorization": "Bearer " + credentials.credentials},
        ) as client:
            user = await client.get("auth/v1/user")
            if user.status_code in (401, 403):
                raise HTTPException(401, "Silakan masuk kembali.")
            if user.is_error:
                raise HTTPException(503, "Layanan akun belum tersedia.")
            yield client, user.json()["id"]
    except httpx.RequestError as exc:
        raise HTTPException(503, "Supabase belum dapat dihubungi.") from exc


async def rows(client, table, method="GET", params=None, data=None):
    response = await client.request(
        method,
        "rest/v1/" + table,
        params=params,
        json=data,
        headers={"Prefer": "return=representation"},
    )
    if response.is_error:
        raise HTTPException(
            409 if response.status_code < 500 else 503, "Periksa data atau muat ulang halaman."
        )
    result = response.json()
    if method == "PATCH" and not result:
        raise HTTPException(404, "Data sudah berubah atau tidak ditemukan.")
    return result


async def paged(client, table, params):
    result = []
    while True:
        batch = await rows(
            client, table, params={**params, "offset": str(len(result)), "limit": "500"}
        )
        result.extend(batch)
        if len(batch) < 500:
            return result


@router.get("/leads")
async def leads(context=Depends(session)):
    return await paged(context[0], "leads", {"order": "display_name,id"})


class Preferences(BaseModel):
    timezone: Literal["UTC", "Etc/UTC", "Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]
    reminders_enabled: bool


@router.get("/preferences")
async def preferences(context=Depends(session)):
    client, owner = context
    profile = await rows(client, "agent_profiles", params={
        "id": f"eq.{owner}", "select": "timezone,reminders_enabled"
    })
    if not profile:
        raise HTTPException(404, "Profil tidak ditemukan.")
    return profile[0]


@router.patch("/preferences")
async def save_preferences(item: Preferences, context=Depends(session)):
    client, owner = context
    return (await rows(client, "agent_profiles", "PATCH", {"id": f"eq.{owner}"},
                       item.model_dump()))[0]


class StageChange(BaseModel):
    stage: Stage


@router.patch("/leads/{lead_id}/stage")
async def change_stage(lead_id: UUID, item: StageChange, context=Depends(session)):
    client, owner = context
    return await rows(client, "leads", "PATCH", {
        "id": f"eq.{lead_id}", "agent_id": f"eq.{owner}", "archived_at": "is.null"
    }, item.model_dump())


def analytics_window(now: datetime, zone: str, days: int):
    local = now.astimezone(zone_info(zone))
    end = local.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
    return end - timedelta(days=days), end


@router.get("/analytics")
async def analytics(context=Depends(session), period: Literal["all", "7", "30", "90"] = "all",
                    zone: str = "UTC"):
    window = analytics_window(datetime.now(timezone.utc), zone, int(period)) if period != "all" else None

    def dates(column):
        if not window:
            return {}
        start, end = window
        return {"and": f"({column}.gte.{start.isoformat()},{column}.lt.{end.isoformat()})"}

    client, owner = context
    scope = {"agent_id": f"eq.{owner}", "order": "id"}
    prospects = await paged(client, "leads", {
        **scope, **dates("created_at"), "select": "stage", "archived_at": "is.null"
    })
    tasks = await paged(client, "follow_ups", {
        **scope, **dates("due_at"), "select": "status,leads!inner(id)", "leads.archived_at": "is.null"
    })
    return {"stages": Counter(p["stage"] for p in prospects),
            "tasks": Counter(t["status"] for t in tasks)}


@router.post("/leads", status_code=201)
async def create_lead(item: Lead, context=Depends(session)):
    client, owner = context
    contact = item.contact.strip() if item.contact else None
    try:
        return (await rows(client, "leads", "POST", data={**item.model_dump(), "contact": contact, "agent_id": owner}))[0]
    except HTTPException as exc:
        if exc.status_code != 409 or not contact:
            raise
        existing = await rows(client, "leads", params={"agent_id": f"eq.{owner}", "contact": f"eq.{contact}", "archived_at": "is.null", "limit": "1"})
        if existing:
            return existing[0]
        raise


@router.patch("/leads/{lead_id}")
async def edit_lead(lead_id: UUID, item: Lead, context=Depends(session)):
    return await rows(context[0], "leads", "PATCH", {"id": f"eq.{lead_id}"}, item.model_dump())


@router.post("/leads/{lead_id}/archive")
async def archive(lead_id: UUID, context=Depends(session)):
    return await rows(
        context[0],
        "leads",
        "PATCH",
        {"id": f"eq.{lead_id}"},
        {"archived_at": datetime.now(timezone.utc).isoformat()},
    )


@router.get("/leads/{lead_id}")
async def detail(lead_id: UUID, context=Depends(session)):
    client, _ = context
    lead = await rows(client, "leads", params={"id": f"eq.{lead_id}"})
    if not lead:
        raise HTTPException(404, "Prospek tidak ditemukan.")
    query = {"lead_id": f"eq.{lead_id}"}
    return {
        "lead": lead[0],
        "artifacts": await rows(client, "ai_artifacts", params={
            **query, "status": "in.(pending_review,approved)", "order": "created_at.desc,id",
            "select": "id,source_interaction_id,kind,status,proposal",
        }),
        "notes": await rows(
            client, "interactions", params={**query, "order": "occurred_at.desc,id"}
        ),
        "tasks": await rows(client, "follow_ups", params={**query, "order": "due_at,id"}),
    }


@router.post("/leads/{lead_id}/notes", status_code=201)
async def add_note(lead_id: UUID, item: Note, context=Depends(session)):
    client, owner = context
    return await rows(
        client,
        "interactions",
        "POST",
        data={
            **item.model_dump(),
            "agent_id": owner,
            "lead_id": str(lead_id),
            "occurred_at": datetime.now(timezone.utc).isoformat(),
        },
    )


@router.post("/leads/{lead_id}/tasks", status_code=201)
async def schedule(lead_id: UUID, item: Schedule, context=Depends(session)):
    client, owner = context
    return await rows(
        client,
        "follow_ups",
        "POST",
        data={**item.model_dump(mode="json"), "agent_id": owner, "lead_id": str(lead_id)},
    )


@router.get("/tasks")
async def queue(context=Depends(session)):
    return await paged(
        context[0],
        "follow_ups",
        params={
            "select": "id,lead_id,title,due_at,leads!inner(display_name),reminder_events(scheduled_for)",
            "leads.archived_at": "is.null",
            "status": "eq.open",
            "order": "due_at,id",
        },
    )


@router.post("/tasks/{task_id}/{action}")
async def change_task(
    task_id: UUID,
    action: Literal["reschedule", "complete", "cancel"],
    due_at: AwareDatetime | None = None,
    context=Depends(session),
):
    if action == "reschedule":
        if due_at is None:
            raise HTTPException(422, "Pilih waktu baru.")
        data = {"due_at": due_at.isoformat()}
    else:
        data = {
            "status": "completed" if action == "complete" else "cancelled",
            "completed_at": datetime.now(timezone.utc).isoformat()
            if action == "complete"
            else None,
        }
    return await rows(
        context[0], "follow_ups", "PATCH", {"id": f"eq.{task_id}", "status": "eq.open"}, data
    )
