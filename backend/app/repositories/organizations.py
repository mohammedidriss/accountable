from sqlalchemy import Connection, func, select

from app.db import contacts, deals, organizations
from app.repositories.common import first, rows
from app.rules import OPEN_STAGES


def _query():
    contact_count = (
        select(func.count())
        .where(contacts.c.organization_id == organizations.c.id)
        .scalar_subquery()
    )
    open_deals = (deals.c.organization_id == organizations.c.id) & deals.c.stage.in_(OPEN_STAGES)
    return select(
        organizations,
        contact_count.label("contact_count"),
        select(func.count()).where(open_deals).scalar_subquery().label("open_deal_count"),
        select(func.coalesce(func.sum(deals.c.value), 0))
        .where(open_deals)
        .scalar_subquery()
        .label("open_value"),
    )


def get_all(conn: Connection) -> list[dict]:
    return rows(conn, _query().order_by(func.lower(organizations.c.name), organizations.c.id))


def get(conn: Connection, organization_id: str) -> dict | None:
    return first(conn, _query().where(organizations.c.id == organization_id))
