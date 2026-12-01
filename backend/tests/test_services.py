from datetime import date

import pytest

from app.errors import NotFoundError
from app.schemas import EntryUpdate
from app.services.days import DayService
from app.services.tasks import TaskService

DAY = date(2026, 11, 14)


def titles(board) -> list[str]:
    return [e.title for e in board.entries]


def test_get_day_creates_entries_only_for_active_tasks(db, task_ids):
    assert titles(DayService(db).get_day(DAY)) == ["Algorithms", "Projects"]


def test_get_day_picks_up_a_task_created_after_the_day_was_opened(db, task_ids):
    DayService(db).get_day(DAY)

    TaskService(db).create("Read")

    assert titles(DayService(db).get_day(DAY)) == ["Algorithms", "Projects", "Read"]


def test_update_entry_for_an_unopened_day_raises_not_found(db, task_ids):
    with pytest.raises(NotFoundError):
        DayService(db).update_entry(DAY, task_ids[0], EntryUpdate(notes="x"))


def test_update_entry_ignores_explicit_nulls(db, task_ids):
    service = DayService(db)
    service.get_day(DAY)
    service.update_entry(DAY, task_ids[0], EntryUpdate(notes="keep me"))

    result = service.update_entry(DAY, task_ids[0], EntryUpdate(notes=None))

    assert result.notes == "keep me"


def test_deactivate_twice_is_fine(db, task_ids):
    service = TaskService(db)
    service.deactivate(task_ids[0])
    service.deactivate(task_ids[0])


def test_deactivate_unknown_task_raises_not_found(db):
    with pytest.raises(NotFoundError):
        TaskService(db).deactivate(99999)
