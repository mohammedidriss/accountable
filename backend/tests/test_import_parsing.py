from datetime import date

import pytest
from app.errors import AppError
from app.services.csv_files import read_csv, read_date, read_dollars, read_percent

COLUMNS = ("name", "notes")


def cells(data: bytes) -> list[dict]:
    return [row.cells for row in read_csv(data, COLUMNS).rows]


@pytest.mark.parametrize("encoding", ["utf-8", "utf-8-sig", "cp1252"])
@pytest.mark.parametrize("separator", [",", ";"])
@pytest.mark.parametrize("line_end", ["\n", "\r\n"])
def test_files_from_different_programs(encoding, separator, line_end):
    text = f'name{separator}notes{line_end}Café – Zoë{separator}"a, b; c"{line_end}'
    assert cells(text.encode(encoding)) == [{"name": "Café – Zoë", "notes": "a, b; c"}]


def test_rows_are_numbered_as_in_a_spreadsheet():
    file = read_csv(b'Name , NOTES,\nA,"two\nlines",\n,,\n\nB,,\n', COLUMNS)
    assert [(row.number, row.cells["name"]) for row in file.rows] == [(2, "A"), (5, "B")]
    assert file.rows[0].cells["notes"] == "two\nlines"


def test_the_error_column_is_ignored_and_short_rows_are_fine():
    assert cells(b"name,error,notes\nA,old problem,x\nB\n") == [
        {"name": "A", "notes": "x"},
        {"name": "B"},
    ]


@pytest.mark.parametrize(
    ("data", "message"),
    [
        (b"", "empty"),
        (b" \n\n", "empty"),
        (b"name,notes\n", "no rows"),
        (b"name\nA\n", "Missing columns: notes."),
        (b"name,notes,phone\nA,,\n", "Unknown columns: phone."),
        (b"name,name,notes\nA,B,\n", "Repeated columns: name."),
        (b"PK\x03\x04rest", "spreadsheet"),
        ("name,notes\nA,\n".encode("utf-16"), "can read"),
        (b"\x89PNG\x00\x01", "can read"),
        (b'name,notes\nA,x\nB,"open\nC,y\nD,z\n', "Row 3 .* double quote"),
        (b'name,notes\nA,"x" y\n', "Row 2 .* double quote"),
    ],
)
def test_files_refused_as_a_whole(data, message):
    with pytest.raises(AppError, match=message):
        read_csv(data, COLUMNS)


def test_up_to_1000_rows():
    assert len(cells(b"name,notes\n" + b"A,\n" * 1000)) == 1000
    with pytest.raises(AppError, match="1,001 rows"):
        read_csv(b"name,notes\n" + b"A,\n" * 1001, COLUMNS)


@pytest.mark.parametrize(
    ("text", "dollars"),
    [
        ("12400", 12400),
        ("$12,400", 12400),
        ("$12,400 USD", 12400),
        ("12400.49", 12400),
        ("12400.50", 12401),
        ("12401.5", 12402),
        ("0", 0),
        ("1,234,567.89", 1234568),
        ("9" * 40, int("9" * 40)),
    ],
)
def test_amounts(text, dollars):
    assert read_dollars(text) == dollars


@pytest.mark.parametrize("text", ["-5", "12,40", "1.234,50", "€100", "lots", "1e5"])
def test_amounts_refused(text):
    with pytest.raises(ValueError, match="amount in dollars"):
        read_dollars(text)


def test_percentages():
    assert [read_percent("50"), read_percent("50%"), read_percent("0")] == [50, 50, 0]
    for text in ("0.5", "half", "-1"):
        with pytest.raises(ValueError, match="whole number"):
            read_percent(text)


@pytest.mark.parametrize(
    "text",
    [
        "2026-03-12",
        "12 Mar 2026",
        "12-Mar-2026",
        "12 mar 2026",
        "3/12/2026",
        "03/12/2026",
        "3/12/26",
    ],
)
def test_dates(text):
    assert read_date(text) == date(2026, 3, 12)


def test_dates_refused():
    with pytest.raises(ValueError, match="month comes first"):
        read_date("25/12/2026")
    for text in ("2026-02-30", "30 Feb 2026", "12 Foo 2026"):
        with pytest.raises(ValueError, match="doesn't exist"):
            read_date(text)
    for text in ("soon", "12.03.2026", "2026"):
        with pytest.raises(ValueError, match="month first"):
            read_date(text)
