from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import DailyEntry, Task
from app.schemas import DayOut, EntryOut


router = APIRouter(prefix="/api/days", tags=["days"])


def _to_entry_out(entry) -> EntryOut:
    return EntryOut(
        task_id=entry.task_id,
        title=entry.task.title,
        planned_minutes=entry.planned_minutes,
        completed=entry.completed,
        notes=entry.notes,
    )


@router.get("/{day}", response_model=DayOut)
async def get_day(day: date, db: Session = Depends(get_db)) -> DayOut:
    """Get a day with its entries."""
    active_tasks = db.scalars(
        select(Task).where(Task.is_active).order_by(Task.id)
    ).all()

    existing_tasks_ids = set(
        db.scalars(select(DailyEntry.task_id).where(DailyEntry.entry_date == day))
    )

    missing = [t for t in active_tasks if t.id not in existing_tasks_ids]
    if missing:
        db.add_all(
            DailyEntry(
                task_id=t.id,
                entry_date=day,
                planned_minutes=0,
                completed=False,
                notes="",
            )
            for t in missing
        )
        db.commit()

    entries = db.scalars(
        select(DailyEntry)
        .join(Task)
        .where(DailyEntry.entry_date == day)
        .options(selectinload(DailyEntry.task))
        .order_by(Task.id)
    ).all()

    return DayOut(date=day, entries=[_to_entry_out(e) for e in entries])

