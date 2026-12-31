"""Pydantic request and reply models for the CRM, and its own fields' checks and messages."""

from datetime import UTC, date, datetime
from typing import Annotated, Literal

from pydantic import MISSING, AfterValidator, BaseModel, Field, StrictBool, StrictInt

from accountable.users import Person
from accountable.validation import (
    MAX_LINE,
    MAX_NOTES,
    Email,
    Id,
    Name,
    Notes,
    OptionalText,
    Phone,
    Request,
    UtcTime,
    Website,
    at_most,
)
from accountable.who import Authorship

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

MAX_VALUE = 1_000_000_000_000

FIELD_MESSAGES = {
    "organization_id": "Choose an organization",
    "main_contact_id": "Choose a main contact",
    "stage": "Choose a stage",
    "status": "Choose a status",
    "value": "Enter a whole number of dollars, zero or more",
    "probability": "Enter a whole number from 0 to 100",
    "close_date": "Choose a close date",
    "type": "Choose a type",
    "description": "Enter a description",
    "occurred_at": "Choose when it happened",
    "follow_up_date": "Enter a valid date",
}


def _description(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError(FIELD_MESSAGES["description"])
    return value


def _value(value: int) -> int:
    if value > MAX_VALUE:
        raise ValueError("Keep the value to $1 trillion or less")
    return value


def _to_utc(value: datetime) -> datetime:
    """Stored in UTC with no zone. A time sent with no zone is read as UTC."""
    if value.tzinfo is None:
        return value
    try:
        return value.astimezone(UTC).replace(tzinfo=None)
    except OverflowError as error:  # The very first or last day there is, moved past the calendar's end.
        raise ValueError(FIELD_MESSAGES["occurred_at"]) from error


Industry = Annotated[OptionalText, at_most(MAX_LINE, "industry")]
JobTitle = Annotated[OptionalText, at_most(MAX_LINE, "job title")]
Description = Annotated[str, AfterValidator(_description), at_most(MAX_NOTES, "description")]
Dollars = Annotated[StrictInt, Field(ge=0), AfterValidator(_value)]
Probability = Annotated[StrictInt, Field(ge=0, le=100)]
IncomingTime = Annotated[datetime, AfterValidator(_to_utc)]


# Organizations


class OrganizationCreate(Request):
    name: Name
    website: Website = None
    industry: Industry = None
    notes: Notes = None


class OrganizationUpdate(Request):
    name: Name | MISSING = MISSING
    website: Website = None
    industry: Industry = None
    notes: Notes = None


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None


class OrganizationRow(Organization):
    contact_count: int
    open_deal_count: int
    open_value: int
    last_activity: UtcTime | None


class LinkedContact(BaseModel):
    id: int
    name: str
    job_title: str | None
    status: str


class LinkedDeal(BaseModel):
    id: int
    name: str
    stage: str
    value: int
    close_date: date


class OrganizationDetail(Organization, Authorship):
    contacts: list[LinkedContact]
    deals: list[LinkedDeal]


class OrganizationImpact(BaseModel):
    contacts: int
    deals: int


# Contacts


class ContactCreate(Request):
    name: Name
    organization_id: Id
    email: Email = None
    phone: Phone = None
    job_title: JobTitle = None
    status: Status = "lead"


class ContactUpdate(Request):
    name: Name | MISSING = MISSING
    organization_id: Id | None = None
    email: Email = None
    phone: Phone = None
    job_title: JobTitle = None
    status: Status | MISSING = MISSING


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: str


class ContactRow(Contact):
    last_activity: UtcTime | None


class ContactDetail(Contact, Authorship):
    deals: list[LinkedDeal]


class ContactImpact(BaseModel):
    deals: int
    activities: int


# Deals


class DealCreate(Request):
    name: Name
    organization_id: Id
    main_contact_id: Id
    stage: Stage = "new"
    value: Dollars
    probability: Probability | None = None
    close_date: date | None = None


class DealUpdate(Request):
    name: Name | MISSING = MISSING
    organization_id: Id | None = None
    main_contact_id: Id | None = None
    stage: Stage | MISSING = MISSING
    value: Dollars | MISSING = MISSING
    probability: Probability | MISSING = MISSING
    close_date: date | MISSING = MISSING


class DealMove(Request):
    stage: Stage
    before_deal_id: Id | None = None


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    main_contact_id: int | None
    main_contact_name: str | None
    stage: str
    value: int
    probability: int
    expected_revenue: int
    close_date: date
    position: int


class DealDetail(Deal, Authorship):
    pass


class MoveChanges(BaseModel):
    close_date: date | None
    new_customer: str | None


class MoveResult(BaseModel):
    deal: Deal
    changes: MoveChanges


class DealImpact(BaseModel):
    activities: int
    stage_changes: int
    won: bool
    value: int


# Activities and timelines


class ActivityCreate(Request):
    type: ActivityType = "note"
    contact_id: Id | None = None
    deal_id: Id | None = None
    description: Description
    occurred_at: IncomingTime | None = None
    follow_up_date: date | None = None
    follow_up_done: StrictBool = False


class ActivityUpdate(Request):
    type: ActivityType | MISSING = MISSING
    description: Description | MISSING = MISSING
    occurred_at: IncomingTime | MISSING = MISSING
    follow_up_date: date | None = None
    follow_up_done: StrictBool | MISSING = MISSING


class Activity(BaseModel):
    id: int
    type: str
    contact_id: int | None
    deal_id: int | None
    description: str
    occurred_at: UtcTime
    follow_up_date: date | None
    follow_up_done: bool


class About(BaseModel):
    kind: Literal["contact", "deal"]
    id: int
    name: str


class TimelineEntry(BaseModel):
    kind: Literal["activity", "stage_change"]
    id: int
    at: UtcTime
    type: str | None
    description: str
    follow_up_date: date | None
    follow_up_done: bool
    about: About
    created_by: Person | None


class Timeline(BaseModel):
    entries: list[TimelineEntry]
    total: int


# Dashboard


class MonthFigures(BaseModel):
    month: str
    label: str
    revenue: int
    deals: int


class BandStage(BaseModel):
    stage: str
    value: int
    count: int


class FunnelStage(BaseModel):
    stage: str
    value: int
    carried: int | None


class FollowUp(BaseModel):
    id: int
    description: str
    follow_up_date: date
    overdue: bool
    about: About


class FollowUps(BaseModel):
    overdue: int
    upcoming: int
    items: list[FollowUp]


class Dashboard(BaseModel):
    today: date
    overdue_follow_ups: int
    late_deals: int
    revenue_this_month: int
    revenue_last_month: int
    deals_won_this_month: int
    deals_won_last_month: int
    open_pipeline: int
    open_deals: int
    expected_revenue: int
    expected_share: int
    months: list[MonthFigures]
    band: list[BandStage]
    funnel: list[FunnelStage]
    follow_ups: FollowUps
    recent: list[TimelineEntry]
