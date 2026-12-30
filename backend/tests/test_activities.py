import pytest


@pytest.fixture
def deal(add):
    return add("deals", name="Fleet", value=1)


def test_log_edit_and_delete(client, deal, note):
    made = note("Called about vans", deal_id=deal["id"], occurred_at="2026-12-28T10:30:00+02:00")
    assert made["occurred_at"] == "2026-12-28T08:30:00Z"
    assert (made["deal_name"], made["follow_up_done"]) == ("Fleet", False)

    url = f"/api/activities/{made['id']}"
    edited = client.patch(url, json={"kind": "call", "description": "Called"}).json()
    assert (edited["kind"], edited["description"]) == ("call", "Called")

    assert client.delete(url).status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").json()["timeline"] == []


def test_the_time_defaults_to_now(deal, note):
    assert note(deal_id=deal["id"])["occurred_at"][:10] in (
        "2026-12-28",
        "2026-12-29",
        "2026-12-30",
    )


def test_a_follow_up_can_be_done_and_not_done_again(client, deal, note):
    made = note(deal_id=deal["id"], follow_up_date="2027-01-05")
    url = f"/api/activities/{made['id']}"

    assert client.patch(url, json={"follow_up_done": True}).json()["follow_up_done"] is True
    assert client.patch(url, json={"follow_up_done": False}).json()["follow_up_done"] is False


def test_only_a_follow_up_can_be_done(client, deal, note):
    made = note(deal_id=deal["id"], follow_up_date="2027-01-05")
    url = f"/api/activities/{made['id']}"
    client.patch(url, json={"follow_up_done": True})

    cleared = client.patch(url, json={"follow_up_date": None}).json()
    assert (cleared["follow_up_date"], cleared["follow_up_done"]) == (None, False)
    assert client.patch(url, json={"follow_up_done": True}).status_code == 422


def test_it_belongs_to_exactly_one_record(client, add, deal):
    ann = add("contacts", name="Ann")
    body = {"kind": "note", "description": "Hello"}

    assert client.post("/api/activities", json=body).status_code == 422
    both = {**body, "contact_id": ann["id"], "deal_id": deal["id"]}
    assert client.post("/api/activities", json=both).status_code == 422
    gone = client.post("/api/activities", json={**body, "deal_id": "gone"})
    assert "deal_id" in gone.json()["fields"]


def test_a_description_and_a_known_type_are_needed(client, deal):
    body = {"kind": "stage_change", "description": " ", "deal_id": deal["id"]}
    fields = client.post("/api/activities", json=body).json()["fields"]
    assert fields == {"kind": "Choose note, call or email.", "description": "Fill this in."}


def test_one_stage_entry_for_each_change_and_none_for_a_reorder(client, add, deal):
    add("deals", name="Other", value=1)
    url = f"/api/deals/{deal['id']}"
    client.patch(url, json={"stage": "proposal"})
    client.patch(url, json={"stage": "proposal", "value": 5})
    client.post(f"{url}/move", json={"stage": "negotiation", "index": 0})
    client.post(f"{url}/move", json={"stage": "negotiation", "index": 1})

    timeline = client.get(url).json()["timeline"]

    assert [entry["description"] for entry in timeline] == [
        "Moved from Proposal to Negotiation",
        "Moved from New to Proposal",
    ]


def test_stage_entries_cannot_be_edited_or_deleted(client, deal):
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"})
    entry = client.get(f"/api/deals/{deal['id']}").json()["timeline"][0]
    url = f"/api/activities/{entry['id']}"

    assert client.patch(url, json={"description": "Changed"}).status_code == 409
    assert client.delete(url).status_code == 409
