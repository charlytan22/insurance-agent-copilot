"""Resolve explicit Indonesian scheduling phrases relative to the source note."""
import re
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException

DAYS = "senin selasa rabu kamis jumat sabtu minggu".split()
MONTHS = "januari februari maret april mei juni juli agustus september oktober november desember".split()
ZONES = {"wib": "Asia/Jakarta", "wita": "Asia/Makassar", "wit": "Asia/Jayapura"}
WHEN = re.compile(
    r"\b(hari ini|besok|lusa|" + "|".join(DAYS) + r"|"
    r"\d{4}-\d{2}-\d{2}|\d{1,2} (?:"
    + "|".join(MONTHS) + r")(?: \d{4})?|\d{1,2}/\d{1,2}/\d{4})\b"
)
CLOCK = re.compile(
    r"\b(?:(?:jam|pukul)\s*(\d{1,2})(?:[.:](\d{2}))?|(\d{1,2})[.:](\d{2}))"
    r"\b(?![.:]\d)(?:\s*(pagi|siang|sore|malam))?"
)


def zone_info(name: str):
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        raise HTTPException(422, "Zona waktu tidak valid.") from None


def calendar_day(value: str, base: date):
    if value in DAYS:
        delta = (DAYS.index(value) - base.weekday()) % 7
        return base + timedelta(days=delta) if delta else None
    if value in ("hari ini", "besok", "lusa"):
        return base + timedelta(days=("hari ini", "besok", "lusa").index(value))
    if "-" in value:
        return date.fromisoformat(value)
    if "/" in value:
        return datetime.strptime(value, "%d/%m/%Y").date()
    day, month, *year = value.split()
    return date(int(year[0]) if year else base.year, MONTHS.index(month) + 1, int(day))


def suggestion(note: str, occurred: datetime, zone: str, title: str):
    text = note.lower().replace("jum'at", "jumat")
    markers = set(re.findall(r"\b(?:wib|wita|wit)\b", text))
    if len(markers) == 1:
        zone = ZONES[next(iter(markers))]
    base = occurred.astimezone(zone_info(zone)).date()
    result = {"zone": zone, "title": title, "date": "", "time": ""}
    dates = WHEN.findall(text)
    clocks = CLOCK.findall(text)
    if (len(markers) > 1 or len(dates) > 1 or len(clocks) > 1
            or re.search(r"\b(?:atau|minggu depan|minggu ini|sebelum|setelah|sekitar|kemarin|batal|jangan|tidak jadi)\b", text)):
        return result
    if dates:
        try:
            day = calendar_day(dates[0], base)
        except ValueError:
            return result
        if day:
            result["date"] = day.isoformat()
    if clocks:
        h, m, h24, m24, period = clocks[0]
        hour, minute = int(h or h24), int(m or m24 or 0)
        if hour > 23 or minute > 59:
            return result
        if period:
            if hour > 12 or hour == 0:
                return result
            if period in ("siang", "sore", "malam") and hour != 12:
                hour += 12
            if hour == 12 and period != "siang":
                return result
        elif len(h or h24) == 1 and hour < 7:
            return result
        result["time"] = f"{hour:02}:{minute:02}"
    return result


def instant(local: datetime, zone: str):
    tz = zone_info(zone)
    aware = local.replace(tzinfo=tz)
    if aware.utcoffset() != aware.replace(fold=1).utcoffset():
        raise HTTPException(422, "Pilih waktu yang tidak ambigu.")
    return aware.astimezone(timezone.utc)
