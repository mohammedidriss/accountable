from sqlalchemy import Connection, Select, false, func, or_, select

from app.db import activities, contacts, deals
from app.repositories.common import first, rows
from app.rules import stage_change_text

_query = (
    select(
        activities,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
    )
    .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
    .outerjoin(deals, activities.c.deal_id == deals.c.id)
)


def _newest_first(query: Select) -> Select:
    return query.order_by(
        activities.c.occurred_at.desc(), activities.c.created_at.desc(), activities.c.id
    )


def _described(entry: dict) -> dict:
    if entry["kind"] == "stage_change":
        entry["description"] = stage_change_text(entry["from_stage"], entry["to_stage"])
    return entry


def get(conn: Connection, activity_id: str) -> dict | None:
    entry = first(conn, _query.where(activities.c.id == activity_id))
    return entry and _described(entry)


def for_deal(conn: Connection, deal_id: str) -> list[dict]:
    query = _newest_first(_query.where(activities.c.deal_id == deal_id))
    return [_described(entry) for entry in rows(conn, query)]


def for_contact(conn: Connection, contact_id: str) -> list[dict]:
    """The contact's own entries, and those of the deals where they are the main contact."""
    query = _query.where(
        or_(activities.c.contact_id == contact_id, deals.c.contact_id == contact_id)
    )
    return [_described(entry) for entry in rows(conn, _newest_first(query))]


def for_organization(conn: Connection, organization_id: str) -> list[dict]:
    query = _query.where(
        or_(
            contacts.c.organization_id == organization_id,
            deals.c.organization_id == organization_id,
        )
    )
    return [_described(entry) for entry in rows(conn, _newest_first(query))]


def recent(conn: Connection, limit: int) -> list[dict]:
    return [_described(entry) for entry in rows(conn, _newest_first(_query).limit(limit))]


def open_follow_ups(conn: Connection) -> list[dict]:
    query = _query.where(
        activities.c.follow_up_date.is_not(None), activities.c.follow_up_done == false()
    ).order_by(activities.c.follow_up_date, activities.c.created_at, activities.c.id)
    return rows(conn, query)


def count(conn: Connection, *, contact_id: str | None = None, deal_id: str | None = None) -> dict:
    """How many entries a contact or deal has of its own, and how many still need doing."""
    owner = activities.c.contact_id == contact_id if contact_id else activities.c.deal_id == deal_id
    still_open = activities.c.follow_up_date.is_not(None) & (activities.c.follow_up_done == false())
    return first(
        conn,
        select(
            func.count().label("activities"),
            func.count().filter(still_open).label("open_follow_ups"),
        ).where(owner),
    )
