import pytest


@pytest.mark.parametrize("site", ["cross-site", "same-site"])
def test_other_websites_can_not_read_or_change_anything(client, site):
    """A browser says where a request comes from, and pages can't change what it says."""
    headers = {"Sec-Fetch-Site": site}
    file = {"file": ("a.csv", b"name,website,industry,notes\nJunk,,,\n")}

    assert client.get("/api/contacts", headers=headers).status_code == 403
    sent = client.post("/api/import/organizations/preview", files=file, headers=headers)
    assert sent.status_code == 403


@pytest.mark.parametrize(
    ("host", "status"), [("localhost:8100", 200), ("127.0.0.1:8100", 200), ("evil.example", 403)]
)
def test_only_this_computers_own_addresses_are_answered(client, host, status):
    assert client.get("/api/contacts", headers={"Host": host}).status_code == status


@pytest.mark.parametrize("site", ["same-origin", "none"])
def test_accountables_own_pages_are_answered(client, site):
    assert client.get("/api/contacts", headers={"Sec-Fetch-Site": site}).status_code == 200
