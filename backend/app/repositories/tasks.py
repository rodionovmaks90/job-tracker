from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Task


class TaskRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_active(self) -> list[Task]:
        return list(self.db.scalars(select(Task).where(Task.is_active).order_by(Task.id)))

    def get(self, task_id: int) -> Task | None:
        return self.db.get(Task, task_id)

    def add(self, title: str) -> Task:
        task = Task(title=title)
        self.db.add(task)
        self.db.flush()  # assigns task.id without ending the transaction
        return task
