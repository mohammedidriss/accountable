import pytest


@pytest.fixture
def records(add, note):
    """Ann works at Acme and runs its Fleet deal. Bob, elsewhere, runs Acme's Van deal."""
    acme = add("organizations", name="Acme")["id"]
    ann = add("contacts", name="Ann", organization_id=acme)["id"]
    bob = add("contacts", name="Bob")["id"]
    fleet = add("deals", name="Fleet", value=1, organization_id=acme, contact_id=ann)["id"]
    van = add("deals", name="Van", value=1, organization_id=acme, contact_id=bob)["id"]
    note("Ann, second", contact_id=ann, occurred_at="2026-12-02T09:00:00Z")
    note("Fleet, first", deal_id=fleet, occurred_at="2026-12-01T09:00:00Z")
    note("Bob, third", contact_id=bob, occurred_at="2026-12-03T09:00:00Z")
    note("Van, fourth", deal_id=van, occurred_at="2026-12-04T09:00:00Z")
    return {"acme": acme, "ann": ann, "fleet": fleet}


def texts(client, path):
    return [entry["description"] for entry in client.get(path).json()["timeline"]]


def test_a_deal_has_its_own_entries(client, records):
    assert texts(client, f"/api/deals/{records['fleet']}") == ["Fleet, first"]


def test_a_contact_has_theirs_and_their_deals_newest_first(client, records):
    timeline = client.get(f"/api/contacts/{records['ann']}").json()["timeline"]

    assert [(e["description"], e["deal_name"]) for e in timeline] == [
        ("Ann, second", None),
        ("Fleet, first", "Fleet"),
    ]


def test_an_organization_has_its_current_contacts_and_deals_once_each(client, records):
    path = f"/api/organizations/{records['acme']}"
    assert texts(client, path) == ["Van, fourth", "Ann, second", "Fleet, first"]

    client.patch(f"/api/contacts/{records['ann']}", json={"organization_id": None})
    assert texts(client, path) == ["Van, fourth", "Fleet, first"]
