from datetime import date

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, selectinload

from app.models import DailyEntry, Task


class EntryRepository:
    def __init__(self, db: Session):
        self.db = db

    def task_ids_for_day(self, day: date) -> set[int]:
        return set(self.db.scalars(select(DailyEntry.task_id).where(DailyEntry.entry_date == day)))

    def add_blank(self, day: date, task_ids: list[int]) -> None:
        if not task_ids:
            return
        rows = [
            {"task_id": t, "entry_date": day, "planned_minutes": 0, "completed": False, "notes": ""}
            for t in task_ids
        ]
        self.db.execute(
            insert(DailyEntry).values(rows).on_conflict_do_nothing(constraint="uq_task_date")
        )

    def list_active_for_day(self, day: date) -> list[DailyEntry]:
        return list(
            self.db.scalars(
                select(DailyEntry)
                .join(Task)
                .where(DailyEntry.entry_date == day, Task.is_active)
                .options(selectinload(DailyEntry.task))
                .order_by(Task.id)
            )
        )

    def get(self, day: date, task_id: int) -> DailyEntry | None:
        return self.db.scalars(
            select(DailyEntry)
            .where(DailyEntry.entry_date == day, DailyEntry.task_id == task_id)
            .options(selectinload(DailyEntry.task))
        ).first()

    def list_between(self, start: date, end: date) -> list[DailyEntry]:
        """Entries with start <= date < end, including soft-deleted tasks."""
        return list(
            self.db.scalars(
                select(DailyEntry)
                .join(Task)
                .where(DailyEntry.entry_date >= start, DailyEntry.entry_date < end)
                .options(selectinload(DailyEntry.task))
                .order_by(DailyEntry.entry_date.desc(), Task.id)
            )
        )
