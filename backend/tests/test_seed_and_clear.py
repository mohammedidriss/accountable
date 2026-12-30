from collections import Counter
from datetime import date

import pytest
from app import seed
from app.main import app
from app.rules import is_late
from fastapi.testclient import TestClient


def names(client, resource="organizations"):
    return [record["name"] for record in client.get(f"/api/{resource}").json()]


def test_a_new_database_has_the_promised_mix(sample_client):
    deals = sample_client.get("/api/deals").json()
    contacts = sample_client.get("/api/contacts").json()

    assert len(names(sample_client)) == 12
    assert Counter(c["status"] for c in contacts) == {"lead": 9, "qualified": 8, "customer": 13}
    assert sum(c["organization_id"] is None for c in contacts) == 3
    stages = Counter(deal["stage"] for deal in deals)
    assert (stages.pop("won"), stages.pop("lost")) == (30, 4)
    assert set(stages.values()) == {3} and len(stages) == 4

    today = date(2026, 12, 29)
    closes = [(d["stage"], d["close_date"] and date.fromisoformat(d["close_date"])) for d in deals]
    assert sum(is_late(stage, day, today) for stage, day in closes) == 3
    won_months = Counter(f"{day:%Y-%m}" for stage, day in closes if stage == "won")
    assert len(won_months) == 12 and max(won_months.values()) == 4

    entries = {}
    for kind in ("contacts", "deals"):
        for record in contacts if kind == "contacts" else deals:
            page = sample_client.get(f"/api/{kind}/{record['id']}").json()
            entries |= {entry["id"]: entry for entry in page["timeline"]}
    follow_ups = [e for e in entries.values() if e["follow_up_date"]]
    due = [e["follow_up_date"] for e in follow_ups if not e["follow_up_done"]]
    assert 100 <= len(entries) <= 120
    assert (sum(day < "2026-12-29" for day in due), len(due), len(follow_ups)) == (4, 14, 22)


@pytest.mark.parametrize("today", ["2027-01-01", "2028-02-29", "2027-03-31"])
def test_the_sample_works_on_awkward_dates(monkeypatch, today):
    monkeypatch.setenv("ACCOUNTABLE_TODAY", today)
    with TestClient(app, base_url="http://localhost") as client:
        won = [d["close_date"] for d in client.get("/api/deals").json() if d["stage"] == "won"]

    assert max(won) <= today
    assert len({day[:7] for day in won}) == 12


def test_changes_survive_a_restart():
    with TestClient(app, base_url="http://localhost") as client:
        client.post("/api/organizations", json={"name": "Zebra"})
    with TestClient(app, base_url="http://localhost") as client:
        assert len(names(client)) == 13 and "Zebra" in names(client)


def test_clear_stays_empty_after_a_restart_and_seed_fills_it_again():
    with TestClient(app, base_url="http://localhost"):
        pass
    assert seed.main(["clear", "--yes"]) == 0
    with TestClient(app, base_url="http://localhost") as client:
        assert [names(client, r) for r in ("organizations", "contacts", "deals")] == [[], [], []]

    assert seed.main(["seed", "--yes"]) == 0
    with TestClient(app, base_url="http://localhost") as client:
        assert len(names(client)) == 12


@pytest.mark.parametrize(("command", "left"), [("clear", 0), ("seed", 12)])
def test_both_work_while_the_app_is_running(sample_client, command, left):
    sample_client.post("/api/organizations", json={"name": "Zebra"})

    assert seed.main([command, "--yes"]) == 0

    assert len(names(sample_client)) == left
    assert sample_client.post("/api/organizations", json={"name": "After"}).status_code == 201


@pytest.mark.parametrize("answer", ["", "n", "no", "maybe"])
@pytest.mark.parametrize("command", ["seed", "clear"])
def test_any_answer_but_yes_changes_nothing(sample_client, monkeypatch, capsys, command, answer):
    sample_client.post("/api/organizations", json={"name": "Zebra"})
    asked = []
    monkeypatch.setattr("builtins.input", lambda question: asked.append(question) or answer)

    assert seed.main([command]) == 0

    assert "This erases all data" in asked[0]
    assert "Nothing was changed" in capsys.readouterr().out
    assert "Zebra" in names(sample_client)


def test_answering_yes_goes_ahead(sample_client, monkeypatch):
    monkeypatch.setattr("builtins.input", lambda _question: "y")
    seed.main(["clear"])
    assert names(sample_client) == []
