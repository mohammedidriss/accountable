"""The database engine and the table definitions."""

from datetime import UTC
from functools import lru_cache
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    TypeDecorator,
    create_engine,
    event,
    false,
)

from app import config

metadata = MetaData()


class UtcDateTime(TypeDecorator):
    """SQLite has no time zones, so times are stored as UTC and marked as UTC when read."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return value and value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        return value and value.replace(tzinfo=UTC)


def record_columns() -> list[Column]:
    return [
        Column("id", String(36), primary_key=True),
        Column("created_at", UtcDateTime, nullable=False),
        Column("updated_at", UtcDateTime, nullable=False),
    ]


def link(name: str, target: str, on_delete: str) -> Column:
    return Column(name, String(36), ForeignKey(target, ondelete=on_delete), index=True)


organizations = Table(
    "organizations",
    metadata,
    *record_columns(),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
)

contacts = Table(
    "contacts",
    metadata,
    *record_columns(),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    link("organization_id", "organizations.id", "SET NULL"),
    Column("status", String, nullable=False),
    CheckConstraint("status IN ('lead', 'qualified', 'customer')", name="contact_status"),
)

deals = Table(
    "deals",
    metadata,
    *record_columns(),
    Column("name", String, nullable=False),
    link("organization_id", "organizations.id", "SET NULL"),
    link("contact_id", "contacts.id", "SET NULL"),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    CheckConstraint(
        "stage IN ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost')",
        name="deal_stage",
    ),
    CheckConstraint("value >= 0", name="deal_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="deal_probability"),
    Index("ix_deals_stage_position", "stage", "position"),
)

activities = Table(
    "activities",
    metadata,
    *record_columns(),
    Column("kind", String, nullable=False),
    link("contact_id", "contacts.id", "CASCADE"),
    link("deal_id", "deals.id", "CASCADE"),
    Column("description", Text),
    Column("occurred_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("from_stage", String),
    Column("to_stage", String),
    CheckConstraint("kind IN ('note', 'call', 'email', 'stage_change')", name="activity_kind"),
    CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)", name="activity_on_one_record"),
)
Index(
    "ix_activities_open_follow_ups",
    activities.c.follow_up_date,
    sqlite_where=activities.c.follow_up_done == false(),
)

app_state = Table(
    "app_state",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("seeded", Boolean, nullable=False),
)


def get_engine() -> Engine:
    return _engine_for(config.database_path())


@lru_cache
def _engine_for(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")

    @event.listens_for(engine, "connect")
    def set_up_connection(connection, _record):
        # Let the "begin" event below start transactions, not Python's sqlite3 module.
        connection.isolation_level = None
        connection.execute("PRAGMA busy_timeout = 5000")
        connection.execute("PRAGMA journal_mode = WAL")
        connection.execute("PRAGMA foreign_keys = ON")

    @event.listens_for(engine, "begin")
    def begin(connection):
        # A write takes its lock at the start, so what it reads can't change under it.
        writing = connection.get_execution_options().get("writing")
        connection.exec_driver_sql("BEGIN IMMEDIATE" if writing else "BEGIN")

    return engine


def writing(engine: Engine) -> Engine:
    """The same engine, for transactions that change data: `with writing(engine).begin()`."""
    return engine.execution_options(writing=True)
