"""Fills a new database, and runs `npm run seed` and `npm run clear`."""

import argparse
import sqlite3
import sys

from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError

from app.backup import save_backup
from app.db import get_engine, metadata, writing
from app.repositories import app_state
from app.sample_data import add_sample_data

WARNINGS = {
    "seed": "This erases all data and restores the sample data.",
    "clear": "This erases all data and leaves the app empty.",
}
RESULTS = {"seed": "The sample data is back.", "clear": "Accountable is now empty."}


def prepare_database(engine: Engine) -> None:
    """Create the tables if needed, and fill the database the first time it is used."""
    metadata.create_all(engine)
    with writing(engine).begin() as conn:
        if app_state.is_new(conn):
            add_sample_data(conn)
            app_state.mark_seeded(conn)


def replace_data(engine: Engine, command: str) -> None:
    """Back up, then erase and refill in one transaction. A failure leaves the old data."""
    metadata.create_all(engine)
    with writing(engine).begin() as conn:
        print(f"Backup saved: {save_backup()}")
        app_state.erase_everything(conn)
        if command == "seed":
            add_sample_data(conn)
        app_state.mark_seeded(conn)


def _confirmed(command: str) -> bool:
    try:
        return input(f"{WARNINGS[command]} Continue? (y/N) ").strip().lower() == "y"
    except EOFError:
        return False


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="npm run")
    parser.add_argument("command", choices=WARNINGS)
    parser.add_argument("--yes", action="store_true", help="don't ask first")
    options = parser.parse_args(arguments)

    if not options.yes and not _confirmed(options.command):
        print("Nothing was changed.")
        return 0
    try:
        replace_data(get_engine(), options.command)
    except (OSError, sqlite3.Error, OperationalError) as error:
        print(f"Nothing was erased, because something went wrong: {error}", file=sys.stderr)
        return 1
    print(RESULTS[options.command])
    return 0


if __name__ == "__main__":
    sys.exit(main())
