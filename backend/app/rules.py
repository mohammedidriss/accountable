"""The rules about deals that other modules share. They touch no data.

The frontend has the same late and expected-revenue rules in `src/lib/deals.ts`. Both are
tested with the cases in `backend/tests/deal_rule_cases.json`.
"""

from collections.abc import Iterable
from datetime import date

STAGE_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
OPEN_STAGES = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES = ("won", "lost")


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def expected_revenue(deals: Iterable[dict]) -> int:
    """Value times probability, added up first and rounded once, with halves going up."""
    hundredths = sum(deal["value"] * deal["probability"] for deal in deals)
    return (hundredths + 50) // 100


def stage_change_text(from_stage: str, to_stage: str) -> str:
    return f"Moved from {from_stage.capitalize()} to {to_stage.capitalize()}"


def with_stage_effects(stage_before: str | None, given: dict, today: date) -> dict:
    """Fill in what a new stage sets by itself: the probability, and the date a deal closed.

    Whatever was given by hand wins. `stage_before` is None for a new deal.
    """
    stage = given.get("stage", stage_before)
    if stage == stage_before:
        return given
    values = dict(given)
    if values.get("probability") is None:
        values["probability"] = STAGE_PROBABILITY[stage]
    if stage in CLOSED_STAGES and values.get("close_date") is None:
        values["close_date"] = today
    return values
