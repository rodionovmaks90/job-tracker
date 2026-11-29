from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


def _admin_engine(url: str):
    target = make_url(url)
    return target, create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")


def ensure_database(url: str) -> None:
    target, admin = _admin_engine(url)
    with admin.connect() as conn:
        exists = conn.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": target.database}
        )
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{target.database}"'))
    admin.dispose()


def recreate_database(url: str) -> None:
    target, admin = _admin_engine(url)
    assert target.database.endswith("_test"), "refusing to drop a non-test database"
    with admin.connect() as conn:
        conn.execute(text(f'DROP DATABASE IF EXISTS "{target.database}" WITH (FORCE)'))
        conn.execute(text(f'CREATE DATABASE "{target.database}"'))
    admin.dispose()