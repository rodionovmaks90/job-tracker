from datetime import date

from sqlalchemy.orm import Session

from app.errors import NotFoundError
from app.repositories.entries import EntryRepository
from app.repositories.tasks import TaskRepository
from app.schemas import DayOut, EntryOut, EntryUpdate


class DayService:
    def __init__(self, db: Session):
        self.db = db
        self.tasks = TaskRepository(db)
        self.entries = EntryRepository(db)

    def get_day(self, day: date) -> DayOut:
        active = self.tasks.list_active()
        existing = self.entries.task_ids_for_day(day)
        missing = [t.id for t in active if t.id not in existing]
        if missing:
            self.entries.add_blank(day, missing)
            self.db.commit()

        entries = self.entries.list_active_for_day(day)
        return DayOut(date=day, entries=[EntryOut.from_entry(e) for e in entries])

    def update_entry(self, day: date, task_id: int, changes: EntryUpdate) -> EntryOut:
        entry = self.entries.get(day, task_id)
        if entry is None:
            raise NotFoundError(f"No entry found for task_id {task_id} on {day}")

        for field, value in changes.model_dump(exclude_unset=True).items():
            if value is not None:  # columns are NOT NULL: ignore explicit nulls
                setattr(entry, field, value)

        self.db.commit()
        self.db.refresh(entry)
        return EntryOut.from_entry(entry)
