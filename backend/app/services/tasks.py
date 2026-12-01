from sqlalchemy.orm import Session

from app.errors import NotFoundError
from app.repositories.tasks import TaskRepository
from app.schemas import TaskOut


class TaskService:
    def __init__(self, db: Session):
        self.db = db
        self.tasks = TaskRepository(db)

    def create(self, title: str) -> TaskOut:
        task = self.tasks.add(title)
        self.db.commit()
        self.db.refresh(task)
        return TaskOut.model_validate(task)

    def deactivate(self, task_id: int) -> None:
        task = self.tasks.get(task_id)
        if task is None:
            raise NotFoundError("Task not found")
        task.is_active = False  # already inactive: no change, still success (idempotent)
        self.db.commit()
