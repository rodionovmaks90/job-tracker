from datetime import date

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from datetime import date
from typing import Annotated

from app.models import DailyEntry


class EntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    task_id: int
    title: str
    planned_minutes: int
    completed: bool
    notes: str

    @classmethod
    def from_entry(cls, entry: DailyEntry) -> "EntryOut":
        return cls(
            task_id=entry.task_id,
            title=entry.task.title,
            planned_minutes=entry.planned_minutes,
            completed=entry.completed,
            notes=entry.notes,
        )


class DayOut(BaseModel):
    date: date
    entries: list[EntryOut]


class EntryUpdate(BaseModel):
    planned_minutes: int | None = Field(default=None, ge=0, le=720)
    completed: bool | None = None
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("planned_minutes")
    @classmethod
    def multiple_of_30(cls, v: int | None) -> int | None:
        if v is not None and v % 30 != 0:
            raise ValueError("planned_minutes must be a multiple of 30")
        return v


class TaskCreate(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str


class HistoryDay(BaseModel):
    date: date
    total_minutes: int
    completed_count: int
    total_count: int
    entries: list[EntryOut]