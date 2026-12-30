import pytest

TODAY = "2026-12-29"


def test_create_read_edit_and_delete(client, add, note):
    deal = add("deals", name="Fleet", value=5200)
    assert (deal["stage"], deal["probability"], deal["close_date"]) == ("new", 10, None)

    url = f"/api/deals/{deal['id']}"
    edited = client.patch(url, json={"value": 6000, "close_date": "2027-02-01"}).json()
    assert (edited["value"], edited["close_date"], edited["name"]) == (6000, "2027-02-01", "Fleet")

    note(deal_id=deal["id"], follow_up_date="2027-01-05")
    impact = client.get(f"{url}/delete-impact").json()
    assert (impact["activities"], impact["open_follow_ups"]) == (1, 1)
    assert client.delete(url).status_code == 204
    assert client.get("/api/deals").json() == []


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("name", "", "Fill this in."),
        ("value", None, "Enter a whole number."),
        ("value", -1, "Enter 0 or more."),
        ("value", 10.5, "Enter a whole number."),
        ("probability", 101, "Enter 100 or less."),
        ("probability", -1, "Enter 0 or more."),
        ("stage", "maybe", "Choose new, qualified, proposal, negotiation, won or lost."),
        ("close_date", "soon", "Enter a valid date."),
        ("contact_id", "gone", "That contact no longer exists. Choose another."),
    ],
)
def test_wrong_values_are_refused_beside_their_field(client, field, value, message):
    response = client.post("/api/deals", json={"name": "Fleet", "value": 1, field: value})

    assert response.status_code == 422
    assert response.json()["fields"] == {field: message}


def test_a_value_is_needed(client):
    response = client.post("/api/deals", json={"name": "Fleet"})
    assert response.json()["fields"] == {"value": "Fill this in."}


@pytest.mark.parametrize(
    ("stage", "probability"),
    [
        ("new", 10),
        ("qualified", 25),
        ("proposal", 50),
        ("negotiation", 75),
        ("won", 100),
        ("lost", 0),
    ],
)
def test_each_stage_sets_its_probability(client, add, stage, probability):
    assert add("deals", name="Made there", value=1, stage=stage)["probability"] == probability

    deal = add("deals", name="Moved", value=1, stage="won" if stage == "lost" else "lost")
    moved = client.patch(f"/api/deals/{deal['id']}", json={"stage": stage}).json()
    assert moved["probability"] == probability


def test_a_probability_set_by_hand_stays_until_the_stage_changes(client, add):
    deal = add("deals", name="Fleet", value=1, stage="proposal", probability=65)
    url = f"/api/deals/{deal['id']}"
    assert deal["probability"] == 65

    assert client.patch(url, json={"value": 2}).json()["probability"] == 65
    assert client.patch(url, json={"stage": "proposal"}).json()["probability"] == 65
    assert client.patch(url, json={"stage": "negotiation"}).json()["probability"] == 75
    both = client.patch(url, json={"stage": "proposal", "probability": 40}).json()
    assert both["probability"] == 40


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_the_date_to_today_and_reopening_keeps_it(client, add, stage):
    deal = add("deals", name="Fleet", value=1, close_date="2027-03-01")
    url = f"/api/deals/{deal['id']}"

    assert client.patch(url, json={"stage": stage}).json()["close_date"] == TODAY
    assert client.patch(url, json={"close_date": "2026-12-20"}).json()["close_date"] == "2026-12-20"
    assert client.patch(url, json={"stage": "proposal"}).json()["close_date"] == "2026-12-20"


def test_a_won_deal_keeps_a_close_date_so_its_revenue_is_counted(client, add):
    deal = add("deals", name="Fleet", value=1, stage="won")
    url = f"/api/deals/{deal['id']}"

    refused = client.patch(url, json={"close_date": None})
    assert refused.status_code == 422
    assert refused.json()["fields"] == {"close_date": "A won or lost deal needs a close date."}

    reopened = client.patch(url, json={"stage": "new", "close_date": None})
    assert reopened.json()["close_date"] is None


def test_a_close_date_given_with_the_stage_wins(client, add):
    deal = add("deals", name="Fleet", value=1)
    body = {"stage": "won", "close_date": "2026-11-30"}
    assert client.patch(f"/api/deals/{deal['id']}", json=body).json()["close_date"] == "2026-11-30"

    assert add("deals", name="New and won", value=1, stage="won")["close_date"] == TODAY
