import os

from collections.abc import Iterator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://tracker:tracker@localhost:5432/tracker"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


# TODO: Consider switching to AsyncSession for better performance with async
def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session

