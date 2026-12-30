import pytest


@pytest.fixture
def dashboard(client):
    return lambda: client.get("/api/dashboard").json()


def won(add, value, close_date):
    add("deals", name=f"Won {value}", value=value, stage="won", close_date=close_date)


def test_the_open_pipeline(add, dashboard):
    add("deals", name="A", value=1000)  # 10%
    add("deals", name="B", value=501, stage="proposal", probability=50, close_date="2026-12-28")
    add("deals", name="C", value=200, stage="negotiation", close_date="2026-12-29")
    add("deals", name="D", value=9000, stage="lost", close_date="2026-01-01")

    figures = dashboard()

    assert (figures["open_value"], figures["open_deal_count"]) == (1701, 3)
    assert figures["expected_revenue"] == 501  # 100 + 250.5 + 150, rounded once
    assert figures["late_deal_count"] == 1


def test_revenue_counts_in_the_month_of_the_close_date(add, dashboard):
    won(add, 1, "2026-12-01")
    won(add, 20, "2026-12-31")
    won(add, 300, "2026-11-30")
    won(add, 4000, "2026-01-01")
    won(add, 50000, "2025-12-31")  # before the 12 months
    won(add, 600000, "2027-01-01")  # after them

    figures = dashboard()

    months = figures["won_by_month"]
    assert [month["month"] for month in months] == [f"2026-{number:02}" for number in range(1, 13)]
    assert [month["revenue"] for month in months] == [4000] + [0] * 9 + [300, 21]
    assert [month["deal_count"] for month in months] == [1] + [0] * 9 + [1, 2]
    assert figures["won_this_month"] == {"month": "2026-12", "revenue": 21, "deal_count": 2}


def test_the_months_cross_a_new_year(client, monkeypatch, dashboard):
    monkeypatch.setenv("ACCOUNTABLE_TODAY", "2027-02-28")
    months = [month["month"] for month in dashboard()["won_by_month"]]
    assert (months[0], months[9:]) == ("2026-03", ["2026-12", "2027-01", "2027-02"])


def test_the_funnel_adds_up_each_stage_and_later_and_leaves_out_lost(add, dashboard):
    for stage, value in [("new", 1), ("proposal", 100), ("negotiation", 1000), ("won", 10000)]:
        add("deals", name=stage, value=value, stage=stage)
    add("deals", name="lost", value=100000, stage="lost")

    funnel = dashboard()["funnel"]

    assert [(row["stage"], row["value_reached"]) for row in funnel] == [
        ("new", 11101),
        ("qualified", 11100),
        ("proposal", 11100),
        ("negotiation", 11000),
        ("won", 10000),
    ]
    assert (funnel[2]["deal_count"], funnel[2]["value"], funnel[2]["expected_revenue"]) == (
        1,
        100,
        50,
    )


def test_follow_ups_still_to_do_oldest_first(client, add, note, dashboard):
    ann = add("contacts", name="Ann")["id"]
    fleet = add("deals", name="Fleet", value=1)["id"]
    note("Later", contact_id=ann, follow_up_date="2027-01-20")
    note("Yesterday", deal_id=fleet, follow_up_date="2026-12-28")
    note("Today", contact_id=ann, follow_up_date="2026-12-29")
    note("No follow-up", contact_id=ann)
    done = note("Done", contact_id=ann, follow_up_date="2026-12-01")
    client.patch(f"/api/activities/{done['id']}", json={"follow_up_done": True})

    figures = dashboard()

    shown = [(f["description"], f["contact_name"], f["deal_name"]) for f in figures["follow_ups"]]
    assert shown == [("Yesterday", None, "Fleet"), ("Today", "Ann", None), ("Later", "Ann", None)]
    assert figures["overdue_follow_up_count"] == 1


def test_recent_activity_is_the_ten_newest_with_stage_moves(client, add, note, dashboard):
    fleet = add("deals", name="Fleet", value=1)["id"]
    for day in range(1, 13):
        note(f"Day {day}", deal_id=fleet, occurred_at=f"2026-12-{day:02}T09:00:00Z")
    client.patch(f"/api/deals/{fleet}", json={"stage": "won"})

    recent = [entry["description"] for entry in dashboard()["recent_activity"]]

    assert recent == ["Moved from New to Won"] + [f"Day {day}" for day in range(12, 3, -1)]


def test_an_empty_database(dashboard):
    figures = dashboard()

    assert figures["won_this_month"] == {"month": "2026-12", "revenue": 0, "deal_count": 0}
    assert (figures["open_value"], figures["expected_revenue"], figures["late_deal_count"]) == (
        0,
        0,
        0,
    )
    assert len(figures["won_by_month"]) == 12
    assert [row["value_reached"] for row in figures["funnel"]] == [0] * 5
    assert figures["follow_ups"] == figures["recent_activity"] == []
