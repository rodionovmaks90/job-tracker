from sqlalchemy import func, select

from app.models import DailyEntry

DAY = "2026-11-14"


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_get_day_creates_entries_for_active_tasks(client, task_ids):
    response = client.get(f"/api/days/{DAY}")

    assert response.status_code == 200
    body = response.json()
    assert body["date"] == DAY
    assert [e["title"] for e in body["entries"]] == ["Algorithms", "Projects"]
    for entry in body["entries"]:
        assert entry["planned_minutes"] == 0
        assert entry["completed"] is False
        assert entry["notes"] == ""


def test_get_day_is_idempotent(client, db, task_ids):
    client.get(f"/api/days/{DAY}")
    client.get(f"/api/days/{DAY}")

    count = db.scalar(select(func.count()).select_from(DailyEntry))
    assert count == 2  # not 4


def test_get_day_rejects_invalid_date(client):
    response = client.get("/api/days/not-a-date")
    assert response.status_code == 422


def test_update_entry_sets_all_fields(client, task_ids):
    client.get(f"/api/days/{DAY}")

    response = client.put(
        f"/api/days/{DAY}/entries/{task_ids[0]}",
        json={"planned_minutes": 90, "completed": True, "notes": "Graphs"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["planned_minutes"] == 90
    assert body["completed"] is True
    assert body["notes"] == "Graphs"


def test_update_entry_is_partial(client, task_ids):
    client.get(f"/api/days/{DAY}")
    url = f"/api/days/{DAY}/entries/{task_ids[0]}"
    client.put(url, json={"planned_minutes": 60, "completed": True})

    response = client.put(url, json={"notes": "only notes"})

    body = response.json()
    assert body["notes"] == "only notes"
    assert body["planned_minutes"] == 60  # untouched
    assert body["completed"] is True  # untouched


def test_update_entry_rejects_non_multiple_of_30(client, task_ids):
    client.get(f"/api/days/{DAY}")

    response = client.put(
        f"/api/days/{DAY}/entries/{task_ids[0]}", json={"planned_minutes": 45}
    )

    assert response.status_code == 422


def test_update_entry_ignores_null_notes(client, task_ids):
    client.get(f"/api/days/{DAY}")
    url = f"/api/days/{DAY}/entries/{task_ids[0]}"
    client.put(url, json={"notes": "keep me"})

    response = client.put(url, json={"notes": None})

    assert response.status_code == 200
    assert response.json()["notes"] == "keep me"


def test_update_entry_returns_404_when_day_not_opened(client, task_ids):
    response = client.put(
        f"/api/days/{DAY}/entries/{task_ids[0]}", json={"notes": "x"}
    )
    assert response.status_code == 404
