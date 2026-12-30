"""One transaction for each request, saved before the reply is sent."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection

from app.db import get_engine, writing


def _read() -> Iterator[Connection]:
    with get_engine().begin() as conn:
        yield conn


def _write() -> Iterator[Connection]:
    with writing(get_engine()).begin() as conn:
        yield conn


# "function" scope commits before the reply. Otherwise the frontend could read the old data.
Reading = Annotated[Connection, Depends(_read, scope="function")]
Writing = Annotated[Connection, Depends(_write, scope="function")]
