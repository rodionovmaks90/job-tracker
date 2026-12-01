from datetime import date

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_history_service
from app.schemas import HistoryDay
from app.services.history import HistoryService

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[HistoryDay])
def get_history(
    before: date,
    days: int = Query(default=14, ge=1, le=365),
    service: HistoryService = Depends(get_history_service),
) -> list[HistoryDay]:
    return service.get_history(before, days)