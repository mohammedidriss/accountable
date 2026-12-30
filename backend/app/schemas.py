"""Request and response models, with the validation rules."""

import re
from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

Status = Literal["lead", "qualified", "customer"]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
LoggedKind = Literal["note", "call", "email"]

MAX_VALUE = 1_000_000_000_000


def _not_blank(text: str) -> str:
    if not text:
        raise ValueError("Fill this in.")
    return text


def _blank_to_none(text: str | None) -> str | None:
    return text or None


def is_email(text: str) -> bool:
    return re.fullmatch(r"[^@\s,;]+@[^@\s,;]+\.[^@\s,;.]+", text) is not None


def _email(text: str | None) -> str | None:
    if text and not is_email(text):
        raise ValueError("Enter a full email address, such as name@company.com.")
    return text


def _text(max_length: int):
    return StringConstraints(strip_whitespace=True, max_length=max_length)


Name = Annotated[str, _text(200), AfterValidator(_not_blank)]
LongText = Annotated[str, _text(5000), AfterValidator(_not_blank)]
OptionalText = Annotated[Annotated[str, _text(200)] | None, AfterValidator(_blank_to_none)]
OptionalLongText = Annotated[Annotated[str, _text(5000)] | None, AfterValidator(_blank_to_none)]
OptionalEmail = Annotated[OptionalText, AfterValidator(_email)]
Dollars = Annotated[int, Field(ge=0, le=MAX_VALUE)]
Percent = Annotated[int, Field(ge=0, le=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")

    def given(self) -> dict:
        """Only the fields the request carried, so a missing field is left alone."""
        return self.model_dump(exclude_unset=True)


# For edits, every field may be left out, but a required one can't be set to nothing.
# The None defaults below mark "left out" and are never saved.


class OrganizationCreate(Input):
    name: Name
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalLongText = None


class OrganizationUpdate(OrganizationCreate):
    name: Name = None


class ContactCreate(Input):
    name: Name
    email: OptionalEmail = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: str | None = None
    status: Status = "lead"


class ContactUpdate(ContactCreate):
    name: Name = None


class DealCreate(Input):
    name: Name
    organization_id: str | None = None
    contact_id: str | None = None
    stage: Stage = "new"
    value: Dollars
    probability: Percent | None = None
    close_date: date | None = None


class DealUpdate(DealCreate):
    name: Name = None
    value: Dollars = None


class DealMove(Input):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class ActivityCreate(Input):
    kind: LoggedKind
    description: LongText
    occurred_at: AwareDatetime | None = None
    follow_up_date: date | None = None
    contact_id: str | None = None
    deal_id: str | None = None


class ActivityUpdate(Input):
    kind: LoggedKind = None
    description: LongText = None
    occurred_at: AwareDatetime = None
    follow_up_date: date | None = None
    follow_up_done: bool = None


class Organization(BaseModel):
    id: str
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value: int


class Contact(BaseModel):
    id: str
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: Status
    organization_id: str | None
    organization_name: str | None


class Deal(BaseModel):
    id: str
    name: str
    stage: Stage
    value: int
    probability: int
    close_date: date | None
    position: int
    organization_id: str | None
    organization_name: str | None
    contact_id: str | None
    contact_name: str | None


class Activity(BaseModel):
    id: str
    kind: LoggedKind | Literal["stage_change"]
    description: str
    occurred_at: AwareDatetime
    follow_up_date: date | None
    follow_up_done: bool
    contact_id: str | None
    contact_name: str | None
    deal_id: str | None
    deal_name: str | None


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]
    timeline: list[Activity]


class ContactDetail(Contact):
    deals: list[Deal]
    timeline: list[Activity]


class DealDetail(Deal):
    timeline: list[Activity]


class DeleteImpact(BaseModel):
    """What deleting a record does: links removed, and timeline entries deleted with it."""

    contacts: int = 0
    deals: int = 0
    activities: int = 0
    open_follow_ups: int = 0


class MonthWon(BaseModel):
    month: str
    revenue: int
    deal_count: int


class FunnelStage(BaseModel):
    stage: Stage
    deal_count: int
    value: int
    expected_revenue: int
    value_reached: int


class Dashboard(BaseModel):
    won_this_month: MonthWon
    open_value: int
    open_deal_count: int
    expected_revenue: int
    late_deal_count: int
    overdue_follow_up_count: int
    won_by_month: list[MonthWon]
    funnel: list[FunnelStage]
    follow_ups: list[Activity]
    recent_activity: list[Activity]


class ImportChange(BaseModel):
    column: str
    old: str | int | None
    new: str | int


class ImportRowError(BaseModel):
    column: str | None
    message: str


class ImportRow(BaseModel):
    number: int
    name: str
    result: Literal["add", "update", "unchanged", "error"]
    changes: list[ImportChange]
    errors: list[ImportRowError]


class ImportPreview(BaseModel):
    """What an import will do, or has done."""

    counts: dict[str, int]
    new_organizations: list[str]
    rows: list[ImportRow]
    skipped_csv: str | None
    fingerprint: str
