from sqlalchemy import select

from app.database import SessionLocal
from app.models import Task

DEFAULT_TASKS = [
    "Practicing algorithms",
    "Applying for jobs and replying to recruiters",
    "Working on personal projects",
    "Refreshing memory in Angular, FastAPI, Node.js, and other technologies",
    "Learning AI agents",
    "Learning cyber security",
]


def seed() -> None:
    with SessionLocal() as session:
        if session.scalar(select(Task.id).limit(1)) is not None:
            print("Task already exist, skipping seed.")
            return
        session.add_all(Task(title=t) for t in DEFAULT_TASKS)
        session.commit()
        print(f"Inserted {len(DEFAULT_TASKS)} task(s).")


if __name__ == "__main__":
    seed()
