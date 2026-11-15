from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import DailyEntry
from app.schemas import HistoryDay

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[HistoryDay])
def get_history(
    days: int = Query(default=14, ge=1, le=365),
    db: Session = Depends(get_db),
) -> list[HistoryDay]:
    """Get a history of days with their total planned minutes and completed counts."""
    since = date.today() - timedelta(days=days)

    rows = db.execute(
        select(
            DailyEntry.entry_date,
            func.sum(DailyEntry.planned_minutes).label("total_minutes"),
            func.sum(case((DailyEntry.completed, 1), else_=0)).label("completed_count"),
            func.count().label("total_count"),
        )
        .where(DailyEntry.entry_date >= since, DailyEntry.entry_date <= date.today())
        .group_by(DailyEntry.entry_date)
        .order_by(DailyEntry.entry_date.desc())
    ).all()

    return [
        HistoryDay(
            date=r[0],
            total_minutes=int(r[1]),
            completed_count=int(r[2]),
            total_count=r[3],
        )
        for r in rows
    ]