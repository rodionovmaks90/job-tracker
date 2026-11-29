import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.database import Base, get_db
from app.main import app
from app.models import Task
from tests.db_utils import ensure_database

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://tracker:tracker@localhost:5432/tracker_test",
)

# Safety net: never run destructive test setup against a non-test database.
assert TEST_DATABASE_URL.rsplit("/", 1)[-1].endswith("_test"), (
    "TEST_DATABASE_URL must point at a database whose name ends with '_test'"
)


ensure_database(TEST_DATABASE_URL)
engine = create_engine(TEST_DATABASE_URL)
TestingSession = sessionmaker(bind=engine, autoflush=False)


@pytest.fixture(autouse=True)
def _clean_tables():
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db():
    with TestingSession() as session:
        yield session


@pytest.fixture
def client():
    def override_get_db():
        with TestingSession() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def task_ids(db):
    tasks = [
        Task(title="Algorithms"),
        Task(title="Projects"),
        Task(title="Old task", is_active=False),
    ]
    db.add_all(tasks)
    db.commit()
    return [t.id for t in tasks]  # [active, active, inactive]
