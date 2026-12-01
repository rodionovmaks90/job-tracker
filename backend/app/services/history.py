from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.repositories.entries import EntryRepository
from app.schemas import EntryOut, HistoryDay


class HistoryService:
    def __init__(self, db: Session):
        self.entries = EntryRepository(db)

    def get_history(self, before: date, days: int) -> list[HistoryDay]:
        since = before - timedelta(days=days)

        by_day: dict[date, list[EntryOut]] = {}
        for entry in self.entries.list_between(since, before):
            by_day.setdefault(entry.entry_date, []).append(EntryOut.from_entry(entry))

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
