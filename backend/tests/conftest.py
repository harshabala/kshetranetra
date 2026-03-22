import pytest
from sqlalchemy import create_engine, event, Text
from sqlalchemy.orm import sessionmaker

from app.database import Base
import app.models  # noqa: F401


@pytest.fixture(scope="session")
def engine():
    test_engine = create_engine("sqlite:///:memory:")

    # Replace Geography columns with Text for SQLite
    for table in Base.metadata.tables.values():
        for column in table.columns:
            col_type_name = type(column.type).__name__
            if col_type_name == "Geography":
                column.type = Text()

    Base.metadata.create_all(test_engine)
    yield test_engine
    Base.metadata.drop_all(test_engine)


@pytest.fixture
def db(engine):
    Session = sessionmaker(bind=engine)
    session = Session()
    yield session
    session.rollback()
    session.close()
