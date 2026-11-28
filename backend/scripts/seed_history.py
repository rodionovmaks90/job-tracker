"""Fill the database with sample past days so the History page has data.

Run from backend/ with the venv active:
    python -m scripts.seed_history --days 14
"""
import argparse
import random
from datetime import date, timedelta

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from app.database import SessionLocal
from app.models import DailyEntry, Task
from app.seed import seed

MINUTE_CHOICES = [0, 0, 30, 60, 60, 90, 120, 150, 180]  # repeats weight the odds
NOTES = [
    "Solved a few medium problems.",
    "Reviewed my notes and wrote a summary.",
    "Got stuck, will revisit tomorrow.",
    "Made good progress.",
    "Watched a talk and took notes.",
    "Sent several applications.",
]


def build_rows(task_ids: list[int], days: int, skip_chance: float, rng: random.Random):
    today = date.today()
    rows = []
    for offset in range(1, days + 1):  # start at 1: today is the board, not history
        if rng.random() < skip_chance:
            continue  # a day off
        day = today - timedelta(days=offset)
        for task_id in task_ids:
            minutes = rng.choice(MINUTE_CHOICES)
            worked = minutes > 0
            rows.append(
                {
                    "task_id": task_id,
                    "entry_date": day,
                    "planned_minutes": minutes,
                    "completed": worked and rng.random() < 0.7,
                    "notes": rng.choice(NOTES) if worked and rng.random() < 0.6 else "",
                }
            )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=14, help="how many past days to fill")
    parser.add_argument("--skip-chance", type=float, default=0.15, help="chance a day has no entries")
    parser.add_argument("--seed", type=int, default=None, help="random seed for repeatable data")
    parser.add_argument("--reset", action="store_true", help="delete ALL past entries first")
    args = parser.parse_args()

    seed()  # make sure the default tasks exist (no-op if tasks already exist)
    rng = random.Random(args.seed)

    with SessionLocal() as session:
        if args.reset:
            deleted = session.execute(
                delete(DailyEntry).where(DailyEntry.entry_date < date.today())
            ).rowcount
            print(f"Deleted {deleted} past entries.")

        task_ids = list(session.scalars(select(Task.id).where(Task.is_active).order_by(Task.id)))
        rows = build_rows(task_ids, args.days, args.skip_chance, rng)
        if not rows:
            print("Nothing to insert.")
            return

        result = session.execute(
            insert(DailyEntry).values(rows).on_conflict_do_nothing(constraint="uq_task_date")
        )
        session.commit()
        print(f"Inserted {result.rowcount} entries across up to {args.days} days.")


if __name__ == "__main__":
    main()