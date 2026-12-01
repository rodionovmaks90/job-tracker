from fastapi import APIRouter, Depends

from app.dependencies import get_task_service
from app.schemas import TaskCreate, TaskOut
from app.services.tasks import TaskService

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate, service: TaskService = Depends(get_task_service)) -> TaskOut:
    return service.create(payload.title)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, service: TaskService = Depends(get_task_service)) -> None:
    service.deactivate(task_id)