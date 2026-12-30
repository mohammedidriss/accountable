"""Importing records from a CSV file.

`plan` works out what each row would do. The preview shows that plan, and saving works it out
again and only goes ahead if it is still the same, so what is saved is what was shown.
"""

import hashlib
import json
import sqlite3
import unicodedata
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date
from typing import Literal

from pydantic import ValidationError
from sqlalchemy import Connection

from app import config
from app.backup import save_backup
from app.errors import AppError, field_messages
from app.repositories import contacts, deals, organizations
from app.rules import with_stage_effects
from app.schemas import ContactUpdate, DealUpdate, OrganizationUpdate
from app.services import contacts as contacts_service
from app.services import deals as deals_service
from app.services import organizations as organizations_service
from app.services.csv_files import (
    CsvFile,
    CsvRow,
    read_csv,
    read_date,
    read_dollars,
    read_percent,
    write_skipped,
)

Resource = Literal["organizations", "contacts", "deals"]


@dataclass(frozen=True)
class Kind:
    one: str
    columns: tuple[str, ...]
    needed: tuple[str, ...]  # for a new record
    model: type
    repository: object
    service: object


KINDS: dict[Resource, Kind] = {
    "organizations": Kind(
        "organization",
        ("name", "website", "industry", "notes"),
        ("name",),
        OrganizationUpdate,
        organizations,
        organizations_service,
    ),
    "contacts": Kind(
        "contact",
        ("name", "email", "phone", "job_title", "organization", "status"),
        ("name",),
        ContactUpdate,
        contacts,
        contacts_service,
    ),
    "deals": Kind(
        "deal",
        (
            "name",
            "organization",
            "contact_email",
            "stage",
            "value",
            "probability",
            "close_date",
        ),
        ("name", "stage", "value"),
        DealUpdate,
        deals,
        deals_service,
    ),
}

# Columns that name another record, and the field they fill in.
LINKS = {"organization": "organization_id", "contact_email": "contact_id"}
READERS = {
    "status": str.lower,
    "stage": str.lower,
    "value": read_dollars,
    "probability": read_percent,
    "close_date": read_date,
}


@dataclass
class PlannedRow:
    number: int
    name: str
    result: Literal["add", "update", "unchanged", "error"] = "error"
    record_id: str | None = None
    values: dict = field(default_factory=dict)
    new_organization: str | None = None
    changes: list[dict] = field(default_factory=list)
    errors: list[dict] = field(default_factory=list)


@dataclass
class Plan:
    file: CsvFile
    rows: list[PlannedRow]
    # By matching key, so that an organization named by several rows is created once.
    new_organizations: dict[str, str]

    def preview(self) -> dict:
        shown = ("number", "name", "result", "changes", "errors")
        rows = [{name: getattr(row, name) for name in shown} for row in self.rows]
        results = [row.result for row in self.rows]
        errors = {row.number: _error_text(row.errors) for row in self.rows if row.errors}
        return {
            "counts": {
                result: results.count(result) for result in ("add", "update", "unchanged", "error")
            },
            "new_organizations": list(self.new_organizations.values()),
            "rows": rows,
            "skipped_csv": write_skipped(self.file, errors) if errors else None,
            "fingerprint": self._fingerprint(rows),
        }

    def _fingerprint(self, rows: list[dict]) -> str:
        ids = [row.record_id for row in self.rows]
        content = json.dumps([rows, ids, list(self.new_organizations.values())])
        return hashlib.sha256(content.encode()).hexdigest()


def template(resource: Resource) -> str:
    return ",".join(KINDS[resource].columns) + "\r\n"


def plan(conn: Connection, resource: Resource, data: bytes) -> Plan:
    file = read_csv(data, KINDS[resource].columns)
    planner = _Planner(conn, resource)
    return Plan(file, [planner.plan_row(row) for row in file.rows], planner.new_organizations)


def save(conn: Connection, resource: Resource, data: bytes, fingerprint: str) -> dict:
    current = plan(conn, resource, data)
    preview = current.preview()
    if preview["fingerprint"] != fingerprint:
        raise AppError(
            409,
            "The data has changed since this preview, so nothing was imported. "
            "Check the new preview below.",
            details={"preview": preview},
        )
    good_rows = [row for row in current.rows if row.result in ("add", "update")]
    if good_rows:
        _back_up()
    service = KINDS[resource].service
    created = {
        key: organizations_service.create(conn, {"name": name})["id"]
        for key, name in current.new_organizations.items()
    }
    for row in good_rows:
        if row.new_organization:
            row.values["organization_id"] = created[row.new_organization]
        if row.result == "add":
            service.create(conn, row.values)
        else:
            service.update(conn, row.record_id, row.values)
    return preview


def _back_up() -> None:
    try:
        save_backup()
    except (OSError, sqlite3.Error) as error:
        raise AppError(
            500, f"The backup could not be saved, so nothing was imported. {error}"
        ) from error


def _key(text: str | None) -> str:
    return unicodedata.normalize("NFC", text or "").strip().casefold()


def _error_text(errors: list[dict]) -> str:
    return " ".join(
        f"{error['column']}: {error['message']}" if error["column"] else error["message"]
        for error in errors
    )


class _Planner:
    """Plans the rows one by one, remembering which record each earlier row was for."""

    def __init__(self, conn: Connection, resource: Resource):
        self.resource = resource
        self.kind = KINDS[resource]
        self.today = config.today()
        self.records = {record["id"]: record for record in self.kind.repository.get_all(conn)}
        self.contacts = {record["id"]: record for record in contacts.get_all(conn)}
        self.organization_names = {}
        self.organizations_by_name = defaultdict(list)
        for record in organizations.get_all(conn):
            self.organization_names[record["id"]] = record["name"]
            self.organizations_by_name[_key(record["name"])].append(record["id"])
        self.contacts_by_email = defaultdict(list)
        for record in self.contacts.values():
            if record["email"]:
                self.contacts_by_email[_key(record["email"])].append(record["id"])

        self.new_organizations: dict[str, str] = {}
        self.row_for: dict[str, int] = {}  # record id to the row that is for it
        self.ids_by_key = defaultdict(list)
        for record in self.records.values():
            for key in self._match_keys(record, record.get("organization_id")):
                self.ids_by_key[key].append(record["id"])

    def _match_keys(self, record: dict, organization: str | None) -> list[tuple]:
        """What a record can be found by, the first choice first."""
        name = _key(record.get("name"))
        if self.resource == "organizations":
            return [("name", name)]
        by_name = ("name", name, organization)
        email = _key(record.get("email"))
        return [("email", email), by_name] if email else [by_name]

    def plan_row(self, row: CsvRow) -> PlannedRow:
        given = {column: text for column, text in row.cells.items() if text}
        planned = PlannedRow(row.number, given.get("name") or given.get("email") or "")
        values, errors = self._read(given)
        if row.has_extra_cells:
            errors[None] = (
                "This row has more cells than there are headings. "
                "Text with a comma in it needs double quotes around it."
            )

        organization = self._find_organization(given, values, errors)
        self._find_contact(given, values, errors)
        existing = self._find_record(row.number, given, values, organization, errors)
        if existing:
            planned.record_id, planned.name = existing["id"], existing["name"]
        elif not errors:
            for column in self.kind.needed:
                if column not in values:
                    errors[column] = f"Fill this in. A new {self.kind.one} needs it."

        if errors:
            planned.errors = [
                {"column": column, "message": message} for column, message in errors.items()
            ]
            return planned

        if self.resource == "contacts" and not existing:
            values.setdefault("status", "lead")
        if self.resource == "deals":
            values = with_stage_effects(existing and existing["stage"], values, self.today)
        planned.values = values
        planned.changes = self._changes(existing, values, given)
        if organization and organization not in self.organization_names:
            planned.new_organization = organization
            self.new_organizations.setdefault(organization, given["organization"])
        planned.result = "add" if not existing else "update" if planned.changes else "unchanged"
        return planned

    def _read(self, given: dict[str, str]) -> tuple[dict, dict]:
        """The cells as values, checked by the same rules as the forms."""
        values, errors = {}, {}
        for column, text in given.items():
            if column in LINKS:
                continue
            try:
                values[column] = READERS.get(column, str)(text)
            except ValueError as error:
                errors[column] = str(error)
        try:
            values = self.kind.model.model_validate(values).given()
        except ValidationError as error:
            errors |= field_messages(error.errors())
        return values, errors

    def _find_organization(self, given: dict, values: dict, errors: dict) -> str | None:
        """Its id, or its matching key if it doesn't exist yet."""
        name = given.get("organization")
        if not name:
            return None
        try:
            OrganizationUpdate(name=name)
        except ValidationError as error:
            errors["organization"] = field_messages(error.errors())["name"]
            return None
        ids = self.organizations_by_name.get(_key(name), [])
        if len(ids) > 1:
            errors["organization"] = "More than one organization has this name. Rename one first."
            return None
        if not ids:
            return _key(name)
        values["organization_id"] = ids[0]
        return ids[0]

    def _find_contact(self, given: dict, values: dict, errors: dict) -> None:
        email = given.get("contact_email")
        if not email:
            return
        ids = self.contacts_by_email.get(_key(email), [])
        if len(ids) == 1:
            values["contact_id"] = ids[0]
        elif ids:
            errors["contact_email"] = "More than one contact has this email. Correct one first."
        else:
            errors["contact_email"] = "No contact has this email. Add or import the contact first."

    def _find_record(
        self, number: int, given: dict, values: dict, organization: str | None, errors: dict
    ) -> dict | None:
        """The record this row is for, or None if it is new."""
        if self.resource == "contacts" and not (given.get("name") or given.get("email")):
            errors["name"] = "Fill in a name or an email."
        elif self.resource != "contacts" and not given.get("name"):
            errors["name"] = "Fill this in."
        if errors.keys() & {"name", "email", "organization"}:
            return None

        keys = self._match_keys(given, organization)
        column = keys[0][0]
        ids = self.ids_by_key.get(keys[0], [])
        if len(ids) > 1:
            errors[column] = (
                f"More than one {self.kind.one} matches this row, so it isn't clear which to change."
            )
            return None
        if not ids:
            record_id = f"row {number}"
            self.row_for[record_id] = number
            for key in keys:
                self.ids_by_key[key].append(record_id)
            return None
        earlier = self.row_for.setdefault(ids[0], number)
        if earlier != number:
            errors[column] = (
                f"Row {earlier} is for the same {self.kind.one}. Keep only one of them."
            )
        return self.records.get(ids[0])

    def _changes(self, existing: dict | None, values: dict, given: dict) -> list[dict]:
        before = self._shown(existing) if existing else {}
        after = self._shown(values)
        if "organization" in given:
            after.setdefault("organization", given["organization"])
        return [
            {"column": column, "old": before.get(column), "new": after[column]}
            for column in self.kind.columns
            if column in after and after[column] != before.get(column)
        ]

    def _shown(self, record: dict) -> dict:
        """A record's values by column, as the preview shows them."""
        shown = {column: record[column] for column in self.kind.columns if column in record}
        if record.get("organization_id"):
            shown["organization"] = self.organization_names[record["organization_id"]]
        if record.get("contact_id"):
            contact = self.contacts[record["contact_id"]]
            shown["contact_email"] = contact["email"] or contact["name"]
        if isinstance(shown.get("close_date"), date):
            shown["close_date"] = shown["close_date"].isoformat()
        return shown
