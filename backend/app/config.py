"""Where the data lives, and the only source of the current date and time."""

import os
from datetime import UTC, date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def database_path() -> Path:
    return ROOT / os.environ.get("ACCOUNTABLE_DB", "data/accountable.db")


def backup_folder() -> Path:
    return database_path().parent / "backups"


def today() -> date:
    fixed = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(fixed) if fixed else date.today()


def now() -> datetime:
    """The time in UTC. With a fixed date, it is that date at the real time of day."""
    if not os.environ.get("ACCOUNTABLE_TODAY"):
        return datetime.now(UTC)
    return datetime.combine(today(), datetime.now().time()).astimezone(UTC)
