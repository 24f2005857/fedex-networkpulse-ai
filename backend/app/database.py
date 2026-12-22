
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker


DATABASE_URL = "sqlite:///./networkpulse.db"


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


class Base(DeclarativeBase):
    pass


def migrate_sqlite_schema():
    """
    Safely add new investigation columns to an existing SQLite database.
    Existing investigation history is preserved.
    """

    if engine.dialect.name != "sqlite":
        return

    with engine.begin() as connection:
        inspector = inspect(connection)

        if not inspector.has_table("investigations"):
            return

        columns = {
            column["name"]
            for column in inspector.get_columns("investigations")
        }

        if "telemetry_event_id" not in columns:
            connection.execute(
                text(
                    """
                    ALTER TABLE investigations
                    ADD COLUMN telemetry_event_id INTEGER
                    REFERENCES telemetry_events(id)
                    """
                )
            )

        if "method" not in columns:
            connection.execute(
                text(
                    """
                    ALTER TABLE investigations
                    ADD COLUMN method VARCHAR(20)
                    NOT NULL DEFAULT 'standard'
                    """
                )
            )

        connection.execute(
            text(
                """
                CREATE INDEX IF NOT EXISTS
                ix_investigations_telemetry_event_id
                ON investigations (telemetry_event_id)
                """
            )
        )


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
