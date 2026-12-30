"""Every figure on the dashboard, worked out from the records each time it is opened."""

from datetime import date

from sqlalchemy import Connection

from app import config
from app.repositories import activities, deals
from app.rules import OPEN_STAGES, expected_revenue, is_late

RECENT_ENTRIES = 10
FUNNEL_STAGES = (*OPEN_STAGES, "won")


def get(conn: Connection) -> dict:
    today = config.today()
    all_deals = deals.get_all(conn)
    open_deals = [deal for deal in all_deals if deal["stage"] in OPEN_STAGES]
    months = _won_by_month(all_deals, today)
    follow_ups = activities.open_follow_ups(conn)

    return {
        "won_this_month": months[-1],
        "open_value": _value(open_deals),
        "open_deal_count": len(open_deals),
        "expected_revenue": expected_revenue(open_deals),
        "late_deal_count": sum(
            is_late(deal["stage"], deal["close_date"], today) for deal in all_deals
        ),
        "overdue_follow_up_count": sum(entry["follow_up_date"] < today for entry in follow_ups),
        "won_by_month": months,
        "funnel": _funnel(all_deals),
        "follow_ups": follow_ups,
        "recent_activity": activities.recent(conn, RECENT_ENTRIES),
    }


def _value(deals_in: list[dict]) -> int:
    return sum(deal["value"] for deal in deals_in)


def _won_by_month(all_deals: list[dict], today: date) -> list[dict]:
    """The last 12 months, this one last. A deal counts in the month of its close date."""
    this_month = today.year * 12 + today.month - 1
    months = [
        f"{number // 12}-{number % 12 + 1:02}" for number in range(this_month - 11, this_month + 1)
    ]
    won = [deal for deal in all_deals if deal["stage"] == "won" and deal["close_date"]]
    by_month = {month: [d for d in won if f"{d['close_date']:%Y-%m}" == month] for month in months}
    return [
        {"month": month, "revenue": _value(closed), "deal_count": len(closed)}
        for month, closed in by_month.items()
    ]


def _funnel(all_deals: list[dict]) -> list[dict]:
    """For each stage, the deals there now, and the value of those there or further on."""
    in_stage = {stage: [d for d in all_deals if d["stage"] == stage] for stage in FUNNEL_STAGES}
    return [
        {
            "stage": stage,
            "deal_count": len(in_stage[stage]),
            "value": _value(in_stage[stage]),
            "expected_revenue": expected_revenue(in_stage[stage]),
            "value_reached": sum(_value(in_stage[later]) for later in FUNNEL_STAGES[place:]),
        }
        for place, stage in enumerate(FUNNEL_STAGES)
    ]
