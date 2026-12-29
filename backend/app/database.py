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
    Safely migrate existing SQLite tables.

    Existing investigation records and history are preserved.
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

        migrations = {
            "telemetry_event_id": """
                ALTER TABLE investigations
                ADD COLUMN telemetry_event_id INTEGER
                REFERENCES telemetry_events(id)
            """,
            "method": """
                ALTER TABLE investigations
                ADD COLUMN method VARCHAR(20)
                NOT NULL DEFAULT 'standard'
            """,
            "diagnosis_source": """
                ALTER TABLE investigations
                ADD COLUMN diagnosis_source VARCHAR(50)
                NOT NULL DEFAULT 'deterministic'
            """,
            "llm_status": """
                ALTER TABLE investigations
                ADD COLUMN llm_status VARCHAR(40)
                NOT NULL DEFAULT 'not_used'
            """,
            "llm_model": """
                ALTER TABLE investigations
                ADD COLUMN llm_model VARCHAR(100)
            """,
            "llm_explanation": """
                ALTER TABLE investigations
                ADD COLUMN llm_explanation TEXT
            """,
        }

        for column_name, migration_sql in migrations.items():
            if column_name not in columns:
                connection.execute(text(migration_sql))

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