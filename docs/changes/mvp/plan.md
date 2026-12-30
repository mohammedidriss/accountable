# Plan: the Accountable MVP

How we build what `docs/spec.md` describes. Numbers like R5.3 are requirements in the spec, and "criterion 4" is a success criterion in `intent.md`, beside this file.

**The dashboard and pipeline follow design C, "Working day"** (`docs/mockups/c-working-day.html`), described in section 3.6 of the spec. Designs A and B stay in `docs/mockups/` for reference only.

**All eight phases are built.** What is left for a person to check is in `docs/STATUS.md`.

## Files that change

"Started" and "Done" say what phase 1 left for the later phases. All of it is now written.

### Repo root and docs

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Started. Phase 2 adds the `seed` and `clear` commands, and later phases add libraries |
| `pyproject.toml`, `uv.lock` | Started, with FastAPI, uvicorn, pytest and httpx2. Phase 2 adds SQLAlchemy, and phase 7 adds python-multipart |
| `scripts/setup.mjs`, `scripts/dev.mjs` | Done. Install the backend with `uv`, and start both servers, using another port if the usual one is taken |
| `playwright.config.ts` | Started, with Chrome, ports 8001 and 5174, a temporary database path and a fixed date. Phase 2 sets it to run one test at a time |
| `.gitignore` | Done. `data/` is ignored |
| `docs/TECH_STACK.md` | Started. `concurrently` is listed. Add python-multipart and `cmdk` when they go in |
| `docs/STATUS.md` | Updated after each phase. At the end: setup, running, testing, reset, clear and restoring a backup |
| `README.md` | Not changed |

### Backend: `backend/app/`

| File | What it holds |
| --- | --- |
| `main.py` | Started, with the health check. The app, startup (create tables, first seed), error format, `GET /api/health` |
| `security.py` | Refuses requests from other websites |
| `config.py` | Database path, backup folder and the only `today()` and `now()` functions |
| `db.py` | Engine with WAL and foreign keys on, the five tables, indexes and check constraints |
| `schemas.py` | Request and response models, with the validation rules |
| `repositories/` | `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `app_state.py`. All database access |
| `services/organizations.py`, `contacts.py`, `activities.py` | Create, edit, delete, delete counts and timelines |
| `services/deals.py` | Stage changes, probability, close dates, positions and moves |
| `services/dashboard.py` | The four figures, monthly series, funnel, follow-ups and recent activity |
| `rules.py` | Stage probabilities, late deals and expected revenue |
| `services/csv_files.py` | Reading a CSV, with its amounts and dates, and writing the skipped rows |
| `services/importing.py` | Planning each row, the fingerprint and saving |
| `routers/` | `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`, `imports.py` |
| `backup.py` | Dated copies of the database |
| `sample_data.py`, `seed.py` | The sample data, and the seed and clear commands |

Tests go in `backend/tests/`, listed under Proof.

### Frontend: `frontend/`

| File or folder | What it holds |
| --- | --- |
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Done. Setup, the `/api` proxy and Vitest |
| `src/main.tsx`, `src/App.tsx` | Started, with fonts, routes and the not-found page. Add the query client and the record pages |
| `src/sections.ts` | Done. The five sections, with their addresses and icons |
| `src/styles/tokens.css` | Done. Brand colors, type and radii from section 3.7 |
| `src/api/` | A typed client, with one file per resource |
| `src/lib/` | `money.ts`, `dates.ts`, `stages.ts`, `deals.ts` (late and expected revenue), `board.ts` (moving a card, column totals and each stage's share), `followUps.ts` (grouping by week) |
| `src/components/` | Started, with `Layout`, `Page` and `EmptyState`. Add `DataTable`, `Dialog`, `ConfirmDelete`, `RecordPicker`, `Timeline`, `Money`, `Badge` and `ErrorMessage` |
| `src/features/organizations/`, `contacts/`, `deals/` | The list, record page and form for each |
| `src/features/activities/` | The log and edit form |
| `src/features/pipeline/` | Board, column, card with its probability bar, and the summary panel with its share bar |
| `src/features/dashboard/` | Grouped follow-ups, recent activity, the four figures, line chart, bar chart and funnel |
| `src/features/import/` | The three-step import dialog |

### End to end: `e2e/`

One test file per area, listed under Proof, and `helpers/`. The helper that fails a test on a console error, a failed request or a request to the internet is done. Add ones that reset the test database and set the browser's date.

## Order of work

Each phase ends with something that runs and with its own tests passing. A phase doesn't start until the one before it meets its "Done when". `docs/STATUS.md` is updated and the work committed at the end of each.

This differs from the build order in the spec in one way: sample data and backups move from step 7 to phase 2, because every later screen and test needs them.

### Phase 1: Foundations (done)

1. Root scripts, the two projects and the three test runners.
2. `npm run dev` starting both servers together, and stopping both on Ctrl+C.
3. Brand tokens, offline fonts, the sidebar and empty pages for the five sections.

**Done when** a fresh clone runs with `npm install` and `npm run dev`, all five sections open with no console errors, and `npm test` runs one small test in each runner.

### Phase 2: Data and rules (done)

1. Tables, repositories, and the services and API for the four kinds of record.
2. Deal rules: probability, close dates, positions, moves and stage-change entries.
3. Delete counts, unlinking and timelines.
4. Backups, sample data, and the seed and clear commands, with the app stopped and with it running.
5. The end-to-end helpers that reset the database and fix the date.

**Done when** every rule in section 3.3 has a passing test, a new database fills itself, a cleared one stays empty after a restart, and a backup can be put back.

### Phase 3: Lists and forms (done)

1. The shared table, dialog, record picker and delete confirmation, built with Organizations first.
2. Contacts, with the status filter.
3. Deals, with the Late badge.

**Done when** all three can be added, searched, sorted, edited and deleted in the browser, and an empty database looks right on each. The import buttons come in phase 7.

### Phase 4: Record pages and activity (done)

1. The page for each kind of record, with its linked records.
2. Timelines, including the combined one for organizations.
3. Logging, editing, deleting and completing activities and follow-ups.

**Done when** criteria 3 and 5 pass, apart from the dashboard part of 5.

### Phase 5: Pipeline (done)

1. Try the drag-and-drop library first with the real card count, including the shortened Won column.
2. Columns, cards, totals, the share bar, and adding a deal in a column.
3. Moves that show at once, are saved, and are undone if saving fails.
4. Moving cards with the keyboard.

**Done when** criterion 4 passes, dragging feels smooth with 100 cards, and the screen has been compared side by side with design C.

### Phase 6: Dashboard (done)

1. The dashboard endpoint, tested against known figures.
2. Follow-ups grouped by week and ticked off in place, recent activity, the four figures, charts and funnel, laid out as in design C.
3. The empty dashboard.

**Done when** criteria 5 and 6 pass, and the screen has been compared side by side with design C.

### Phase 7: Import (done)

1. Reading files and planning rows, with no screen.
2. The preview, save and template endpoints, with the backup before saving.
3. The dialog, its button on each of the three lists, and the download of skipped rows.

**Done when** criterion 10 passes for all three files.

### Phase 8: Final checks (done)

1. Fill any gaps in the end-to-end tests and run the whole suite from a fresh clone.
2. Review every screen at 1440 by 900 and 1280 by 720 against the brand, and check contrast.
3. Use the app by hand in Chrome, as a salesperson would, going through every action in the intent.
4. Run it with the network off.
5. Finish `docs/STATUS.md`, and follow it word for word on a clean copy.

**Done when** all ten success criteria are met. Your own judgment on criterion 9 is the last step.

## Risks

Most serious first.

| Risk | What could go wrong | What we do about it |
| --- | --- | --- |
| Losing real data | A reset, clear or import overwrites real records | Back up first and stop if the backup fails. Do each change in one transaction. Test a restore, not just the backup. Tests refuse to run against `data/accountable.db` |
| Card order | The board shows only 10 Won cards, so a dropped card could be saved in the wrong place. Quick moves could overlap | Keep the ordering in one tested function on each side. Send moves one at a time. Check the order after a refresh in the end-to-end tests |
| The same rule in two places | Late and expected revenue are worked out in both Python and TypeScript and could drift apart | Both test suites read the same file of example cases |
| Changes made while the app is open | Reset and clear can run while the app is saving, and SQLite allows one writer at a time. An open screen would also keep showing erased records | Wait briefly for the other writer, then say so plainly. Reload the data when the window regains focus. A record that is gone shows "not found" |
| Tests share one database | Two tests running at once would change each other's data, and a reset would break both | Run the end-to-end tests one at a time and reset the data before each file. The restart and 500-record tests start their own copy of the app |
| Import preview differs from what is saved | People stop trusting the import | One planning function for both steps, and the fingerprint check before saving |
| Import dates | A day-first file is read as month-first with no error | The dialog says month comes first, and the preview spells out the month |
| Windows and Linux | Scripts, paths or stopping the servers behave differently. We build on a Mac | Use Node and Python for scripts, with no shell syntax. **Not proven until someone runs it on Windows and Linux** |
| Setup for a non-technical person | Node or `uv` is missing or too old, or another program is using a port | `npm install` checks for `uv` and says how to install it. `npm run dev` uses a free port and prints the address. `docs/STATUS.md` starts with the prerequisites |
| No sign-in | Anyone who can reach the app can read and change everything | Both servers listen only on this computer (`127.0.0.1`) |
| "Today" changes | The app is open past midnight, or a test depends on the date | One `today()` on each side, worked out again when the window regains focus. Tests fix the date in both the backend and the browser, and new entries take their time from the same clock |
| Schema changes later | Real data is left behind by the first change after the MVP | Not solved in the MVP. The first schema change must bring Alembic with it |
| Drag and drop in tests | Tests pass sometimes and fail at other times | Drag with real mouse steps, wait for the save to finish, and allow no automatic retries |
| Library fit | A library may not work with React 19, or may lack something. Radix UI has no searchable select | All the planned libraries list React 19 as supported. Use `cmdk` for the picker. Try drag and drop first in phase 5 |

## Proof

`npm test` runs all three sets and fails if any test fails. Tests use a temporary database and the fixed date 29 December 2026. Each was written in the phase that builds what it covers.

### Backend unit tests: `backend/tests/`

| File | What it proves | Covers |
| --- | --- | --- |
| `test_health.py` | The backend answers | 3.4 |
| `test_organizations.py` | Create, read, edit and delete. A blank name is refused. Deleting unlinks contacts and deals, and the counts shown first match what happens | R3 |
| `test_contacts.py` | The same for contacts. Email and status checks. Deleting removes only the contact's own activities and keeps their deals | R4 |
| `test_deals.py` | Required fields and limits. Stage probabilities. A probability set by hand stays until the stage changes. Won and Lost set the close date to today, and reopening keeps it | R5 |
| `test_deal_moves.py` | Moves to the top, middle and bottom, within and across columns. Positions stay in order with no gaps. Deals reaching Won or Lost by the form go to the top | R6.3, R6.5, R6.8 |
| `test_activities.py` | Log, edit, delete and mark done. Exactly one of contact or deal. Stage entries are written once per stage change, not for a reorder, and can't be edited or deleted | R7 |
| `test_timelines.py` | Newest first. A contact's includes their deals. An organization's covers its current contacts and deals, with no duplicates | R3.3, R7.4 |
| `test_dashboard.py` | Every figure against a small known data set. The first and last day of a month, empty months, the 12-month window, lost deals left out of the funnel, and an empty database | R8 |
| `test_shared_rules.py` | Late and expected revenue, from the shared example cases: yesterday, today, no date, and closed stages | R5.7, R5.9 |
| `test_seed_and_clear.py` | A new database is filled. The sample has the promised mix, with late deals and overdue follow-ups. Clear stays empty after a restart. Answering no changes nothing, and `--yes` skips the question. Both work while the app is running | R9 |
| `test_backup.py` | A backup is complete while the app is running, can be restored, and stops the erase or import if it fails | R9.5, R9.6, R10.9 |
| `test_import_parsing.py` | Encodings, commas and semicolons, amounts, rounding, every accepted date format, `25/12/2026` refused, missing or unknown columns, and the 1,000-row limit | R10.8, 3.9 |
| `test_import_plan.py` | Each matching rule, contacts with no email, repeated names, repeated rows, blank cells, created organizations, and good rows saved when others fail | R10.2 to R10.6 |
| `test_config.py`, `test_security.py` | The real time unless the date is fixed. Requests from other websites and other addresses are refused | 2, 3.2 |
| `test_import_api.py` | The preview saves nothing. What is saved equals the preview. Changed data returns a new preview. A failure partway saves nothing | R10.1, R10.7 |

### Frontend unit tests: `frontend/tests/`

| File | What it proves | Covers |
| --- | --- | --- |
| `layout.test.tsx` | The five sections in order, the open one marked, and the not-found page | R1.1 |
| `money.test.ts`, `dates.test.ts` | Formats, zero, large values and no date, in any time zone | 3.5 |
| `deals.test.ts` | The same shared example cases as the backend | R5.7, R5.9 |
| `follow-ups.test.ts` | Overdue, this week, next week and later: due yesterday, today, Sunday and Monday, and across the new year | R8.5 |
| `board.test.ts` | Moving a card anywhere, column and open totals, each stage's share (including no open deals), and a drop below the last Won card shown | R6.3, R6.4, R6.8 |
| `pipeline.test.tsx` | The card and totals change before the server answers, and go back with a message if saving fails | R6.4, R6.6 |
| `data-table.test.tsx` | Search, three-step sorting, empty values last, no results and clearing the search | R2 |
| `contacts-filter.test.tsx` | Each status with its count, together with search, kept in the URL | R4.3 |
| `forms.test.tsx` | Required fields, messages beside fields, server errors, and probability following the stage | R3.1, R4.1, R5.1, R5.3 |
| `confirm-delete.test.tsx` | The right wording and counts for each kind of record, including one and none | R2.5 |
| `offline.test.tsx` | Loading and saving work with no internet connection | R1.4 |
| `dashboard.test.tsx` | No data: zeros, a message in each chart and "Nothing due". Empty follow-up groups are left out | R1.5, R8 |
| `import-dialog.test.tsx` | The three steps, errors first, and the button turned off when nothing can be imported | R10 |

### End-to-end tests: `e2e/`

Real Chrome against the whole app. Every test also fails on a console error or a failed request it didn't cause on purpose.

| File | What a person does | Criterion |
| --- | --- | --- |
| `start.spec.ts` | Opens the app, lands on a filled dashboard, visits all five sections, and sees the brand fonts with nothing loaded from the internet | 1 |
| `organizations.spec.ts` | Adds, finds, sorts, edits, refreshes and deletes. Reads the counts and checks the contacts and deals are still there. Opens one from its row, follows its links and reads its combined timeline | 2, 3 |
| `contacts.spec.ts` | The same, with each status filter, then opens a contact and follows its links | 2, 3 |
| `deals.spec.ts` | The same, opens a deal and follows its links, and sees a late deal marked in the table | 2, 3, 4 |
| `pipeline.spec.ts` | Drags a card to another column, and to the top, middle and bottom of its own. Checks the totals and share bar at once and order after a refresh. Checks the deals list. Adds a deal in a column. Opens a deal from its card, and sees a late one marked. Moves a card by keyboard. Sees a failed save undone | 4 |
| `activities.spec.ts` | Logs a call with a follow-up on a contact and a deal, edits and deletes one, moves a deal, checks the timelines, and marks a follow-up done | 5 |
| `dashboard.spec.ts` | Compares every figure with the lists. Logs a follow-up, sees it in the right group and ticks it off. Marks a deal won and sees the revenue figure, line, bar and funnel change | 6 |
| `persistence.spec.ts` | Makes changes, restarts the app and finds them. Runs reset, then clear, with the app open, visits every empty screen, and restores a backup | 2 |
| `import.spec.ts` | For each file: downloads the template, imports new, matching and faulty rows, compares the result with the preview, then fixes the skipped rows and imports them | 10 |
| `speed.spec.ts` | With 500 records, each list is usable within one second, and search and sorting respond at once | 9 |
| `screens.spec.ts` | Saves a picture of every screen, filled and empty, at both sizes for review by eye | 7 |

### Checked by a person

Tests can't settle these, so they are done in phase 8 and noted in `docs/STATUS.md`:

- Every action in the intent, by hand in Chrome with the console open (criterion 8).
- Every screen looked at against the brand, and the dashboard and pipeline against design C (criterion 7).
- The app with the network off.
- Setup on Windows and Linux, if a machine is available. If not, `docs/STATUS.md` says it is untested.
- Your own verdict: would you use it in place of your spreadsheets, and show it to others (criterion 9)?
