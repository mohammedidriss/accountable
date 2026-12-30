def test_create_read_edit_and_delete(client, add):
    made = add("organizations", name="  Acme  ", industry="Retail", website="")
    assert (made["name"], made["industry"], made["website"]) == ("Acme", "Retail", None)

    url = f"/api/organizations/{made['id']}"
    edited = client.patch(url, json={"notes": "Four shops"}).json()
    assert (edited["name"], edited["notes"]) == ("Acme", "Four shops")
    assert client.get(url).json()["notes"] == "Four shops"

    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert client.get("/api/organizations").json() == []


def test_a_name_is_needed(client, add):
    for body in ({}, {"name": ""}, {"name": "   "}):
        response = client.post("/api/organizations", json=body)
        assert response.status_code == 422
        assert response.json()["fields"] == {"name": "Fill this in."}

    made = add("organizations", name="Acme")
    for name in ("  ", None):
        response = client.patch(f"/api/organizations/{made['id']}", json={"name": name})
        assert response.json()["fields"] == {"name": "Fill this in."}


def test_two_can_share_a_name(add):
    assert add("organizations", name="Acme")["id"] != add("organizations", name="Acme")["id"]


def test_the_list_counts_contacts_and_open_deals(client, add):
    acme = add("organizations", name="Acme")
    add("organizations", name="Birch")
    add("contacts", name="Ann", organization_id=acme["id"])
    add("contacts", name="Bob", organization_id=acme["id"])
    add("deals", name="Open", value=300, organization_id=acme["id"])
    add("deals", name="Won", value=900, stage="won", organization_id=acme["id"])

    listed = client.get("/api/organizations").json()

    counts = [
        (o["name"], o["contact_count"], o["open_deal_count"], o["open_value"]) for o in listed
    ]
    assert counts == [("Acme", 2, 1, 300), ("Birch", 0, 0, 0)]


def test_deleting_unlinks_what_the_counts_promised(client, add, note):
    acme = add("organizations", name="Acme")
    ann = add("contacts", name="Ann", organization_id=acme["id"])
    deal = add("deals", name="Fleet", value=1, organization_id=acme["id"])
    note(contact_id=ann["id"])

    impact = client.get(f"/api/organizations/{acme['id']}/delete-impact").json()
    assert (impact["contacts"], impact["deals"]) == (1, 1)

    client.delete(f"/api/organizations/{acme['id']}")

    kept_contact = client.get(f"/api/contacts/{ann['id']}").json()
    assert (kept_contact["organization_id"], len(kept_contact["timeline"])) == (None, 1)
    assert client.get(f"/api/deals/{deal['id']}").json()["organization_name"] is None


def test_the_page_lists_its_own_contacts_and_deals(client, add):
    acme, birch = add("organizations", name="Acme"), add("organizations", name="Birch")
    add("contacts", name="Ann", organization_id=acme["id"])
    add("contacts", name="Bob", organization_id=birch["id"])
    add("deals", name="Fleet", value=1, organization_id=acme["id"])

    page = client.get(f"/api/organizations/{acme['id']}").json()

    assert [c["name"] for c in page["contacts"]] == ["Ann"]
    assert [d["name"] for d in page["deals"]] == ["Fleet"]
