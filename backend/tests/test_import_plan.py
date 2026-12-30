"""What each row of a file does, and that saving does just that."""

import csv
import io

import pytest


@pytest.fixture
def load(client):
    """Preview a file, import it, and return the preview."""

    def run(resource: str, text: str, save: bool = True) -> dict:
        file = {"file": ("records.csv", text.encode())}
        response = client.post(f"/api/import/{resource}/preview", files=file)
        assert response.status_code == 200, response.text
        preview = response.json()
        if save:
            data = {"fingerprint": preview["fingerprint"]}
            saved = client.post(f"/api/import/{resource}", files=file, data=data)
            assert saved.status_code == 200, saved.text
            assert saved.json() == preview
        return preview

    return run


@pytest.fixture
def listed(client):
    return lambda resource: {row["name"]: row for row in client.get(f"/api/{resource}").json()}


def results(preview: dict) -> list[str]:
    return [row["result"] for row in preview["rows"]]


def changes(row: dict) -> dict:
    return {change["column"]: (change["old"], change["new"]) for change in row["changes"]}


def errors(row: dict) -> dict:
    return {error["column"]: error["message"] for error in row["errors"]}


def test_organizations_match_by_name(add, load, listed):
    add("organizations", name="Acme", industry="Tools", notes="Keep me")
    add("organizations", name="Same", website="same.example")

    preview = load(
        "organizations",
        "name,website,industry,notes\n"
        " ACME ,acme.example,Hardware,\n"
        "Same,same.example,,\n"
        "Zeta,,Food,Hello\n",
    )

    assert results(preview) == ["update", "unchanged", "add"]
    assert preview["counts"] == {"add": 1, "update": 1, "unchanged": 1, "error": 0}
    assert changes(preview["rows"][0]) == {
        "name": ("Acme", "ACME"),
        "website": (None, "acme.example"),
        "industry": ("Tools", "Hardware"),
    }
    saved = listed("organizations")
    assert saved.keys() == {"ACME", "Same", "Zeta"}
    assert (saved["ACME"]["industry"], saved["ACME"]["notes"]) == ("Hardware", "Keep me")
    assert saved["Zeta"]["notes"] == "Hello"


CONTACTS = "name,email,phone,job_title,organization,status\n"


def test_contacts_match_by_email_or_else_by_name_and_organization(add, load, listed):
    acme = add("organizations", name="Acme")["id"]
    add("contacts", name="Ann", email="ann@x.example", organization_id=acme)
    add("contacts", name="Bob", organization_id=acme)
    add("contacts", name="Cat")

    preview = load(
        "contacts",
        CONTACTS + "Anna,ANN@x.example,1,,,\n"  # by email, with a new name
        "bob,,2,,acme,Customer\n"  # by name and organization
        "Bob,,3,,,\n"  # no organization, so not the Bob at Acme
        "Cat,,4,,,\n"  # matches only a contact with no organization
        "Cat,,5,,Acme,\n"
        "Bob,bob@x.example,6,,Acme,\n",  # an email nobody has is a new contact
    )

    assert results(preview) == ["update", "update", "add", "update", "add", "add"]
    assert changes(preview["rows"][1]) == {
        "name": ("Bob", "bob"),
        "phone": (None, "2"),
        "status": ("lead", "customer"),
    }
    assert changes(preview["rows"][2])["status"] == (None, "lead")
    ann = listed("contacts")["Anna"]
    assert (ann["phone"], ann["organization_name"]) == ("1", "Acme")


def test_a_match_with_more_than_one_record_is_an_error(add, load):
    for _ in range(2):
        add("contacts", name="Ann", email="ann@x.example")
        add("organizations", name="Twin")

    preview = load(
        "contacts", CONTACTS + "Ann,ann@x.example,,,,\nAnn,,,,,\nZed,,,,Twin,\nOk,,,,,\n"
    )

    assert results(preview) == ["error", "error", "error", "add"]
    assert "More than one contact" in errors(preview["rows"][0])["email"]
    assert "More than one contact" in errors(preview["rows"][1])["name"]
    assert "More than one organization" in errors(preview["rows"][2])["organization"]


def test_a_second_row_for_the_same_record_is_an_error(add, load):
    add("contacts", name="Ann", email="ann@x.example")

    preview = load(
        "contacts",
        CONTACTS + "Ann,ann@x.example,1,,,\n"
        "Ann,,2,,,\n"  # found by name, and the same Ann
        "New,new@x.example,,,Zeta,\n"
        "New,,,,zeta,\n"
        "New,NEW@x.example,,,,\n",
    )

    assert results(preview) == ["update", "error", "add", "error", "error"]
    assert "Row 2 is for the same contact" in errors(preview["rows"][1])["name"]
    assert "Row 4 is for the same contact" in errors(preview["rows"][3])["name"]
    assert "Row 4 is for the same contact" in errors(preview["rows"][4])["email"]


def test_new_organizations_are_created_once_and_only_for_good_rows(add, load, listed):
    preview = load(
        "contacts",
        CONTACTS + "Ann,,,,Zeta,\nBob,,,,ZETA ,\nCat,not an email,,,Unused,\nDan,,,,Yard,\n",
    )

    assert preview["new_organizations"] == ["Zeta", "Yard"]
    assert listed("organizations").keys() == {"Zeta", "Yard"}
    assert listed("organizations")["Zeta"]["contact_count"] == 2
    assert listed("contacts").keys() == {"Ann", "Bob", "Dan"}


def test_contacts_need_a_name_or_an_email(add, load):
    add("contacts", name="Ann", email="ann@x.example")

    preview = load(
        "contacts",
        CONTACTS + ",ann@x.example,1,,,\n,new@x.example,,,,\n,,5,,,\nEve,,,,,boss\n",
    )

    assert results(preview) == ["update", "error", "error", "error"]
    assert "new contact needs it" in errors(preview["rows"][1])["name"]
    assert errors(preview["rows"][2]) == {"name": "Fill in a name or an email."}
    assert errors(preview["rows"][3]).keys() == {"status"}


DEALS = "name,organization,contact_email,stage,value,probability,close_date\n"


def test_new_deals(add, load, listed):
    ann = add("contacts", name="Ann", email="ann@x.example")["id"]

    preview = load(
        "deals",
        DEALS + 'Fleet,Acme,Ann@x.example,Proposal,"$12,400.50",,3/12/2027\n'
        "Vans,Acme,,won,100,,\n"
        "Bikes,,,new,5,40%,\n",
    )

    assert results(preview) == ["add"] * 3
    assert changes(preview["rows"][0]) == {
        "name": (None, "Fleet"),
        "organization": (None, "Acme"),
        "contact_email": (None, "ann@x.example"),
        "stage": (None, "proposal"),
        "value": (None, 12401),
        "probability": (None, 50),
        "close_date": (None, "2027-03-12"),
    }
    assert changes(preview["rows"][1])["close_date"] == (None, "2026-12-29")
    saved = listed("deals")
    assert (saved["Fleet"]["value"], saved["Fleet"]["contact_id"]) == (12401, ann)
    assert (saved["Vans"]["probability"], saved["Vans"]["close_date"]) == (100, "2026-12-29")
    assert saved["Bikes"]["probability"] == 40


def test_a_stage_change_follows_the_same_rules_as_the_form(client, add, load, listed):
    for name in ("Auto", "Fixed", "Same"):
        add("deals", name=name, value=100, probability=33, close_date="2027-05-05")

    preview = load(
        "deals",
        DEALS + "Auto,,,won,,,\nFixed,,,won,,33,2027-05-05\nSame,,,new,100,,\n",
    )

    assert changes(preview["rows"][0]) == {
        "stage": ("new", "won"),
        "probability": (33, 100),
        "close_date": ("2027-05-05", "2026-12-29"),
    }
    assert changes(preview["rows"][1]) == {"stage": ("new", "won")}
    assert results(preview)[2] == "unchanged"
    saved = listed("deals")
    assert (saved["Auto"]["probability"], saved["Auto"]["close_date"]) == (100, "2026-12-29")
    assert (saved["Fixed"]["probability"], saved["Fixed"]["close_date"]) == (33, "2027-05-05")
    timeline = client.get(f"/api/deals/{saved['Auto']['id']}").json()["timeline"]
    assert [entry["description"] for entry in timeline] == ["Moved from New to Won"]


def test_deals_match_by_name_and_organization(add, load, listed):
    acme = add("organizations", name="Acme")["id"]
    add("deals", name="Fleet", value=1, organization_id=acme)

    preview = load("deals", DEALS + "fleet,ACME,,,2,,\nFleet,,,new,3,,\nFleet,Zeta,,new,4,,\n")

    assert results(preview) == ["update", "add", "add"]
    assert changes(preview["rows"][0]) == {"name": ("Fleet", "fleet"), "value": (1, 2)}


def test_skipped_rows_say_what_to_fix_and_can_be_imported_once_fixed(load, listed):
    preview = load(
        "deals",
        DEALS + "Good,,,new,1,,\n"
        "Bad date,,,new,1,,25/12/2026\n"
        "Bad all,,who@x.example,someday,-1,200,\n"
        "Missing,,,,,,\n"
        "Extra,,,new,1,200,,0\n",
    )

    assert results(preview) == ["add", "error", "error", "error", "error"]
    assert [row["number"] for row in preview["rows"]] == [2, 3, 4, 5, 6]
    assert "month comes first" in errors(preview["rows"][1])["close_date"]
    assert errors(preview["rows"][2]).keys() == {"contact_email", "stage", "value", "probability"}
    assert errors(preview["rows"][3]).keys() == {"stage", "value"}
    assert "more cells" in errors(preview["rows"][4])[None]
    assert listed("deals").keys() == {"Good"}

    skipped = list(csv.DictReader(io.StringIO(preview["skipped_csv"])))
    assert [row["name"] for row in skipped] == ["Bad date", "Bad all", "Missing", "Extra"]
    assert skipped[0]["error"].startswith("close_date: This date doesn't exist.")

    fixed = load("deals", preview["skipped_csv"].replace("25/12/2026", "12/25/2026"))
    assert results(fixed)[0] == "add"
    assert listed("deals")["Bad date"]["close_date"] == "2026-12-25"
