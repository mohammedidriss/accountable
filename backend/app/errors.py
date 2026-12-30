"""Errors in the one format the frontend reads: a message, and a message for each field."""

from collections.abc import Iterable

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

CHECK_FIELDS = "Check the marked fields."


class AppError(Exception):
    def __init__(
        self,
        status: int,
        message: str,
        fields: dict[str, str] | None = None,
        details: dict | None = None,
    ):
        super().__init__(message)
        self.status = status
        self.message = message
        self.fields = fields or {}
        self.details = details or {}  # anything else the reply should carry


class NotFound(AppError):
    def __init__(self, what: str):
        super().__init__(404, f"This {what} was not found. It may have been deleted.")


class InvalidField(AppError):
    def __init__(self, field: str, message: str):
        super().__init__(422, CHECK_FIELDS, {field: message})


def _plain_message(error: dict) -> str:
    kind, context = error["type"], error.get("ctx", {})
    if kind == "value_error":
        return str(context["error"])
    if kind == "greater_than_equal":
        return f"Enter {context['ge']} or more."
    if kind == "less_than_equal":
        return f"Enter {context['le']:,} or less."
    if kind == "string_too_long":
        return f"Use {context['max_length']:,} characters or fewer."
    if kind.startswith("int_"):
        return "Enter a whole number."
    if kind.startswith(("date_", "datetime_", "timezone_")):
        return "Enter a valid date."
    if kind == "literal_error":
        return f"Choose {context['expected'].replace(chr(39), '')}."
    if kind in ("missing", "string_type"):
        return "Fill this in."
    return error["msg"]


def field_messages(errors: Iterable[dict]) -> dict[str, str]:
    return {str(error["loc"][-1]): _plain_message(error) for error in errors}


def _respond(
    status: int, message: str, fields: dict[str, str] | None = None, details: dict | None = None
) -> JSONResponse:
    return JSONResponse({"message": message, "fields": fields or {}, **(details or {})}, status)


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def app_error(_request: Request, error: AppError):
        return _respond(error.status, error.message, error.fields, error.details)

    @app.exception_handler(RequestValidationError)
    def invalid_request(_request: Request, error: RequestValidationError):
        return _respond(422, CHECK_FIELDS, field_messages(error.errors()))

    @app.exception_handler(OperationalError)
    def database_error(_request: Request, error: OperationalError):
        if "locked" not in str(error):
            raise error
        return _respond(503, "Accountable is busy saving something else. Try again in a moment.")
