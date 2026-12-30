from datetime import UTC, datetime, timedelta

from app import config


def test_now_is_the_real_time_unless_the_date_is_fixed(monkeypatch):
    fixed = config.now().astimezone()
    assert fixed.date().isoformat() == "2026-12-29"

    monkeypatch.delenv("ACCOUNTABLE_TODAY")
    assert abs(config.now() - datetime.now(UTC)) < timedelta(seconds=5)
