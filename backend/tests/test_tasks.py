DAY = "2026-11-14"


def test_create_task_returns_201_and_trims_title(client):
    response = client.post("/api/tasks", json={"title": "  Read a book  "})

    assert response.status_code == 201
    assert response.json()["title"] == "Read a book"
    assert isinstance(response.json()["id"], int)


def test_create_task_rejects_blank_title(client):
    assert client.post("/api/tasks", json={"title": "   "}).status_code == 422
    assert client.post("/api/tasks", json={}).status_code == 422


def test_created_task_appears_on_the_board(client, task_ids):
    client.get(f"/api/days/{DAY}")

    client.post("/api/tasks", json={"title": "Read a book"})

    titles = [e["title"] for e in client.get(f"/api/days/{DAY}").json()["entries"]]
    assert titles == ["Algorithms", "Projects", "Read a book"]


def test_deleted_task_disappears_from_the_board(client, task_ids):
    client.get(f"/api/days/{DAY}")

    response = client.delete(f"/api/tasks/{task_ids[0]}")

    assert response.status_code == 204
    titles = [e["title"] for e in client.get(f"/api/days/{DAY}").json()["entries"]]
    assert titles == ["Projects"]


def test_delete_is_idempotent(client, task_ids):
    assert client.delete(f"/api/tasks/{task_ids[0]}").status_code == 204
    assert client.delete(f"/api/tasks/{task_ids[0]}").status_code == 204


def test_delete_unknown_task_returns_404(client):
    assert client.delete("/api/tasks/99999").status_code == 404
