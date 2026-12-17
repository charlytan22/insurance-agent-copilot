"""Internal n8n scheduler endpoint. No outbound customer messaging."""

import hmac
import os

import httpx
from fastapi import APIRouter, Header, HTTPException

router = APIRouter(prefix="/internal")


@router.post("/record-due-reminders")
async def record_due_reminders(x_reminder_secret: str | None = Header(default=None)):
    secret = os.getenv("REMINDER_WEBHOOK_SECRET")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    url = os.getenv("SUPABASE_URL")
    if not secret or not service_key or not url:
        raise HTTPException(503, "Konfigurasi pengingat belum lengkap.")
    if not x_reminder_secret or not hmac.compare_digest(x_reminder_secret, secret):
        raise HTTPException(401, "Akses ditolak.")
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                url.rstrip("/") + "/rest/v1/rpc/record_due_reminders",
                headers={"apikey": service_key, "Authorization": "Bearer " + service_key},
                json={},
            )
        response.raise_for_status()
        return {"recorded": response.json()}
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(503, "Pencatatan pengingat gagal.") from exc
