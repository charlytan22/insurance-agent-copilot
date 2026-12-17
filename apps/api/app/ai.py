"""Local inference for one explicitly selected interaction."""
import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.crm import Stage, rows, session

router = APIRouter(prefix="/crm/leads/{lead_id}/ai")
ROOT = Path(__file__).resolve().parents[3]
WORKER = Path(__file__).with_name("infer.py")
slot = asyncio.Semaphore(1)
MESSAGES = {
    "call": "Kapan waktu yang nyaman untuk saya telepon?",
    "meeting": "Kapan Anda punya waktu untuk bertemu dan melanjutkan pembicaraan kita?",
    "documents": "Apakah ada dokumen yang ingin Anda bahas bersama?",
    "followup": "Apakah ada hal yang ingin Anda tanyakan sebelum kita lanjut?",
}


class Facts(BaseModel):
    model_config = ConfigDict(extra="forbid")
    intent: Literal["call", "meeting", "documents", "followup"]
    display_name: str = Field(max_length=200)
    contact: str = Field(max_length=500)


class Request(BaseModel):
    note_id: UUID
    kind: Literal["extraction", "message_draft"]


class Edits(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    display_name: str | None = Field(None, min_length=1, max_length=200)
    contact: str | None = Field(None, min_length=1, max_length=500)
    stage: Stage | None = None
    message: str | None = Field(None, min_length=1, max_length=2000)


def infer(note: str) -> Facts:
    model = Path(os.getenv("LLM_MODEL") or ROOT / ".venv/qwen.gguf")
    if not model.is_file():
        raise HTTPException(503, "Model lokal belum tersedia.")
    try:
        output = subprocess.run(
            [sys.executable, "-I", str(WORKER)], timeout=60, check=True, capture_output=True,
            input=json.dumps({"note": note, "model": str(model.resolve()), "schema": Facts.model_json_schema()}).encode(),
            env={k: v for k, v in os.environ.items() if k.upper() in {
                "PATH", "SYSTEMROOT", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "HOME"
            }},
        )
        return Facts.model_validate_json(output.stdout)
    except (OSError, subprocess.SubprocessError, ValidationError):
        raise HTTPException(503, "Model lokal tidak dapat memproses catatan.") from None


def proposal(note: str, facts: Facts, kind: str):
    if kind == "message_draft":
        return {"message": "Halo, terima kasih atas waktu Anda. " + MESSAGES[facts.intent]}
    name, contact = facts.display_name.strip(), facts.contact.strip()
    if not name or name not in note or not all(c.isalpha() or c in " .'-" for c in name):
        name = ""
    match = re.search(r"[\w.+-]+@[\w.-]+\.\w+|(?<!\w)\+?\d[\d -]{6,}\d(?!\w)", note)
    if not match or contact != match.group():
        contact = match.group() if match else ""
    stage = "in_discussion" if re.search(r"\b(sedang diskusi|dalam diskusi)\b", note, re.I) else ""
    return {"display_name": name, "contact": contact, "stage": stage}


@router.post("")
async def generate(lead_id: UUID, item: Request, context=Depends(session)):
    client, owner = context
    source = await rows(client, "interactions", params={
        "id": f"eq.{item.note_id}", "agent_id": f"eq.{owner}", "lead_id": f"eq.{lead_id}",
        "select": "body,leads!inner(id)", "leads.archived_at": "is.null",
    })
    if not source:
        raise HTTPException(404, "Catatan tidak tersedia.")
    note = source[0]["body"]
    if len(note) > 1500:
        raise HTTPException(422, "Pilih catatan yang lebih pendek.")
    if slot.locked():
        raise HTTPException(429, "Model sedang digunakan.")
    async with slot:
        facts = await asyncio.to_thread(infer, note)
    return (await rows(client, "ai_artifacts", "POST", data={
        "agent_id": owner, "lead_id": str(lead_id), "source_interaction_id": str(item.note_id),
        "kind": item.kind, "proposal": proposal(note, facts, item.kind),
    }))[0]


@router.post("/{artifact}/{decision}")
async def review(lead_id: UUID, artifact: UUID, decision: Literal["approved", "discarded"],
                 item: Edits, context=Depends(session)):
    edits = item.model_dump(exclude_none=True)
    if decision == "approved" and (not edits or ("message" in edits and len(edits) != 1)):
        raise HTTPException(422, "Pilih hasil yang akan disimpan.")
    return await rows(context[0], "rpc/review_ai", "POST", data={
        "artifact": str(artifact), "prospect": str(lead_id), "decision": decision, "edits": edits,
    })
