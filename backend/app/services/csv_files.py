"""Reading a CSV file the way people and spreadsheets write them."""

import csv
import io
import re
from dataclasses import dataclass
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from app.errors import AppError

MAX_ROWS = 1000
ERROR_COLUMN = "error"  # added to the skipped rows, and ignored when they come back

_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
_DATES = (
    r"(?P<year>\d{4})-(?P<month>\d{1,2})-(?P<day>\d{1,2})",
    r"(?P<day>\d{1,2})[ -](?P<month>[a-z]{3})[ -](?P<year>\d{4})",
    r"(?P<month>\d{1,2})/(?P<day>\d{1,2})/(?P<year>\d{4}|\d{2})",
)


class BadFile(AppError):
    """The file as a whole can't be used."""

    def __init__(self, message: str):
        super().__init__(422, message)


@dataclass
class CsvRow:
    number: int  # as a spreadsheet numbers it, with the headings in row 1
    cells: dict[str, str]
    original: list[str]
    has_extra_cells: bool


@dataclass
class CsvFile:
    headings: list[str]
    delimiter: str
    rows: list[CsvRow]


def read_csv(data: bytes, columns: tuple[str, ...]) -> CsvFile:
    text = _decode(data)
    first_line = text.lstrip().partition("\n")[0]
    delimiter = ";" if first_line.count(";") > first_line.count(",") else ","
    lines = _split(text, delimiter)

    filled = [(number, line) for number, line in enumerate(lines, 1) if any(map(str.strip, line))]
    if not filled:
        raise BadFile("This file is empty.")
    headings = [heading.strip().lower() for heading in filled[0][1]]
    while not headings[-1]:
        headings.pop()
    _check_headings(headings, columns)
    if len(filled) == 1:
        raise BadFile("This file has column headings, but no rows under them.")
    if len(filled) - 1 > MAX_ROWS:
        raise BadFile(
            f"This file has {len(filled) - 1:,} rows. The most you can import at once is "
            f"{MAX_ROWS:,}, so split it into smaller files."
        )
    return CsvFile(
        headings, delimiter, [_row(number, line, headings) for number, line in filled[1:]]
    )


def _split(text: str, delimiter: str) -> list[list[str]]:
    lines = []
    try:
        # Strict, because a quote left open would otherwise swallow all the rows after it.
        # The rows read before an error stay in the list, which gives the number of the bad one.
        lines.extend(csv.reader(io.StringIO(text, newline=""), delimiter=delimiter, strict=True))
    except csv.Error as error:
        raise BadFile(
            f"Row {len(lines) + 1} can't be read. It may have a double quote that is never closed "
            "or is in the wrong place. Correct it, then choose the file again."
        ) from error
    return lines


def _decode(data: bytes) -> str:
    if data.startswith((b"PK\x03\x04", b"\xd0\xcf\x11\xe0")):
        raise BadFile("This is a spreadsheet file. Save it as a CSV file first, then choose that.")
    if b"\x00" not in data:
        for encoding in ("utf-8-sig", "cp1252"):
            try:
                return data.decode(encoding)
            except UnicodeDecodeError:
                pass
    raise BadFile("This file is not a CSV file that Accountable can read. Save it as CSV UTF-8.")


def _check_headings(headings: list[str], columns: tuple[str, ...]) -> None:
    missing = [column for column in columns if column not in headings]
    unknown = [
        heading or "(blank)" for heading in headings if heading not in (*columns, ERROR_COLUMN)
    ]
    repeated = sorted({heading for heading in headings if headings.count(heading) > 1})
    problems = [
        f"{label}: {', '.join(names)}."
        for label, names in (
            ("Missing columns", missing),
            ("Unknown columns", unknown),
            ("Repeated columns", repeated),
        )
        if names
    ]
    if problems:
        raise BadFile(
            f"The column headings don't match the template. {' '.join(problems)} "
            f"The headings are: {', '.join(columns)}."
        )


def _row(number: int, line: list[str], headings: list[str]) -> CsvRow:
    cells = {heading: cell.strip() for heading, cell in zip(headings, line, strict=False)}
    cells.pop(ERROR_COLUMN, None)
    return CsvRow(number, cells, line, any(cell.strip() for cell in line[len(headings) :]))


def write_skipped(file: CsvFile, errors: dict[int, str]) -> str:
    """The rows with errors as they were, with what to fix in a last column."""
    kept = [place for place, heading in enumerate(file.headings) if heading != ERROR_COLUMN]
    output = io.StringIO(newline="")
    writer = csv.writer(output, delimiter=file.delimiter)
    writer.writerow([*(file.headings[place] for place in kept), ERROR_COLUMN])
    for row in file.rows:
        if row.number in errors:
            line = [row.original[place] if place < len(row.original) else "" for place in kept]
            writer.writerow([*line, errors[row.number]])
    return output.getvalue()


def read_dollars(text: str) -> int:
    amount = re.fullmatch(
        r"\$?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?)(?:\s*usd)?", text, re.IGNORECASE
    )
    if not amount:
        raise ValueError("Enter an amount in dollars, such as 12400 or $12,400.")
    return int(Decimal(amount[1].replace(",", "")).to_integral_value(ROUND_HALF_UP))


def read_percent(text: str) -> int:
    number = re.fullmatch(r"(\d{1,3})\s*%?", text)
    if not number:
        raise ValueError("Enter a whole number from 0 to 100.")
    return int(number[1])


def read_date(text: str) -> date:
    for pattern in _DATES:
        if parts := re.fullmatch(pattern, text, re.IGNORECASE):
            year, month, day = parts["year"], parts["month"].lower(), int(parts["day"])
            try:
                return date(
                    int(year) + (2000 if len(year) == 2 else 0),
                    _MONTHS.index(month) + 1 if month.isalpha() else int(month),
                    day,
                )
            except ValueError:
                if "/" in text:
                    raise ValueError(
                        "This date doesn't exist. With slashes, the month comes first, "
                        "such as 12/25/2026."
                    ) from None
                raise ValueError("This date doesn't exist.") from None
    raise ValueError("Enter a date such as 2026-03-12, 12 Mar 2026 or 3/12/2026 (month first).")
