"""Dated copies of the database."""

import sqlite3
from contextlib import closing
from pathlib import Path

from app import config


def save_backup() -> Path:
    """Copy the database as last saved. It is complete even while the app is running."""
    folder = config.backup_folder()
    folder.mkdir(parents=True, exist_ok=True)
    target = _free_name(folder, f"accountable-{config.now().astimezone():%Y-%m-%d-%H%M%S}")
    unfinished = target.with_suffix(".part")
    try:
        # SQLite's own backup function, because a plain file copy can miss recent changes.
        with (
            closing(sqlite3.connect(config.database_path())) as source,
            closing(sqlite3.connect(unfinished)) as copy,
        ):
            source.backup(copy)
        unfinished.rename(target)
    finally:
        unfinished.unlink(missing_ok=True)
    return target


def _free_name(folder: Path, name: str) -> Path:
    path, number = folder / f"{name}.db", 2
    while path.exists():
        path, number = folder / f"{name}-{number}.db", number + 1
    return path
