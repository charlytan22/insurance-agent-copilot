import asyncio

import httpx

from app.crm import session
from app.main import app


def test_private_routes_require_credentials():
    async def run():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            assert (await client.get("/crm/leads")).status_code == 401

    asyncio.run(run())


def test_follow_up_transitions_and_owner():
    owner = "00000000-0000-4000-8000-000000000001"
    lead_id = "10000000-0000-4000-8000-000000000001"
    sent = []

    def upstream(request):
        import json

        payload = json.loads(request.content)
        sent.append((request, payload))
        return httpx.Response(200, json=[{"id": lead_id}])

    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(upstream), base_url="http://supabase"
        ) as db:
            app.dependency_overrides[session] = lambda: (db, owner)
            try:
                async with httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app), base_url="http://test"
                ) as client:
                    assert (
                        await client.post(
                            "/crm/leads",
                            json={"display_name": "Synthetic lead", "agent_id": "ignored"},
                        )
                    ).status_code == 201
                    assert sent[-1][1]["agent_id"] == owner
                    assert (
                        await client.post(
                            f"/crm/leads/{lead_id}/tasks",
                            json={"title": "Call", "due_at": "2026-12-18T12:00:00"},
                        )
                    ).status_code == 422
                    assert (await client.post(f"/crm/tasks/{lead_id}/complete")).status_code == 200
                    request, payload = sent[-1]
                    assert request.url.params["status"] == "eq.open"
                    assert payload["status"] == "completed" and payload["completed_at"]
            finally:
                app.dependency_overrides.clear()

    asyncio.run(run())


def test_duplicate_contact_returns_existing_lead():
    owner = "00000000-0000-4000-8000-000000000001"
    lead_id = "10000000-0000-4000-8000-000000000001"
    calls = []

    def upstream(request):
        calls.append(request)
        if request.method == "POST":
            return httpx.Response(409, json={"code": "23505"})
        return httpx.Response(200, json=[{"id": lead_id, "display_name": "Synthetic lead"}])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(upstream), base_url="http://supabase") as db:
            app.dependency_overrides[session] = lambda: (db, owner)
            try:
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
                    response = await client.post("/crm/leads", json={"display_name": "Synthetic lead", "contact": "081234567890"})
                    assert response.status_code == 201
                    assert response.json()["id"] == lead_id
                    assert len(calls) == 2
            finally:
                app.dependency_overrides.clear()

    asyncio.run(run())
