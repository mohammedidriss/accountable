import pytest


def test_create_read_edit_and_delete(client, add):
    acme = add("organizations", name="Acme")
    ann = add("contacts", name="Ann", email="ann@acme.example", organization_id=acme["id"])
    assert (ann["status"], ann["organization_name"]) == ("lead", "Acme")

    url = f"/api/contacts/{ann['id']}"
    edited = client.patch(url, json={"status": "customer", "organization_id": None}).json()
    assert (edited["status"], edited["organization_name"], edited["email"]) == (
        "customer",
        None,
        "ann@acme.example",
    )

    assert client.delete(url).status_code == 204
    assert client.get("/api/contacts").json() == []


@pytest.mark.parametrize(
    "email", ["ann", "ann@", "ann@acme", "a b@acme.com", "ann@acme.com, x@y.com"]
)
def test_a_wrong_email_is_refused(client, email):
    response = client.post("/api/contacts", json={"name": "Ann", "email": email})

    assert response.status_code == 422
    assert "full email address" in response.json()["fields"]["email"]


def test_name_status_and_organization_are_checked(client):
    body = {"name": " ", "status": "friend"}
    fields = client.post("/api/contacts", json=body).json()["fields"]
    assert fields["name"] == "Fill this in."
    assert fields["status"] == "Choose lead, qualified or customer."

    body = {"name": "Ann", "organization_id": "gone"}
    fields = client.post("/api/contacts", json=body).json()["fields"]
    assert "no longer exists" in fields["organization_id"]


def test_deleting_removes_their_own_activities_and_keeps_their_deals(client, add, note):
    ann = add("contacts", name="Ann")
    deal = add("deals", name="Fleet", value=1, contact_id=ann["id"])
    note(contact_id=ann["id"], follow_up_date="2027-01-05")
    note(contact_id=ann["id"])
    note("On the deal", deal_id=deal["id"])

    impact = client.get(f"/api/contacts/{ann['id']}/delete-impact").json()
    assert impact == {"contacts": 0, "deals": 1, "activities": 2, "open_follow_ups": 1}

    client.delete(f"/api/contacts/{ann['id']}")

    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert (kept["contact_id"], kept["contact_name"]) == (None, None)
    assert [entry["description"] for entry in kept["timeline"]] == ["On the deal"]
