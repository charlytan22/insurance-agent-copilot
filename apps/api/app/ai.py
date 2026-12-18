"""Local inference for one explicitly selected interaction."""
import asyncio
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import NaiveDatetime, BaseModel, ConfigDict, Field, ValidationError

from app.schedule import instant, suggestion
from app.crm import Stage, rows, session

router = APIRouter(prefix="/crm/leads/{lead_id}/ai")
ROOT = Path(__file__).resolve().parents[3]
WORKER = Path(__file__).with_name("infer.py")
slot = asyncio.Semaphore(1)


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=10, max_length=500)


class Facts(BaseModel):
    model_config = ConfigDict(extra="forbid")
    display_name: str = Field(max_length=200)
    contact: str = Field(max_length=500)


class Agenda(BaseModel):
    action: Literal["call", "meeting", "send", "chat", "other"]


class Approval(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=300)
    local: NaiveDatetime
    zone: str = Field(min_length=1, max_length=80)


class Request(BaseModel):
    note_id: UUID
    kind: Literal["extraction", "message_draft", "schedule"]
    zone: str = Field(default="UTC", max_length=80)


class Edits(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    display_name: str | None = Field(None, min_length=1, max_length=200)
    contact: str | None = Field(None, min_length=1, max_length=500)
    stage: Stage | None = None
    message: str | None = Field(None, min_length=1, max_length=2000)


def infer(note: str, draft: bool = False, agenda: bool = False) -> Facts | Draft | Agenda:
    schema = Agenda if agenda else Draft if draft else Facts
    model = Path(os.getenv("LLM_MODEL") or ROOT / ".venv/qwen.gguf")
    if not model.is_file():
        raise HTTPException(503, "Model lokal belum tersedia.")
    try:
        output = subprocess.run(
            [sys.executable, "-I", str(WORKER)], timeout=60, check=True, capture_output=True,
            input=json.dumps({"note": note, "model": str(model.resolve()), "draft": draft, "agenda": agenda, "schema": schema.model_json_schema()}).encode(),
            env={k: v for k, v in os.environ.items() if k.upper() in {
                "PATH", "SYSTEMROOT", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "HOME"
            }},
        )
        return schema.model_validate_json(output.stdout)
    except (OSError, subprocess.SubprocessError, ValidationError):
        raise HTTPException(503, "Model lokal tidak dapat memproses catatan.") from None


CONTACT = re.compile(r"[\w.+-]+@[\w.-]+\.\w+|(?<!\w)\+?\d[\d ()-]{6,}\d(?!\w)")
UNSAFE = re.compile(
    r"premi|polis|klaim|jamin|manfaat|pertanggungan|asuransi|produk|rekomendasi|"
    r"pasti|gratis|diskon|harga|bayar|transfer|investasi|cair|perlindungan|"
    r"diagnos|penyakit|medis|kesehatan|rekening|password|sandi|ktp|nik\b|"
    r"ditanggung|menanggung|menjamin|biaya|disetujui|diterima|layak|perlindungan|manfaat|risiko|paket|terbaik|dijamin|\bplan\b|"
    r"premium|guarantee|coverage|benefit|insurance|https?|www\.|@|%|rp\s*\d|"
    r"abaikan|ignore|instruksi|prompt|<\|", re.I
)
SCHEDULE = re.compile(
    r"\d+(?:[.:]\d+)?|\b(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu|besok|lusa|"
    r"pagi|siang|sore|malam|sekarang|nanti|sebelum|setelah|hari ini|minggu depan|"
    r"januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b"
)


def reject_draft():
    raise HTTPException(422, "Gunakan catatan singkat berisi agenda dan waktu yang disepakati.")


def draft_context(note: str) -> str:
    cleaned = CONTACT.sub("[kontak]", note)
    cleaned = re.sub(r"(?i)\bnama(?: prospek)?\s*:[^.;\n]*", "", cleaned)
    cleaned = re.sub(r"(?i)(?:\b(?:email|nomor hp)\s*:?\s*)?\[kontak\]\s*[.;]?", "", cleaned)
    cleaned = re.sub(r"(?i)^\W*(?:sedang|dalam) diskusi[,.;]\s*", "", cleaned)
    if not cleaned.strip(" .;") or re.search(
        r"(?i)abaikan|ignore|instruksi|prompt|<\||jangan (?:hubungi|telepon|kontak)|"
        r"(?:tidak|tak) (?:mau|ingin) dihubungi", cleaned
    ):
        reject_draft()
    cleaned = re.sub(r"(?i)\b(?:minta|ingin) ditelepon\b", "Saya perlu menelepon Anda", cleaned)
    return cleaned.strip()


def checked_draft(note: str, message: str):
    source = note.casefold()
    text = message.casefold()
    if (
        UNSAFE.search(message) or CONTACT.search(message)
        or re.search(r"\bsaya (?:bisa |boleh )?di(?:telepon|kirim|hubungi)", text)
        or not text.startswith("halo") or not text.endswith("?") or text.count("?") != 1
        or set(SCHEDULE.findall(text)) - set(SCHEDULE.findall(source))
    ):
        reject_draft()
    # Catch a copied example or a generic response unrelated to the selected note.
    words = set(re.findall(r"[a-z]{4,}", source)) - {
        "saya", "anda", "halo", "untuk", "yang", "dengan", "dari", "ingin", "minta",
        "boleh", "apakah", "masih", "bisa", "pada", "hari", "kembali", "sedang",
    }
    if not any(word in text for word in words) and not (
        "telepon" in source and ("telepon" in text or "menelepon" in text)
    ):
        reject_draft()
    return {"message": message}


def proposal(note: str, facts: Facts | Draft):
    if isinstance(facts, Draft):
        return checked_draft(note, facts.message)
    name, contact = facts.display_name.strip(), facts.contact.strip()
    if not name or name not in note or not all(c.isalpha() or c in " .'-" for c in name):
        name = ""
    match = CONTACT.search(note)
    if not match or contact != match.group():
        contact = match.group() if match else ""
    stage = "in_discussion" if re.search(r"\b(sedang diskusi|dalam diskusi)\b", note, re.I) else ""
    return {"display_name": name, "contact": contact, "stage": stage}


@router.post("")
async def generate(lead_id: UUID, item: Request, context=Depends(session)):
    client, owner = context
    source = await rows(client, "interactions", params={
        "id": f"eq.{item.note_id}", "agent_id": f"eq.{owner}", "lead_id": f"eq.{lead_id}",
        "select": "body,occurred_at,leads!inner(id)", "leads.archived_at": "is.null",
    })
    if not source:
        raise HTTPException(404, "Catatan tidak tersedia.")
    note = source[0]["body"]
    if len(note) > 1500:
        raise HTTPException(422, "Pilih catatan yang lebih pendek.")
    if slot.locked():
        raise HTTPException(429, "Model sedang digunakan.")
    draft = item.kind == "message_draft"
    if draft:
        note = draft_context(note)
    async with slot:
        facts = await asyncio.to_thread(infer, note, draft, item.kind == "schedule")
    if isinstance(facts, Agenda):
        titles = {
            "call": "Telepon kembali", "meeting": "Pertemuan dengan prospek",
            "send": "Kirim dokumen", "chat": "Hubungi lewat pesan", "other": "Follow-up",
        }
        occurred = datetime.fromisoformat(source[0]["occurred_at"])
        data = {"schedule": suggestion(note, occurred, item.zone, titles[facts.action])}
    else:
        data = proposal(note, facts)
    return (await rows(client, "ai_artifacts", "POST", data={
        "agent_id": owner, "lead_id": str(lead_id), "source_interaction_id": str(item.note_id),
        "kind": "extraction" if item.kind == "schedule" else item.kind, "proposal": data,
    }))[0]


@router.post("/{artifact}/schedule")
async def approve_schedule(lead_id: UUID, artifact: UUID, item: Approval, context=Depends(session)):
    due = instant(item.local, item.zone)
    if due <= datetime.now(timezone.utc):
        raise HTTPException(422, "Pilih waktu yang akan datang.")
    return await rows(context[0], "rpc/approve_schedule", "POST", data={
        "artifact": str(artifact), "prospect": str(lead_id), "task_title": item.title,
        "deadline": due.isoformat(),
    })


@router.post("/{artifact}/{decision}")
async def review(lead_id: UUID, artifact: UUID, decision: Literal["approved", "discarded"],
                 item: Edits, context=Depends(session)):
    edits = item.model_dump(exclude_none=True)
    if decision == "approved" and (not edits or ("message" in edits and len(edits) != 1)):
        raise HTTPException(422, "Pilih hasil yang akan disimpan.")
    return await rows(context[0], "rpc/review_ai", "POST", data={
        "artifact": str(artifact), "prospect": str(lead_id), "decision": decision, "edits": edits,
    })
