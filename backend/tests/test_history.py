HISTORY = "/api/history?before=2026-11-14"


def _entry(task_id, title, minutes, completed):
    return {
        "task_id": task_id,
        "title": title,
        "planned_minutes": minutes,
        "completed": completed,
        "notes": "",
    }


def test_history_summarises_past_days_newest_first(client, task_ids):
    client.get("/api/days/2026-11-13")
    client.put(
        f"/api/days/2026-11-13/entries/{task_ids[0]}",
        json={"planned_minutes": 90, "completed": True},
    )
    client.put(
        f"/api/days/2026-11-13/entries/{task_ids[1]}",
        json={"planned_minutes": 30},
    )
    client.get("/api/days/2026-11-12")

    response = client.get(HISTORY)

    assert response.status_code == 200
    assert response.json() == [
        {
            "date": "2026-11-13",
            "total_minutes": 120,
            "completed_count": 1,
            "total_count": 2,
            "entries": [
                _entry(task_ids[0], "Algorithms", 90, True),
                _entry(task_ids[1], "Projects", 30, False),
            ],
        },
        {
            "date": "2026-11-12",
            "total_minutes": 0,
            "completed_count": 0,
            "total_count": 2,
            "entries": [
                _entry(task_ids[0], "Algorithms", 0, False),
                _entry(task_ids[1], "Projects", 0, False),
            ],
        },
    ]


def test_history_keeps_tasks_deleted_later(client, task_ids):
    client.get("/api/days/2026-11-13")

    client.delete(f"/api/tasks/{task_ids[0]}")

    titles = [e["title"] for e in client.get(HISTORY).json()[0]["entries"]]
    assert titles == ["Algorithms", "Projects"]


def test_history_excludes_the_before_date(client, task_ids):
    client.get("/api/days/2026-11-14")

    assert client.get(HISTORY).json() == []


def test_history_uses_the_clients_date_not_the_servers(client, task_ids):
    client.get("/api/days/2026-11-14")

    response = client.get("/api/history?before=2026-11-15")

    assert [d["date"] for d in response.json()] == ["2026-11-14"]


def test_history_respects_days_window(client, task_ids):
    client.get("/api/days/2026-11-04")  # 10 days before

    assert client.get(f"{HISTORY}&days=5").json() == []
    assert len(client.get(f"{HISTORY}&days=14").json()) == 1


def test_history_validates_parameters(client):
    assert client.get("/api/history").status_code == 422  # before is required
    assert client.get("/api/history?before=nope").status_code == 422
    assert client.get(f"{HISTORY}&days=0").status_code == 422
    assert client.get(f"{HISTORY}&days=1000").status_code == 422