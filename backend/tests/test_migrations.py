import os
import subprocess
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import make_url

from tests.conftest import TEST_DATABASE_URL
from tests.db_utils import recreate_database

BACKEND_DIR = Path(__file__).resolve().parents[1]
MIGRATION_DB_URL = make_url(TEST_DATABASE_URL).set(database="tracker_migration_test")


def alembic(*args: str) -> subprocess.CompletedProcess:
    env = {
        **os.environ,
        "DATABASE_URL": MIGRATION_DB_URL.render_as_string(hide_password=False),
    }
    return subprocess.run(
        [sys.executable, "-m", "alembic", *args],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
    )


@pytest.fixture
def empty_db():
    url = MIGRATION_DB_URL.render_as_string(hide_password=False)
    recreate_database(url)
    yield url
    # leave the database in place; the next test recreates it


def test_upgrade_head_creates_the_schema_on_an_empty_database(empty_db):
    result = alembic("upgrade", "head")
    assert result.returncode == 0, result.stderr

    tables = set(inspect(create_engine(empty_db)).get_table_names())
    assert {"task", "daily_entry", "alembic_version"} <= tables


def test_models_and_migrations_agree(empty_db):
    assert alembic("upgrade", "head").returncode == 0

    result = alembic("check")

    assert result.returncode == 0, result.stdout + result.stderr


def test_migrations_are_reversible(empty_db):
    assert alembic("upgrade", "head").returncode == 0

    down = alembic("downgrade", "base")
    assert down.returncode == 0, down.stderr

    up = alembic("upgrade", "head")
    assert up.returncode == 0, up.stderr
