from sqlalchemy import Connection

from app.db import contacts as table
from app.repositories import activities, common, contacts, deals, organizations
from app.services.common import check_link, found


def get(conn: Connection, contact_id: str) -> dict:
    return found(contacts.get(conn, contact_id), "contact")


def get_detail(conn: Connection, contact_id: str) -> dict:
    return {
        **get(conn, contact_id),
        "deals": deals.get_all(conn, contact_id=contact_id),
        "timeline": activities.for_contact(conn, contact_id),
    }


def create(conn: Connection, values: dict) -> dict:
    check_link(conn, values, "organization_id", organizations, "organization")
    return get(conn, common.add(conn, table, values))


def update(conn: Connection, contact_id: str, values: dict) -> dict:
    get(conn, contact_id)
    check_link(conn, values, "organization_id", organizations, "organization")
    common.change(conn, table, contact_id, values)
    return get(conn, contact_id)


def delete_impact(conn: Connection, contact_id: str) -> dict:
    get(conn, contact_id)
    return {
        "deals": len(deals.get_all(conn, contact_id=contact_id)),
        **activities.count(conn, contact_id=contact_id),
    }


def delete(conn: Connection, contact_id: str) -> None:
    """The database deletes the contact's own activities and unlinks their deals."""
    get(conn, contact_id)
    common.remove(conn, table, contact_id)
