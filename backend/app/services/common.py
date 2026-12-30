from sqlalchemy import Connection

from app.errors import InvalidField, NotFound


def found(record: dict | None, what: str) -> dict:
    if record is None:
        raise NotFound(what)
    return record


def check_link(conn: Connection, values: dict, field: str, repository, what: str) -> None:
    """A record being linked to may have been deleted since the form was opened."""
    if values.get(field) and repository.get(conn, values[field]) is None:
        raise InvalidField(field, f"That {what} no longer exists. Choose another.")
