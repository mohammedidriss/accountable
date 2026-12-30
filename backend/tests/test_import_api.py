import pytest
from app import config
from app.services import organizations

FILE = b"name,website,industry,notes\nAcme,acme.example,,\nZeta,,,\n"


@pytest.fixture
def send(client):
    def post(path: str, data: bytes = FILE, **form):
        return client.post(f"/api/import/{path}", files={"file": ("a.csv", data)}, data=form)

    return post


def backups():
    folder = config.backup_folder()
    return list(folder.glob("*.db")) if folder.exists() else []


@pytest.mark.parametrize("resource", ["organizations", "contacts", "deals"])
def test_the_template_has_the_headings_an_import_accepts(client, send, resource):
    template = client.get(f"/api/import/{resource}/template")

    assert f"{resource}-template.csv" in template.headers["content-disposition"]
    assert "no rows" in send(f"{resource}/preview", template.content).json()["message"]


def test_the_preview_saves_nothing(client, send):
    preview = send("organizations/preview").json()

    assert preview["counts"]["add"] == 2
    assert client.get("/api/organizations").json() == []
    assert backups() == []


def test_saving_makes_a_backup_first(client, send):
    fingerprint = send("organizations/preview").json()["fingerprint"]

    assert send("organizations", fingerprint=fingerprint).status_code == 200
    assert len(client.get("/api/organizations").json()) == 2
    assert len(backups()) == 1

    again = send("organizations/preview").json()
    assert again["counts"] == {"add": 0, "update": 0, "unchanged": 2, "error": 0}
    assert send("organizations", fingerprint=again["fingerprint"]).status_code == 200
    assert len(backups()) == 1  # nothing to change, so no other backup


def test_data_changed_since_the_preview_stops_the_import(client, add, send):
    fingerprint = send("organizations/preview").json()["fingerprint"]
    add("organizations", name="Acme")

    reply = send("organizations", fingerprint=fingerprint)

    assert reply.status_code == 409
    assert "nothing was imported" in reply.json()["message"]
    assert len(client.get("/api/organizations").json()) == 1
    preview = reply.json()["preview"]
    assert preview["counts"] == {"add": 1, "update": 1, "unchanged": 0, "error": 0}
    assert send("organizations", fingerprint=preview["fingerprint"]).status_code == 200


def test_a_change_elsewhere_does_not_stop_it(add, send):
    fingerprint = send("organizations/preview").json()["fingerprint"]
    add("organizations", name="Other")
    assert send("organizations", fingerprint=fingerprint).status_code == 200


def test_if_the_backup_fails_nothing_is_imported(client, send, monkeypatch):
    def fail():
        raise OSError("disk full")

    monkeypatch.setattr("app.services.importing.save_backup", fail)
    fingerprint = send("organizations/preview").json()["fingerprint"]

    reply = send("organizations", fingerprint=fingerprint)

    assert reply.status_code == 500
    assert "nothing was imported" in reply.json()["message"]
    assert client.get("/api/organizations").json() == []


def test_an_amount_too_large_is_an_error_on_its_row_only(send):
    head = b"name,organization,contact_email,stage,value,probability,close_date\n"
    rows = b"Big,,,new," + b"9" * 40 + b",,\nFleet,,,new,10,,\n"

    preview = send("deals/preview", head + rows).json()

    assert preview["counts"] == {"add": 1, "update": 0, "unchanged": 0, "error": 1}
    assert preview["rows"][0]["errors"][0]["message"] == "Enter 1,000,000,000,000 or less."


def test_an_import_that_fails_partway_saves_nothing(client, send, monkeypatch):
    create = organizations.create

    def fail_on_the_second(conn, values):
        if values["name"] == "Zeta":
            raise RuntimeError("stopped partway")
        return create(conn, values)

    monkeypatch.setattr(organizations, "create", fail_on_the_second)
    fingerprint = send("organizations/preview").json()["fingerprint"]

    with pytest.raises(RuntimeError, match="partway"):
        send("organizations", fingerprint=fingerprint)
    assert client.get("/api/organizations").json() == []


def test_the_largest_file_imports_quickly(client, send):
    head = b"name,organization,contact_email,stage,value,probability,close_date\n"
    rows = b"".join(b"Deal %d,Org %d,,won,10,,\n" % (n, n % 50) for n in range(1000))
    preview = send("deals/preview", head + rows).json()

    reply = send("deals", head + rows, fingerprint=preview["fingerprint"])

    assert reply.elapsed.total_seconds() < 15
    deals = client.get("/api/deals").json()
    assert sorted(deal["position"] for deal in deals) == list(range(1000))
