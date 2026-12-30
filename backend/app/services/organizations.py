from sqlalchemy import Connection

from app.db import organizations as table
from app.repositories import activities, common, contacts, deals, organizations
from app.services.common import found


def get(conn: Connection, organization_id: str) -> dict:
    return found(organizations.get(conn, organization_id), "organization")


def get_detail(conn: Connection, organization_id: str) -> dict:
    return {
        **get(conn, organization_id),
        "contacts": contacts.get_all(conn, organization_id=organization_id),
        "deals": deals.get_all(conn, organization_id=organization_id),
        "timeline": activities.for_organization(conn, organization_id),
    }


def create(conn: Connection, values: dict) -> dict:
    return get(conn, common.add(conn, table, values))


def update(conn: Connection, organization_id: str, values: dict) -> dict:
    get(conn, organization_id)
    common.change(conn, table, organization_id, values)
    return get(conn, organization_id)


def delete_impact(conn: Connection, organization_id: str) -> dict:
    get(conn, organization_id)
    return {
        "contacts": len(contacts.get_all(conn, organization_id=organization_id)),
        "deals": len(deals.get_all(conn, organization_id=organization_id)),
    }


def delete(conn: Connection, organization_id: str) -> None:
    """The database unlinks the contacts and deals (`ON DELETE SET NULL`)."""
    get(conn, organization_id)
    common.remove(conn, table, organization_id)
