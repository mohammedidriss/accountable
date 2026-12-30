from sqlalchemy import Connection

from app import config
from app.db import activities as table
from app.errors import AppError, InvalidField
from app.repositories import activities, common, contacts, deals
from app.services.common import check_link, found


def create(conn: Connection, values: dict) -> dict:
    if bool(values.get("contact_id")) == bool(values.get("deal_id")):
        raise AppError(422, "Log an activity on either a contact or a deal.")
    check_link(conn, values, "contact_id", contacts, "contact")
    check_link(conn, values, "deal_id", deals, "deal")
    values["occurred_at"] = values.get("occurred_at") or config.now()
    return activities.get(conn, common.add(conn, table, values))


def update(conn: Connection, activity_id: str, values: dict) -> dict:
    entry = _logged(conn, activity_id)
    follow_up_date = values.get("follow_up_date", entry["follow_up_date"])
    if follow_up_date is None:
        if values.get("follow_up_done"):
            raise InvalidField("follow_up_date", "Set a follow-up date first.")
        values["follow_up_done"] = False
    common.change(conn, table, activity_id, values)
    return activities.get(conn, activity_id)


def delete(conn: Connection, activity_id: str) -> None:
    _logged(conn, activity_id)
    common.remove(conn, table, activity_id)


def _logged(conn: Connection, activity_id: str) -> dict:
    entry = found(activities.get(conn, activity_id), "activity")
    if entry["kind"] == "stage_change":
        raise AppError(409, "Stage changes are recorded automatically and can't be changed.")
    return entry
