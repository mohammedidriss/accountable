from sqlalchemy import Connection, func, select

from app.db import contacts, organizations
from app.repositories.common import first, rows

_query = select(contacts, organizations.c.name.label("organization_name")).outerjoin(
    organizations, contacts.c.organization_id == organizations.c.id
)


def get_all(conn: Connection, organization_id: str | None = None) -> list[dict]:
    query = _query.order_by(func.lower(contacts.c.name), contacts.c.id)
    if organization_id:
        query = query.where(contacts.c.organization_id == organization_id)
    return rows(conn, query)


def get(conn: Connection, contact_id: str) -> dict | None:
    return first(conn, _query.where(contacts.c.id == contact_id))
