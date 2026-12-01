from fastapi import Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.days import DayService
from app.services.history import HistoryService
from app.services.tasks import TaskService


def get_day_service(db: Session = Depends(get_db)) -> DayService:
    return DayService(db)


def get_history_service(db: Session = Depends(get_db)) -> HistoryService:
    return HistoryService(db)


def get_task_service(db: Session = Depends(get_db)) -> TaskService:
    return TaskService(db)
