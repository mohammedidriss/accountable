from sqlalchemy import Connection, bindparam, func, select, update

from app.db import contacts, deals, organizations
from app.repositories.common import first, rows

_query = (
    select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
    )
    .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
    .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
)


def get_all(
    conn: Connection, organization_id: str | None = None, contact_id: str | None = None
) -> list[dict]:
    query = _query.order_by(func.lower(deals.c.name), deals.c.id)
    if organization_id:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id:
        query = query.where(deals.c.contact_id == contact_id)
    return rows(conn, query)


def get(conn: Connection, deal_id: str) -> dict | None:
    return first(conn, _query.where(deals.c.id == deal_id))


def ids_in_stage(conn: Connection, stage: str) -> list[str]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position)
    return list(conn.scalars(query))


def set_positions(conn: Connection, ordered_ids: list[str]) -> None:
    """Number the cards from 0. Sent as one batch, since an import can place hundreds."""
    if ordered_ids:
        conn.execute(
            update(deals)
            .where(deals.c.id == bindparam("deal"), deals.c.position != bindparam("place"))
            .values(position=bindparam("place")),
            [{"deal": deal_id, "place": place} for place, deal_id in enumerate(ordered_ids)],
        )
