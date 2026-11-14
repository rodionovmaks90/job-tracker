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
        existing = set (session.scalars(select(Task.title)))
        new_tasks = [Task(title=title) for title in DEFAULT_TASKS if title not in existing]
        session.add_all(new_tasks)
        session.commit()
        print(f"Seeded {len(new_tasks)} task(s) into the database.")


if __name__ == "__main__":
    seed()
