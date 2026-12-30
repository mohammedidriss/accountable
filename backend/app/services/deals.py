"""Deals: stages, what follows from changing one, and the order of the cards in a column."""

from sqlalchemy import Connection

from app import config
from app.db import activities as activities_table
from app.db import deals as table
from app.errors import InvalidField
from app.repositories import activities, common, contacts, deals, organizations
from app.rules import CLOSED_STAGES, with_stage_effects
from app.services.common import check_link, found


def get(conn: Connection, deal_id: str) -> dict:
    return found(deals.get(conn, deal_id), "deal")


def get_detail(conn: Connection, deal_id: str) -> dict:
    return {**get(conn, deal_id), "timeline": activities.for_deal(conn, deal_id)}


def create(conn: Connection, values: dict) -> dict:
    _check_links(conn, values)
    values = with_stage_effects(None, {"stage": "new", **values}, config.today())
    deal_id = common.add(conn, table, {**values, "position": 0})
    _place(conn, deal_id, values["stage"], _arrival_index(conn, values["stage"]))
    return get(conn, deal_id)


def update(conn: Connection, deal_id: str, values: dict) -> dict:
    stage_before = get(conn, deal_id)["stage"]
    _check_links(conn, values)
    values = with_stage_effects(stage_before, values, config.today())
    if values.get("probability", 0) is None:
        del values["probability"]  # blank, with no new stage to take one from
    stage = values.get("stage", stage_before)
    if stage in CLOSED_STAGES and "close_date" in values and values["close_date"] is None:
        # Without it, the revenue of a won deal would be missing from the dashboard.
        raise InvalidField("close_date", "A won or lost deal needs a close date.")
    common.change(conn, table, deal_id, values)

    if stage != stage_before:
        _record_stage_change(conn, deal_id, stage_before, stage)
        _place(conn, deal_id, stage, _arrival_index(conn, stage))
        _close_gaps(conn, stage_before)
    return get(conn, deal_id)


def move(conn: Connection, deal_id: str, stage: str, index: int) -> dict:
    """Put a card at `index` in a column, counted without the card itself."""
    stage_before = get(conn, deal_id)["stage"]
    if stage != stage_before:
        common.change(
            conn, table, deal_id, with_stage_effects(stage_before, {"stage": stage}, config.today())
        )
        _record_stage_change(conn, deal_id, stage_before, stage)
        _close_gaps(conn, stage_before)
    _place(conn, deal_id, stage, index)
    return get(conn, deal_id)


def delete_impact(conn: Connection, deal_id: str) -> dict:
    get(conn, deal_id)
    return activities.count(conn, deal_id=deal_id)


def delete(conn: Connection, deal_id: str) -> None:
    """The database deletes the deal's activities with it."""
    stage = get(conn, deal_id)["stage"]
    common.remove(conn, table, deal_id)
    _close_gaps(conn, stage)


def _check_links(conn: Connection, values: dict) -> None:
    check_link(conn, values, "organization_id", organizations, "organization")
    check_link(conn, values, "contact_id", contacts, "contact")


def _arrival_index(conn: Connection, stage: str) -> int:
    """Won and Lost show their first cards only, so new arrivals go to the top."""
    return 0 if stage in CLOSED_STAGES else len(deals.ids_in_stage(conn, stage))


def _place(conn: Connection, deal_id: str, stage: str, index: int) -> None:
    ids = [other for other in deals.ids_in_stage(conn, stage) if other != deal_id]
    ids.insert(index, deal_id)
    deals.set_positions(conn, ids)


def _close_gaps(conn: Connection, stage: str) -> None:
    deals.set_positions(conn, deals.ids_in_stage(conn, stage))


def _record_stage_change(conn: Connection, deal_id: str, before: str, after: str) -> None:
    common.add(
        conn,
        activities_table,
        {
            "kind": "stage_change",
            "deal_id": deal_id,
            "from_stage": before,
            "to_stage": after,
            "occurred_at": config.now(),
        },
    )
