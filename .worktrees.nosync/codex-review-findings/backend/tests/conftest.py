import os
import sqlite3
import uuid

import pytest
from sqlalchemy import JSON, String, Text, TypeDecorator, event
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")

# Register uuid.UUID adapter so SQLite can bind UUID values as strings.
sqlite3.register_adapter(uuid.UUID, lambda u: str(u))
sqlite3.register_converter("UUID", lambda b: uuid.UUID(b.decode()))


class SQLiteUUID(TypeDecorator):
    """A UUID type that stores as String(36) in SQLite and auto-coerces uuid.UUID to str."""

    impl = String(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return str(value) if isinstance(value, uuid.UUID) else value
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return uuid.UUID(value) if not isinstance(value, uuid.UUID) else value
        return value


from app.database import Base, engine as db_engine  # noqa: E402
import app.models  # noqa: F401, E402

# Replace PostgreSQL-specific column types with SQLite-compatible ones.
for table in Base.metadata.tables.values():
    for column in table.columns:
        column_type_name = type(column.type).__name__
        if column_type_name == "Geography":
            column.type = Text()
        elif column_type_name == "UUID":
            column.type = SQLiteUUID()
        elif column_type_name == "ARRAY":
            column.type = JSON()
        elif column_type_name in ("JSONB", "JSON"):
            column.type = JSON()

Base.metadata.create_all(db_engine)


@pytest.fixture(scope="session")
def engine():
    yield db_engine
    Base.metadata.drop_all(db_engine)


@pytest.fixture
def db(engine):
    connection = engine.connect()
    transaction = connection.begin()
    Session = sessionmaker(bind=connection)
    session = Session()
    yield session
    session.close()
    transaction.rollback()
    connection.close()
