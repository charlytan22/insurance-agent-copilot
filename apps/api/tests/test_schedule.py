from datetime import datetime, timezone

import pytest
from fastapi import HTTPException

from app.schedule import instant, suggestion

SOURCE = datetime(2026, 12, 31, 16, 30, tzinfo=timezone.utc)


@pytest.mark.parametrize("text,day,clock", [
    ("Telepon besok jam 3 sore", "2027-01-01", "15:00"),
    ("Lusa pukul 09.15", "2027-01-02", "09:15"),
    ("Senin 14:30", "2027-01-04", "14:30"),
    ("Besok 15.00", "2027-01-01", "15:00"),
    ("Besok pagi", "2027-01-01", ""),
    ("Besok jam 3", "2027-01-01", ""),
    ("12 Januari 2027 jam 10", "2027-01-12", "10:00"),
    ("Besok atau lusa jam 10", "", ""),
    ("Batal telepon besok jam 10", "", ""),
    ("31 Februari 2027 jam 11", "", ""),
    ("Tanya dokumen", "", ""),
])
def test_schedule_from_note(text, day, clock):
    result = suggestion(text, SOURCE, "Asia/Jakarta", "Telepon")
    assert (result["date"], result["time"]) == (day, clock)


def test_explicit_zone_overrides_agent_at_midnight():
    result = suggestion("Besok jam 10 WITA", SOURCE, "Asia/Jakarta", "Telepon")
    assert result["date"] == "2027-01-02"
    assert instant(datetime(2027, 1, 2, 10), result["zone"]).hour == 2
    assert instant(datetime(2027, 1, 2, 10), "Asia/Jayapura").hour == 1


def test_ambiguous_dst_requires_correction():
    with pytest.raises(HTTPException):
        instant(datetime(2026, 11, 1, 1, 30), "America/New_York")
