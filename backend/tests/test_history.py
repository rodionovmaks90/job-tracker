from datetime import date, timedelta


def _day(offset: int) -> str:
    return (date.today() - timedelta(days=offset)).isoformat()


def test_history_summarises_past_days_newest_first(client, task_ids):
    yesterday, two_days_ago = _day(1), _day(2)

    client.get(f"/api/days/{yesterday}")
    client.put(
        f"/api/days/{yesterday}/entries/{task_ids[0]}",
        json={"planned_minutes": 90, "completed": True},
    )
    client.put(
        f"/api/days/{yesterday}/entries/{task_ids[1]}",
        json={"planned_minutes": 30},
    )
    client.get(f"/api/days/{two_days_ago}")

    response = client.get("/api/history?days=14")

    assert response.status_code == 200
    assert response.json() == [
        {
            "date": yesterday,
            "total_minutes": 120,
            "completed_count": 1,
            "total_count": 2,
        },
        {
            "date": two_days_ago,
            "total_minutes": 0,
            "completed_count": 0,
            "total_count": 2,
        },
    ]


def test_history_excludes_today(client, task_ids):
    client.get(f"/api/days/{_day(0)}")

    response = client.get("/api/history")

    assert response.json() == []


def test_history_respects_days_window(client, task_ids):
    client.get(f"/api/days/{_day(10)}")

    assert client.get("/api/history?days=5").json() == []
    assert len(client.get("/api/history?days=14").json()) == 1


def test_history_rejects_invalid_days(client):
    assert client.get("/api/history?days=0").status_code == 422
    assert client.get("/api/history?days=1000").status_code == 422
