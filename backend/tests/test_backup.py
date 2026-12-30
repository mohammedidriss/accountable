import re
import shutil

from app import config, seed
from app.backup import save_backup
from app.db import get_engine
from app.main import app
from fastapi.testclient import TestClient


def names():
    with TestClient(app, base_url="http://localhost") as client:
        return [record["name"] for record in client.get("/api/organizations").json()]


def restore(backup):
    """The steps in docs/STATUS.md, with the app stopped."""
    get_engine().dispose()
    database = config.database_path()
    for path in (database, *(database.with_name(database.name + end) for end in ("-wal", "-shm"))):
        path.unlink(missing_ok=True)
    shutil.copy(backup, database)


def test_a_backup_taken_while_running_is_complete_and_can_be_put_back():
    with TestClient(app, base_url="http://localhost") as client:
        client.post("/api/organizations", json={"name": "Zebra"})
        backup = save_backup()
        client.post("/api/organizations", json={"name": "Too late"})
    assert re.fullmatch(r"accountable-2026-12-29-\d{6}\.db", backup.name)

    restore(backup)

    assert "Zebra" in names() and "Too late" not in names()


def test_seed_and_clear_back_up_first_and_say_where(sample_client, capsys):
    sample_client.post("/api/organizations", json={"name": "Zebra"})

    seed.main(["seed", "--yes"])
    seed.main(["clear", "--yes"])

    backups = sorted(config.backup_folder().iterdir(), key=lambda path: path.stat().st_mtime_ns)
    printed = capsys.readouterr().out
    assert len(backups) == 2 and all(str(path) in printed for path in backups)
    assert names() == []
    restore(backups[0])
    assert "Zebra" in names()


def test_nothing_is_erased_if_the_backup_fails(sample_client, capsys):
    config.backup_folder().write_text("a file where the folder should be")

    assert seed.main(["clear", "--yes"]) == 1

    assert "Nothing was erased" in capsys.readouterr().err
    assert len(names()) == 12
