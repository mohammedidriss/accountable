"""Realistic, made-up sample data, with every date set relative to today."""

from collections import Counter
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection

from app import config, db
from app.repositories.common import add
from app.rules import CLOSED_STAGES, STAGE_PROBABILITY

ORGANIZATIONS = [
    # name, industry, website, notes
    ("Kestrel Logistics", "Logistics", "kestrel.example", "Regional carrier with four depots."),
    ("Bluefield Health", "Healthcare", "bluefield.example", "Group of nine clinics."),
    ("Stanton Fabrication", "Manufacturing", "stanton.example", "Sheet metal, two plants."),
    ("Marlow & Finch Retail", "Retail", "marlowfinch.example", "Homeware chain, 22 stores."),
    ("Quillstack Software", "Software", "quillstack.example", "Payroll software, 60 staff."),
    ("Oakridge Academy", "Education", "oakridge.example", "Budget year starts in July."),
    ("Tern Construction", "Construction", "tern.example", "Mostly schools and clinics."),
    ("Pemberton Finance", "Finance", "pemberton.example", "Needs a security review first."),
    ("Larkspur Foods", "Food and beverage", "larkspur.example", "Three packing lines."),
    ("Windrow Energy", "Energy", "windrow.example", "Tenders for work over $50,000 USD."),
    ("Hale Partners", "Professional services", "hale.example", "Referred by Oakridge Academy."),
    ("Copperline Media", "Media", "copperline.example", "Prefers email to calls."),
]

CONTACTS = [
    # name, job title, organization, status. The first 12 are main contacts for deals.
    ("Elena Vasquez", "Operations director", "Kestrel Logistics", "customer"),
    ("Priya Nair", "Clinic services manager", "Bluefield Health", "customer"),
    ("Owen Achebe", "Plant director", "Stanton Fabrication", "customer"),
    ("Leah Marlow", "Owner", "Marlow & Finch Retail", "customer"),
    ("Tomás Herrera", "Head of support", "Quillstack Software", "customer"),
    ("Grace Okafor", "Head of facilities", "Oakridge Academy", "customer"),
    ("Marcus Bell", "Site director", "Tern Construction", "customer"),
    ("Ruth Lindqvist", "Compliance manager", "Pemberton Finance", "customer"),
    ("Ben Castillo", "Plant manager", "Larkspur Foods", "customer"),
    ("Dana Whitlock", "Procurement lead", "Windrow Energy", "customer"),
    ("Simon Hale", "Managing partner", "Hale Partners", "customer"),
    ("Ivy Chen", "Managing editor", "Copperline Media", "customer"),
    ("Hugo Marsh", "Finance director", "Bluefield Health", "customer"),
    ("Noah Brandt", "Fleet manager", "Kestrel Logistics", "qualified"),
    ("Sofia Reyes", "Purchasing manager", "Stanton Fabrication", "qualified"),
    ("Callum Pryce", "Regional manager", "Marlow & Finch Retail", "qualified"),
    ("Mei Tanaka", "Product manager", "Quillstack Software", "qualified"),
    ("Joel Adeyemi", "Deputy head", "Oakridge Academy", "qualified"),
    ("Hannah Voss", "Safety manager", "Tern Construction", "qualified"),
    ("Luca Moretti", "Grid engineer", "Windrow Energy", "qualified"),
    ("Aisha Rahman", "Operations manager", "Hale Partners", "qualified"),
    ("Amira Saleh", "Finance lead", "Kestrel Logistics", "lead"),
    ("Peter Lund", "Branch manager", "Pemberton Finance", "lead"),
    ("Chloe Dubois", "Quality manager", "Larkspur Foods", "lead"),
    ("Ravi Menon", "IT manager", "Copperline Media", "lead"),
    ("Tess Harlow", "Store planner", "Marlow & Finch Retail", "lead"),
    ("Felix Kaur", "Ward manager", "Bluefield Health", "lead"),
    ("Jon Reyes", "Founder", None, "lead"),
    ("Carla Dunn", "Practice manager", None, "lead"),
    ("Samir Patel", "Office manager", None, "lead"),
]
NO_EMAIL = {"Samir Patel"}
NO_PHONE = {"Jon Reyes", "Mei Tanaka", "Ravi Menon"}

OPEN_DEALS = [
    # stage, name, organization, value, days until close, probability set by hand
    ("new", "Route planning pilot", "Kestrel Logistics", 18_000, 59, None),
    ("new", "Store audit program", "Marlow & Finch Retail", 12_000, 73, None),
    ("new", "Newsroom support plan", "Copperline Media", 9_000, None, None),
    ("qualified", "Campus services renewal", "Oakridge Academy", 24_000, -11, None),
    ("qualified", "Clinic onboarding", "Bluefield Health", 32_000, 38, 35),
    ("qualified", "Packaging line review", "Larkspur Foods", 16_000, 52, None),
    ("proposal", "Plant upgrade phase 2", "Stanton Fabrication", 38_000, -8, None),
    ("proposal", "Site safety rollout", "Tern Construction", 46_000, 24, None),
    ("proposal", "Grid maintenance contract", "Windrow Energy", 64_000, 110, None),
    ("negotiation", "Fleet services", "Kestrel Logistics", 52_000, 10, None),
    ("negotiation", "Advisory retainer", "Hale Partners", 20_000, -6, 60),
    ("negotiation", "Annual support agreement", "Quillstack Software", 28_000, 2, None),
]

CLOSED_DEALS = [
    # stage, name, organization, value, months ago, day of the month
    ("won", "Warehouse relocation support", "Kestrel Logistics", 34_000, 0, 17),
    ("won", "Patient intake redesign", "Bluefield Health", 21_000, 0, 10),
    ("won", "Seasonal staffing plan", "Marlow & Finch Retail", 15_000, 0, 4),
    ("won", "Media archive", "Copperline Media", 12_000, 0, 2),
    ("won", "Substation survey", "Windrow Energy", 20_000, 1, 26),
    ("won", "Branch security review", "Pemberton Finance", 18_000, 1, 17),
    ("won", "Recipe labeling update", "Larkspur Foods", 13_000, 1, 5),
    ("won", "Scaffold inspection plan", "Tern Construction", 19_000, 2, 28),
    ("won", "Library refit", "Oakridge Academy", 16_000, 2, 20),
    ("won", "Partner training", "Hale Partners", 13_000, 2, 13),
    ("won", "Release support", "Quillstack Software", 10_000, 2, 6),
    ("won", "Press line service", "Stanton Fabrication", 20_000, 3, 24),
    ("won", "Driver safety course", "Kestrel Logistics", 14_000, 3, 15),
    ("won", "Ward signage", "Bluefield Health", 10_000, 3, 3),
    ("won", "Audit preparation", "Pemberton Finance", 18_000, 4, 19),
    ("won", "Studio move", "Copperline Media", 11_000, 4, 6),
    ("won", "Cold store upgrade", "Larkspur Foods", 18_000, 5, 23),
    ("won", "Shop floor survey", "Marlow & Finch Retail", 12_000, 5, 14),
    ("won", "Term planning support", "Oakridge Academy", 8_000, 5, 2),
    ("won", "Meter replacement", "Windrow Energy", 15_000, 6, 18),
    ("won", "Help desk setup", "Quillstack Software", 11_000, 6, 9),
    ("won", "Crane hire agreement", "Tern Construction", 19_000, 7, 27),
    ("won", "Plant upgrade phase 1", "Stanton Fabrication", 16_000, 7, 14),
    ("won", "Strategy workshops", "Hale Partners", 12_000, 7, 6),
    ("won", "Depot layout review", "Kestrel Logistics", 17_000, 8, 22),
    ("won", "Appointment reminders", "Bluefield Health", 14_000, 8, 8),
    ("won", "Compliance check", "Pemberton Finance", 18_000, 9, 19),
    ("won", "Kitchen equipment", "Larkspur Foods", 13_000, 10, 24),
    ("won", "Photo licensing", "Copperline Media", 9_000, 10, 11),
    ("won", "Winter stock count", "Marlow & Finch Retail", 14_000, 11, 21),
    ("lost", "Branch refit", "Pemberton Finance", 30_000, 1, 24),
    ("lost", "Turbine inspection", "Windrow Energy", 23_000, 2, 15),
    ("lost", "Teacher training days", "Oakridge Academy", 17_000, 3, 9),
    ("lost", "Menu labeling", "Larkspur Foods", 11_000, 4, 20),
]

STAGE_MOVES = [
    # deal, from, to, days ago
    ("Fleet services", "proposal", "negotiation", 1),
    ("Fleet services", "qualified", "proposal", 20),
    ("Advisory retainer", "proposal", "negotiation", 15),
    ("Annual support agreement", "proposal", "negotiation", 9),
    ("Plant upgrade phase 2", "qualified", "proposal", 26),
    ("Site safety rollout", "qualified", "proposal", 12),
    ("Grid maintenance contract", "qualified", "proposal", 7),
    ("Packaging line review", "new", "qualified", 11),
    ("Clinic onboarding", "new", "qualified", 18),
]

FOLLOW_UPS = [
    # deal or contact, kind, what happened, days ago, follow-up in how many days, done
    (
        "Plant upgrade phase 2",
        "call",
        "Owen wants the scope cut to one line. Send it revised.",
        12,
        -8,
        False,
    ),
    ("Priya Nair", "email", "Asked who signs off next year's budget.", 14, -7, False),
    (
        "Advisory retainer",
        "call",
        "Agreed the rate. The monthly hours still need confirming.",
        13,
        -6,
        False,
    ),
    (
        "Campus services renewal",
        "email",
        "Grace asked for references from other campuses.",
        5,
        -1,
        False,
    ),
    (
        "Fleet services",
        "call",
        "Talked through delivery dates. Go over the contract with Elena.",
        1,
        1,
        False,
    ),
    (
        "Clinic onboarding",
        "note",
        "Start date depends on the new clinic. Check it is still on.",
        4,
        6,
        False,
    ),
    (
        "Elena Vasquez",
        "email",
        "Asked about plans for the new year. Call to catch up.",
        7,
        7,
        False,
    ),
    (
        "Site safety rollout",
        "call",
        "Prefers a phased rollout. Send times for the site visits.",
        2,
        8,
        False,
    ),
    (
        "Annual support agreement",
        "call",
        "Went over the open questions. Send the final terms.",
        13,
        9,
        False,
    ),
    (
        "Grid maintenance contract",
        "email",
        "Sent the updated proposal. Ask who else reviews it.",
        1,
        10,
        False,
    ),
    (
        "Packaging line review",
        "call",
        "Ben can show us the line in January. Book the visit.",
        11,
        13,
        False,
    ),
    (
        "Route planning pilot",
        "email",
        "Sent the outline. Agree how to share the results.",
        26,
        13,
        False,
    ),
    ("Leah Marlow", "note", "Two stores may close. Call about the final number.", 6, 14, False),
    ("Newsroom support plan", "call", "Good first call. Agree a rough budget.", 8, 14, False),
    ("Fleet services", "email", "Sent the first ten van schedules.", 19, -14, True),
    ("Grid maintenance contract", "call", "Walked through the tender rules.", 24, -18, True),
    ("Clinic onboarding", "call", "Priya listed the systems each clinic uses.", 21, -16, True),
    ("Noah Brandt", "call", "Asked how the vans are serviced today.", 11, -5, True),
    ("Site safety rollout", "email", "Sent two example safety plans.", 30, -25, True),
    ("Hugo Marsh", "email", "Sent the payment terms he asked for.", 33, -28, True),
    ("Hannah Voss", "note", "Met at a trade fair. Wants to see the training plan.", 40, -34, True),
    ("Store audit program", "email", "Sent the audit checklist.", 17, -10, True),
]

ACTIVITIES = [
    # deal or contact, kind, what happened, days ago
    ("Fleet services", "note", "Elena decides, but Amira checks the numbers.", 28),
    ("Route planning pilot", "note", "The north depot is running out of space.", 20),
    ("Store audit program", "call", "Leah wants to start with five stores.", 22),
    ("Campus services renewal", "call", "Happy with this year. Price is the only question.", 24),
    ("Campus services renewal", "note", "The current agreement ends in June.", 45),
    ("Clinic onboarding", "email", "Sent the onboarding plan and a sample timetable.", 16),
    ("Packaging line review", "email", "Shared a review we did for a similar line.", 15),
    ("Plant upgrade phase 2", "email", "Sent the first proposal.", 25),
    ("Plant upgrade phase 2", "note", "The board meets on the second Tuesday.", 31),
    ("Site safety rollout", "note", "Three sites first, then the rest by summer.", 9),
    ("Grid maintenance contract", "note", "Two other suppliers are bidding.", 13),
    ("Advisory retainer", "email", "Sent the draft agreement.", 14),
    ("Annual support agreement", "email", "Sent this year's support figures.", 23),
    ("Newsroom support plan", "email", "Introduced our support team.", 10),
    (
        "Warehouse relocation support",
        "call",
        "Confirmed the moving dates with all four depots.",
        16,
    ),
    ("Warehouse relocation support", "email", "Sent the signed agreement.", 13),
    ("Patient intake redesign", "note", "Start with the two busiest clinics.", 21),
    ("Seasonal staffing plan", "call", "Agreed the plan for the holiday weeks.", 27),
    ("Media archive", "email", "Sent the final price.", 29),
    ("Substation survey", "call", "Dana approved the survey route.", 35),
    ("Branch security review", "note", "Reviews happen after closing time.", 44),
    ("Recipe labeling update", "email", "Sent sample labels for approval.", 57),
    ("Scaffold inspection plan", "call", "Marcus wants monthly inspections.", 64),
    ("Library refit", "email", "Sent the layout drawings.", 72),
    ("Partner training", "note", "Two groups of eight.", 80),
    ("Release support", "call", "Agreed cover for release weekends.", 86),
    ("Branch refit", "note", "They chose a supplier with an office nearby.", 34),
    ("Turbine inspection", "call", "Postponed to next year for budget reasons.", 74),
    ("Elena Vasquez", "note", "Best reached before nine in the morning.", 50),
    ("Priya Nair", "call", "Introduced Hugo, the new finance director.", 38),
    ("Owen Achebe", "email", "Sent the visit report from the second plant.", 41),
    ("Tomás Herrera", "call", "Asked about weekend cover.", 37),
    ("Grace Okafor", "note", "Away until the second week of term.", 60),
    ("Marcus Bell", "call", "Two new school projects start in spring.", 32),
    ("Ruth Lindqvist", "email", "Sent our security questionnaire answers.", 48),
    ("Dana Whitlock", "call", "Introduced the team and booked a first meeting.", 6),
    ("Simon Hale", "email", "Thanked him for the introduction to Oakridge.", 55),
    ("Ivy Chen", "email", "Sent examples of archive work.", 62),
    ("Noah Brandt", "note", "Looks after 140 vans.", 18),
    ("Mei Tanaka", "email", "Sent the product roadmap questions.", 25),
    ("Joel Adeyemi", "call", "Interested in help with exam weeks.", 29),
    ("Luca Moretti", "note", "Knows the grid contract well.", 17),
    ("Amira Saleh", "email", "Introduced ourselves and sent a price list.", 12),
    ("Jon Reyes", "note", "Found us through a friend. Starting a delivery firm.", 5),
    ("Carla Dunn", "call", "Asked what we do for small practices.", 9),
]


def add_sample_data(conn: Connection) -> None:
    organization_ids = {
        name: add(
            conn,
            db.organizations,
            {"name": name, "industry": industry, "website": website, "notes": notes},
        )
        for name, industry, website, notes in ORGANIZATIONS
    }
    contact_ids = {
        name: add(
            conn, db.contacts, _contact(index, name, title, organization_ids.get(org), status)
        )
        for index, (name, title, org, status) in enumerate(CONTACTS)
    }
    main_contacts = {org: contact_ids[name] for name, _, org, _ in CONTACTS[:12]}

    deal_ids = {}
    next_position = Counter()
    for stage, name, organization, value, close_date, probability in _deals():
        deal_ids[name] = add(
            conn,
            db.deals,
            {
                "name": name,
                "organization_id": organization_ids[organization],
                "contact_id": main_contacts[organization],
                "stage": stage,
                "value": value,
                "probability": STAGE_PROBABILITY[stage] if probability is None else probability,
                "close_date": close_date,
                "position": next_position[stage],
            },
        )
        next_position[stage] += 1
        if stage in CLOSED_STAGES:
            before = "negotiation" if stage == "won" else "proposal"
            _add_move(conn, deal_ids[name], before, stage, (config.today() - close_date).days)

    for name, before, after, days_ago in STAGE_MOVES:
        _add_move(conn, deal_ids[name], before, after, days_ago)

    entries = FOLLOW_UPS + [(*entry, None, False) for entry in ACTIVITIES]
    for index, (name, kind, text, days_ago, follow_up_in, done) in enumerate(entries):
        due = None if follow_up_in is None else config.today() + timedelta(days=follow_up_in)
        owner = (
            {"deal_id": deal_ids[name]} if name in deal_ids else {"contact_id": contact_ids[name]}
        )
        add(
            conn,
            db.activities,
            {
                **owner,
                "kind": kind,
                "description": text,
                "occurred_at": _at(days_ago, 9 + index % 7, index * 5 % 60),
                "follow_up_date": due,
                "follow_up_done": done,
            },
        )


def _contact(index: int, name: str, title: str, organization_id: str | None, status: str) -> dict:
    return {
        "name": name,
        "job_title": title,
        "organization_id": organization_id,
        "status": status,
        "email": None if name in NO_EMAIL else f"{_plain(name)}@mail.example",
        "phone": None if name in NO_PHONE else f"(555) 010-{142 + index * 7:04}",
    }


def _plain(name: str) -> str:
    return name.lower().replace("á", "a").replace(" ", ".")


def _deals():
    today = config.today()
    for stage, name, organization, value, closes_in, probability in OPEN_DEALS:
        closes = None if closes_in is None else today + timedelta(days=closes_in)
        yield stage, name, organization, value, closes, probability
    for stage, name, organization, value, months_ago, day in CLOSED_DEALS:
        yield stage, name, organization, value, _in_month(today, months_ago, day), None


def _in_month(today: date, months_ago: int, day: int) -> date:
    """That day of an earlier month. This month's days never go past today."""
    months = today.year * 12 + today.month - 1 - months_ago
    return min(date(months // 12, months % 12 + 1, day), today)


def _at(days_ago: int, hour: int, minute: int) -> datetime:
    moment = datetime.combine(config.today() - timedelta(days=days_ago), time(hour, minute))
    return min(moment.astimezone(), config.now())


def _add_move(conn: Connection, deal_id: str, before: str, after: str, days_ago: int) -> None:
    add(
        conn,
        db.activities,
        {
            "kind": "stage_change",
            "deal_id": deal_id,
            "from_stage": before,
            "to_stage": after,
            "occurred_at": _at(days_ago, 16, 10),
        },
    )
