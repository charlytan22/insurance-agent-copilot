from datetime import datetime, timezone

from app.crm import analytics_window


def test_jakarta_rollover():
    before = datetime(2026, 12, 31, 16, 59, tzinfo=timezone.utc)
    after = datetime(2026, 12, 31, 17, tzinfo=timezone.utc)
    assert analytics_window(before, "Asia/Jakarta", 7)[1] == after
    start, end = analytics_window(after, "Asia/Jakarta", 7)
    assert start.isoformat() == "2026-12-26T00:00:00+07:00"
    assert end.isoformat() == "2027-01-02T00:00:00+07:00"
