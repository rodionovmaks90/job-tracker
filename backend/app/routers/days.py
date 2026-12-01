from datetime import date

from fastapi import APIRouter, Depends

from app.dependencies import get_day_service
from app.schemas import DayOut, EntryOut, EntryUpdate
from app.services.days import DayService

router = APIRouter(prefix="/api/days", tags=["days"])


@router.get("/{day}", response_model=DayOut)
def get_day(day: date, service: DayService = Depends(get_day_service)) -> DayOut:
    return service.get_day(day)


@router.put("/{day}/entries/{task_id}", response_model=EntryOut)
def update_entry(
    day: date,
    task_id: int,
    payload: EntryUpdate,
    service: DayService = Depends(get_day_service),
) -> EntryOut:
    return service.update_entry(day, task_id, payload)
