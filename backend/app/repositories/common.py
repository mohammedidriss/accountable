"""What every table with an id and timestamps has in common."""

from uuid import uuid4

from sqlalchemy import Connection, Select, Table, delete, insert, update

from app import config


def rows(conn: Connection, query: Select) -> list[dict]:
    return [dict(row) for row in conn.execute(query).mappings()]


def first(conn: Connection, query: Select) -> dict | None:
    row = conn.execute(query).mappings().first()
    return dict(row) if row else None


def add(conn: Connection, table: Table, values: dict) -> str:
    record_id, now = str(uuid4()), config.now()
    conn.execute(insert(table).values(id=record_id, created_at=now, updated_at=now, **values))
    return record_id


def change(conn: Connection, table: Table, record_id: str, values: dict) -> None:
    if values:
        conn.execute(
            update(table).where(table.c.id == record_id).values(updated_at=config.now(), **values)
        )


def remove(conn: Connection, table: Table, record_id: str) -> None:
    conn.execute(delete(table).where(table.c.id == record_id))
