import json
from datetime import date
from pathlib import Path

import pytest
from app.rules import expected_revenue, is_late

CASES = json.loads((Path(__file__).parent / "deal_rule_cases.json").read_text())


@pytest.mark.parametrize("case", CASES["late"], ids=lambda case: case["name"])
def test_late(case):
    close_date = case["close_date"] and date.fromisoformat(case["close_date"])
    assert is_late(case["stage"], close_date, date.fromisoformat(CASES["today"])) == case["late"]


@pytest.mark.parametrize("case", CASES["expected_revenue"], ids=lambda case: case["name"])
def test_expected_revenue(case):
    deals = [{"value": value, "probability": probability} for value, probability in case["deals"]]
    assert expected_revenue(deals) == case["expected"]
