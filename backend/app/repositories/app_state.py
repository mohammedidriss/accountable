from sqlalchemy import Connection, delete, insert, select

from app.db import app_state, metadata


def is_new(conn: Connection) -> bool:
    return conn.execute(select(app_state)).first() is None


def mark_seeded(conn: Connection) -> None:
    conn.execute(insert(app_state).values(id=1, seeded=True))


def erase_everything(conn: Connection) -> None:
    for table in reversed(metadata.sorted_tables):
        conn.execute(delete(table))
