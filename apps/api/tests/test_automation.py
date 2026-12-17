import asyncio

import httpx

from app.main import app


def test_scheduler_rejects_missing_secret(monkeypatch):
    monkeypatch.setenv("REMINDER_WEBHOOK_SECRET", "test-secret")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key")
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post("/internal/record-due-reminders")
            assert response.status_code == 401
            response = await client.post("/internal/record-due-reminders", headers={"x-reminder-secret": "wrong"})
            assert response.status_code == 401

    asyncio.run(run())


def test_scheduler_returns_only_the_event_count(monkeypatch):
    monkeypatch.setenv("REMINDER_WEBHOOK_SECRET", "test-secret")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "server-key")
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co/")
    requests = []

    async def rpc(self, url, **kwargs):
        assert url == "https://example.supabase.co/rest/v1/rpc/record_due_reminders"
        assert kwargs["headers"]["apikey"] == "server-key"
        assert kwargs["json"] == {}
        requests.append(url)
        return httpx.Response(200, request=httpx.Request("POST", url), json=2)

    monkeypatch.setattr(httpx.AsyncClient, "post", rpc)

    async def run():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            result = await client.request(
                "POST", "/internal/record-due-reminders",
                headers={"x-reminder-secret": "test-secret"},
            )
            assert result.status_code == 200
            assert result.json() == {"recorded": 2}
            assert len(requests) == 1

    asyncio.run(run())
