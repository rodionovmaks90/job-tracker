from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import DailyEntry, Task
from app.schemas import EntryOut, HistoryDay
from app.routers.days import _to_entry_out

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[HistoryDay])
def get_history(
    before: date,
    days: int = Query(default=14, ge=1, le=365),
    db: Session = Depends(get_db),
) -> list[HistoryDay]:
    since = before - timedelta(days=days)

    entries = db.scalars(
        select(DailyEntry)
        .join(Task)
        .options(selectinload(DailyEntry.task))
        .where(DailyEntry.entry_date >= since, DailyEntry.entry_date < before)
        .order_by(DailyEntry.entry_date.desc(), Task.id)
    ).all()

    by_day: dict[date, list[EntryOut]] = {}
    for entry in entries:
        by_day.setdefault(entry.entry_date, []).append(_to_entry_out(entry))

    return [
        HistoryDay(
            date=day,
            total_minutes=sum(e.planned_minutes for e in items),
            completed_count=sum(1 for e in items if e.completed),
            total_count=len(items),
            entries=items,
        )
        for day, items in by_day.items()
    ]