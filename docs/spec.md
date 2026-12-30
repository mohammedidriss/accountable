# Spec: the Accountable MVP

Source: `docs/intent.md`. Mockups: `docs/mockups/c-working-day.html` is the chosen design for the dashboard and pipeline. The other screens are at https://claude.ai/artifact/PxQCC2fxn2KGZmMYoGCBYs (private to the owner until shared), where the dashboard and pipeline show an earlier design. Technology: `docs/TECH_STACK.md`. Look and feel: the `brand` skill.

## Concerns

Read these first. Each one says what I decided, so the build can go ahead, and what to change if you disagree.

1. **Import dates.** Excel often rewrites dates when it saves a CSV, and `03/04/2026` means March in the US and April in many other countries. Decision: slash dates are read as month/day/year, because the files come from computers set to US dates. `2026-03-12` and `12 Mar 2026` (or `12-Mar-2026`) are accepted too. A day-first file would be read wrongly without an error whenever the day is 12 or less, so the dialog states the order and the preview spells out the month ("4 Mar 2026").
2. **Import matching when names repeat.** Accountable allows two records with the same name, so an imported row can match more than one. Decision: that row is an error, because guessing could overwrite the wrong record.
3. **Import has no undo.** Matching rows overwrite existing values. Decision: the preview shows the old and new value of every change, and an import saves a backup first, the same way reset and clear do. The intent asks for backups only on reset and clear, so this is an addition.
4. **No database migrations yet.** The tables are created from their definitions when the database is new. Now that real records can be imported, the first schema change after the MVP must come with a migration tool (Alembic fits SQLAlchemy), or that data would be stranded.
5. **Fonts and "no internet".** The brand names Google Fonts, but the app has to work offline. Decision: install the fonts as npm packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`) so they ship with the app.
6. **"One documented command" needs a setup step.** Decision: `npm install` also runs `uv sync` (a root `postinstall` script), so setup is `npm install`, then `npm run dev`. Installing Node and `uv` is a documented prerequisite. The first `npm install` needs internet. Running the app afterwards does not.
7. **Two brand color pairings are hard to read.** White on Cerulean is about 4.0:1 and white on Raspberry is about 3.6:1, below the 4.5:1 that small text needs. Decision: badges and buttons with white text use the darkened versions in section 3.7. The exact brand colors are kept for chart marks, dots and other shapes without text on them.
8. **Six stages, five brand colors.** Decision: the four open stages take Sea Green, Marigold, Coral and Cerulean in that order. Won is Midnight. Lost is a muted grey made from Midnight. Raspberry is kept for late, overdue, errors and destructive actions.
9. **Money format.** The brand says money is always shown with its currency. Decision: `$12,400 USD` in tables, cards, tiles and tooltips. Chart axes carry "USD" in the axis title instead of on every tick.
10. **Stage-change entries.** They are created automatically, can't be edited, and are deleted only with their deal. I read "activities can be edited and deleted" as the notes, calls and emails that people log.
11. **"Today" is the computer's local date.** That is right for one person on one computer. When the app moves to Render the server's time zone will matter, so the backend gets "today" from one function. The tests can fix the date through an environment variable.
12. **The pipeline has six columns.** Decision: columns have a minimum width of 178 px, so all six fit at 1440 px. On narrower screens the board scrolls sideways.

## 1. Requirements

Numbers like R3.2 are used in the test plan at the end. "Shall" means the build must do it.

### R1 General

- R1.1 Five sections reachable from a left sidebar: Dashboard, Organizations, Contacts, Deals, Pipeline. The app opens on the Dashboard.
- R1.2 Light mode only, designed for laptop and desktop widths (1280 px and wider). No phone layout.
- R1.3 Every change is saved to the database as it is made. A refresh or a restart shows all earlier changes.
- R1.4 The app works with no internet connection once installed.
- R1.5 Every screen handles an empty database: each shows a short explanation and an add button where it makes sense, and no chart is broken or blank.
- R1.6 No errors in the browser console on any screen.

### R2 Tables (Organizations, Contacts, Deals)

- R2.1 A search box that filters rows as the user types. It matches any text column shown in the table, ignoring case.
- R2.2 Clicking a column heading sorts by it. A second click reverses, a third returns to the default order. The heading shows the direction. Empty values sort last.
- R2.3 An add button opens a form in a dialog. An import button next to it opens the import (R10).
- R2.4 Each row has edit and delete. Clicking the row itself opens the record's page.
- R2.5 Delete opens a confirmation that names the record and says what happens to linked records, with counts (R3.4, R4.4, R5.5).
- R2.6 A "no results" message when the search matches nothing, with a way to clear the search.

### R3 Organizations

- R3.1 Fields: name (required), website, industry, notes.
- R3.2 Table columns: name, industry, website, contacts (count), open deals (count), open pipeline value.
- R3.3 The organization's page shows its details, its contacts and its deals, each as a small table that links to the record, with add buttons that pre-fill the organization. Below them is a combined timeline of the activity on its current contacts and deals (R7.4). Activities can't be logged on the organization itself.
- R3.4 Deleting an organization keeps its contacts and deals and clears their organization. The confirmation says "3 contacts and 2 deals will no longer have an organization."

### R4 Contacts

- R4.1 Fields: name (required), email, phone, job title, organization, status (lead, qualified or customer, default lead).
- R4.2 Table columns: name, organization, job title, email, phone, status.
- R4.3 A status filter above the table: All, Lead, Qualified, Customer, each showing its count. It combines with search.
- R4.4 Deleting a contact deletes the contact's own activities and follow-ups. The deals where they are main contact stay, with no main contact. The confirmation gives both counts.
- R4.5 The contact's page shows their details, their organization (linked), their deals, and a timeline (R7).

### R5 Deals

- R5.1 Fields: name (required), organization, main contact, stage (required, default New), value in whole US dollars (required, 0 or more), probability of close (0 to 100, default from the stage), close date (optional).
- R5.2 Stage probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0.
- R5.3 When a deal's stage changes, from the form or from the pipeline, its probability becomes the new stage's probability, unless the same save also sets a probability by hand. A probability set by hand stays until the stage next changes.
- R5.4 When a deal moves to Won or Lost, its close date is set to today. It can be corrected afterwards. If the deal moves back to an open stage it keeps that date, so it shows as late from the next day until a new one is set.
- R5.5 Deleting a deal deletes its activities and follow-ups, and the confirmation gives the count.
- R5.6 Table columns: name, organization, main contact, stage, value, probability, expected revenue, close date.
- R5.7 A deal is late when its stage is open (New, Qualified, Proposal or Negotiation), it has a close date, and that date is before today. Late deals show a Raspberry "Late" badge and a Raspberry close date in the table, on the pipeline card and on the deal's page. A deal with no close date is never late.
- R5.8 The deal's page shows its details, its organization and contact (linked), and a timeline (R7).
- R5.9 Expected revenue of a deal is value times probability, divided by 100.

### R6 Pipeline

- R6.1 A board with one column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- R6.2 A card shows the deal name, organization, value, close date and probability, and the Late badge when late. Clicking a card opens the deal's page.
- R6.3 Dragging a card to any position in another column changes its stage (R5.3, R5.4). Dragging within a column changes its place. The position is saved and survives a refresh.
- R6.4 Each column header shows its deal count, total value and expected revenue. A summary panel above the board covers open deals only: their total value, expected revenue and count, and each open stage's share of the total value. All of these update the moment a card is dropped, before the server answers.
- R6.5 Each column has an add button that opens the deal form with that stage already chosen. The new deal goes to the bottom of the column, or to the top in Won and Lost (R6.8).
- R6.6 If saving a move fails, the card goes back to where it was and an error message appears.
- R6.7 Dragging works with the keyboard as well as the mouse.
- R6.8 Won and Lost keep growing, so each shows its first 10 cards and a button for the rest, such as "Show 20 more deals". The count and totals in the header always cover every deal. Deals that reach Won or Lost without being dropped in a place go to the top, so the newest are in sight. A card dropped below the last one shown takes the last shown place, so it stays in sight after a refresh.

### R7 Activities and timelines

- R7.1 From a contact or deal, "Log activity" opens a form: type (note, call or email), description (required), when it happened (date and time, default now), and an optional follow-up date.
- R7.2 When a follow-up date is set, the activity can be marked done and not done again.
- R7.3 An activity can be edited and deleted from the timeline. Deleting asks first.
- R7.4 A timeline lists entries newest first by their "when" value. Each entry shows its type icon, description, time, and the follow-up with its status. A contact's timeline also includes the entries of the deals where they are the main contact, labeled with the deal's name. An organization's timeline labels every entry with its contact or deal.
- R7.5 A stage change adds an entry on its own: "Moved from Proposal to Negotiation", on the deal's timeline and in the dashboard's recent activity. This covers Won and Lost, and applies to moves from the pipeline and from the edit form. A drag within one column adds nothing.

### R8 Dashboard

- R8.1 Four figures: revenue won this month, open pipeline value, expected revenue of the open pipeline, and late deals plus overdue follow-ups (two numbers).
- R8.2 A line chart of revenue won per month for the last 12 months, including the current month. A deal counts in the month of its close date.
- R8.3 A bar chart of the number of deals won per month, for the same 12 months.
- R8.4 A funnel of the open pipeline: for each of New, Qualified, Proposal, Negotiation and Won, the total value of deals at that stage or a later stage up to Won. Lost deals are left out, and a short note under the chart says so. With it, a table of each open stage's deal count, value and expected revenue.
- R8.5 A follow-ups panel: every follow-up not marked done, overdue ones first (oldest first, in Raspberry), then upcoming ones by date, grouped as this week (from today to Sunday), next week (Monday to Sunday) and later. Each row has a checkbox to mark it done and a link to its contact or deal.
- R8.6 A recent activity panel: the 10 newest entries across everything, including stage moves, each linking to its record.
- R8.7 Figures update after any change made elsewhere in the app, without a manual refresh of the page.

### R9 Sample data, reset, clear and backup

- R9.1 When the database file is new, it is filled with the sample data (section 3.8).
- R9.2 `npm run seed` asks "This erases all data and restores the sample data. Continue? (y/N)" and only continues on `y`. `--yes` skips the question, for scripts and tests.
- R9.3 `npm run clear` asks "This erases all data and leaves the app empty. Continue? (y/N)" in the same way.
- R9.4 After `clear`, the app starts empty and stays empty across restarts, and no sample data returns.
- R9.5 Before erasing anything, both commands save a dated backup of the database and print where it is. If the backup fails, nothing is erased.
- R9.6 `docs/STATUS.md` gives the steps to put a backup back.
- R9.7 Both commands work while the app is stopped, and also while it's running.

### R10 Import

- R10.1 Organizations, contacts and deals can each be imported from a CSV file. The import dialog offers the template to download, lists its columns, and takes the filled-in file.
- R10.2 A preview comes before anything is saved. It shows how many rows will be added, updated, left unchanged or skipped because of errors, the old and new values for each update, and any organizations that will be created.
- R10.3 A row that matches an existing record updates it (section 3.9). A blank cell keeps the value already there.
- R10.4 A contact with no email is matched by name and organization.
- R10.5 A contact or deal naming an organization that doesn't exist creates it, with just its name.
- R10.6 Rows with errors are skipped and the good rows are imported. Each error gives the row number, the column and what to fix. The skipped rows can be downloaded as a CSV with an added "error" column, to correct and import again.
- R10.7 What is saved is exactly what the preview showed. If the data has changed since, the import stops and shows a new preview.
- R10.8 Deal values are rounded to whole dollars, and the preview shows the rounded value.
- R10.9 A backup is saved before an import (concern 3).

## 2. Design: architecture

```
accountable/
  package.json            npm scripts, workspace: frontend
  pyproject.toml, uv.lock
  backend/
    app/
      main.py             FastAPI app, CORS-free (Vite proxies /api)
      config.py           database path, today() function
      db.py               engine, metadata, table definitions
      schemas.py          Pydantic request and response models
      repositories/       one module per table, SQLAlchemy Core queries
      services/           business rules (stage moves, probability, dashboard)
      routers/            thin HTTP layer, one per resource
      seed.py             first fill, plus the seed and clear CLI
      sample_data.py      the sample data
      security.py         refuses requests from other websites
      backup.py           dated copies of the database
    tests/                pytest
  frontend/
    src/
      api/                typed fetch client, one file per resource
      features/           dashboard, organizations, contacts, deals, pipeline, activities, import
      components/         DataTable, Dialog, ConfirmDelete, Timeline, Money, StageBadge, ...
      lib/                money and date formatting, stage constants
      styles/             brand tokens
    tests/                Vitest
  e2e/                    Playwright Test
  data/                   accountable.db and backups/ (git-ignored)
```

Layers in the backend are routers, then services, then repositories. Routers only translate HTTP. Services hold the rules (probability, close dates, stage-change entries, dashboard figures) and have no HTTP knowledge. Repositories hold all database access. This keeps rules in one place so sign-in, an owner on each row, and ERP modules can be added by adding to a layer instead of rewriting.

### Libraries

| Need | Choice |
| --- | --- |
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table (sorting, filtering) |
| Charts | Recharts for the line and bar charts. The funnel is five plain bars |
| Drag and drop | `@hello-pangea/dnd` |
| Forms and validation | React Hook Form with Zod |
| Dialogs, selects, menus | Radix UI primitives, with `cmdk` for the searchable pickers |
| Icons | lucide-react |
| Styling | Tailwind CSS with brand tokens |
| Backend validation | Pydantic (comes with FastAPI) |
| File uploads | python-multipart (FastAPI needs it for uploads) |
| Reading and writing CSV | Python's own `csv` module |

### Runtime

- `npm run dev` starts uvicorn on port 8100 and Vite on port 5173 together. Vite proxies `/api` to the backend, so the browser talks to one origin. The terminal prints the address to open: `http://localhost:5173`. If another program is using either port, the next free one from 8110 or 5183 is used instead, and the printed address is the right one.
- There is no sign-in, so the backend only answers this computer's own addresses, and refuses requests that a browser says come from another website.
- The database is `data/accountable.db`. The `ACCOUNTABLE_DB` environment variable overrides the path. SQLite runs in WAL mode with foreign keys on.
- On startup the backend creates the tables if they don't exist, and seeds if the database is new (section 3.2).
- Tests use their own database file and ports (backend 8001, frontend 5174) and a fixed date through `ACCOUNTABLE_TODAY`, so they never touch `data/accountable.db`.

## 3. Design: data and behavior

### 3.1 Data model

All ids are UUID strings, so records can move to Postgres on Supabase without renumbering. Every table has `created_at` and `updated_at` (UTC). Money is stored as whole dollars in an integer column. Dates without times (close date, follow-up date) are plain dates. "When it happened" is a UTC timestamp, shown in the computer's time zone.

**organizations**: `id`, `name` (required), `website`, `industry`, `notes`.

**contacts**: `id`, `name` (required), `email`, `phone`, `job_title`, `organization_id` (nullable, foreign key, `ON DELETE SET NULL`), `status` (`lead`, `qualified`, `customer`).

**deals**: `id`, `name` (required), `organization_id` (nullable, `SET NULL`), `contact_id` (nullable, `SET NULL`), `stage`, `value` (integer, 0 or more), `probability` (integer, 0 to 100), `close_date` (nullable), `position` (integer, order within the stage).

**activities**: `id`, `kind` (`note`, `call`, `email`, `stage_change`), `contact_id` (nullable, `CASCADE`), `deal_id` (nullable, `CASCADE`), `description`, `occurred_at`, `follow_up_date` (nullable), `follow_up_done` (boolean), `from_stage` and `to_stage` (set only for `stage_change`). A check constraint requires exactly one of `contact_id` and `deal_id`. Stage-change entries always have a `deal_id`, and their description is built from `from_stage` and `to_stage` when read.

**app_state**: one row, `seeded` (boolean). Used by the clear command (3.2).

Indexes: `deals(stage, position)`, `contacts(organization_id)`, `deals(organization_id)`, `deals(contact_id)`, `activities(contact_id)`, `activities(deal_id)`, `activities(follow_up_date)` where not done.

Delete rules are set in the foreign keys so the database enforces them. The services still count the affected rows first, for the confirmation message.

### 3.2 Startup, seed and clear

- On startup: create tables if missing. If `app_state` has no row, the database is new, so insert the sample data and set `seeded = true`.
- Backups: before a reset, clear or import, copy the database to `backups/accountable-YYYY-MM-DD-HHMMSS.db` beside the database file. The copy uses SQLite's backup function, so it is complete even while the app is running. Backups are never deleted automatically.
- To restore: stop the app, delete `data/accountable.db` and any `accountable.db-wal` and `accountable.db-shm` files beside it, copy the chosen backup to `data/accountable.db`, and start the app.
- `npm run seed`: ask, back up, delete all rows, insert the sample data, set `seeded = true`.
- `npm run clear`: ask, back up, delete all rows, set `seeded = true`. The flag is what stops the sample data coming back, so the database counts as not new.
- Each command erases and refills in one transaction, so an interruption leaves the old data in place.

### 3.3 Business rules (backend services)

- **Create deal**: if no probability is given, use the stage's. If the stage is Won or Lost and no close date is given, use today. Position is the end of the stage's column, or the start for Won and Lost.
- **Update deal**: if the stage changed, set probability to the new stage's unless the request also carries a probability, move the deal to the end of the new column (the start for Won and Lost), set the close date to today if the new stage is Won or Lost and the request carries no close date, and write a `stage_change` activity. A Won or Lost deal can't be saved without a close date, because its revenue would be missing from the dashboard. All in one transaction.
- **Move deal** (`POST /api/deals/{id}/move` with `stage` and `index`): take the deal out of its column, insert it at `index` in the target column, and renumber `position` 0, 1, 2 and so on in the affected columns. If the stage changed, apply the stage-change rules above. If only the order changed, write no activity.
- **Late**: computed with the rule in R5.7. The frontend computes it from the deal's stage and close date and the browser's date, because it needs to change instantly when a card is dropped. The dashboard's late count comes from the backend with the same rule. Both have tests for the same cases.
- **Expected revenue**: `round(value * probability / 100)` per deal, summed from the unrounded values and rounded once. The frontend and backend use the same function, with the same tests.
- **Delete impact**: `GET /api/{resource}/{id}/delete-impact` returns the counts shown in the confirmation (R3.4, R4.4, R5.5). It runs the same queries the delete would.
- **Validation**: names can't be blank, emails must look like emails, value is an integer of 0 or more, probability is an integer from 0 to 100, stage and status must be one of the allowed values. Names don't have to be unique. Errors come back as 422 with a message per field, and the form shows them next to the fields.

### 3.4 API

All paths start with `/api` and return JSON. List endpoints return every record, since there are only a few hundred. Searching, sorting and the status filter happen in the browser, so they stay instant.

| Method and path | Purpose |
| --- | --- |
| `GET /organizations` | List, with contact count, open-deal count and open pipeline value |
| `POST /organizations` | Create |
| `GET /organizations/{id}` | One, with its contacts, deals and combined timeline |
| `PATCH /organizations/{id}` | Update |
| `GET /organizations/{id}/delete-impact` | Counts for the confirmation |
| `DELETE /organizations/{id}` | Delete |
| `GET /contacts`, `POST /contacts` | List (with organization name), create |
| `GET /contacts/{id}` | One, with organization, deals and timeline |
| `PATCH`, `DELETE`, `.../delete-impact` | As above |
| `GET /deals`, `POST /deals` | List (with organization and contact names), create |
| `GET /deals/{id}` | One, with organization, contact and timeline |
| `PATCH`, `DELETE`, `.../delete-impact` | As above |
| `POST /deals/{id}/move` | Stage and position change from the board |
| `POST /activities` | Log an activity on a contact or deal |
| `PATCH /activities/{id}` | Edit, including marking a follow-up done. Not allowed for `stage_change` |
| `DELETE /activities/{id}` | Delete. Not allowed for `stage_change` |
| `GET /import/{resource}/template` | The CSV template, with column headings only |
| `POST /import/{resource}/preview` | Check a file and return the preview and its fingerprint. Saves nothing |
| `POST /import/{resource}` | The same file with the preview's fingerprint. Saves the import, or returns 409 with a new preview if the data has changed |
| `GET /dashboard` | Every figure, chart series, follow-up and recent entry for the dashboard |
| `GET /health` | For the test runner to know the app is up |

`GET /dashboard` returns: the figures (`won_this_month`, `open_value`, `open_deal_count`, `expected_revenue`, `late_deal_count`, `overdue_follow_up_count`), `won_by_month` (12 entries with revenue and deal count, zero-filled), `funnel` (for each stage: deal count, value, expected revenue, and `value_reached`, the value at that stage or further on), `follow_ups` (not done, sorted as in R8.5), and `recent_activity` (10 entries).

### 3.5 Frontend behavior

- **Data**: each list is loaded once with TanStack Query and shared by all screens, so moving between sections is instant. After any change the relevant queries are invalidated and refetched. The dashboard query is invalidated after every change to deals or activities.
- **Pipeline drag**: on drop, the board shows the move at once (new stage, probability, close date and order) on top of the saved deals, so every total changes with it. The move requests go to the server one at a time, in order. If one fails, that move is dropped and an error shows (R6.6). On success the response replaces the cached deal.
- **Forms**: dialogs with the fields in the order in R3 to R7. The first field is focused, Enter submits, Escape closes. A required field is marked, and errors show under the field.
- **Organization and contact pickers** in the deal and contact forms are searchable selects, with a "None" choice.
- **Tables**: a shared `DataTable` component, so search, sorting, row actions and empty states behave the same in all three. Row actions are icon buttons with labels for screen readers.
- **URLs**: `/`, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`. The contacts status filter is kept in the URL (`/contacts?status=lead`). An unknown id shows a "not found" page with a link back to the list.
- **Money and dates**: one `Money` component formats `$12,400 USD`. Dates show as "12 Mar 2026". Timeline times show as "12 Mar 2026, 14:30".

### 3.6 Screens

**Layout.** A fixed sidebar of 232 px on the page background `#F0F4F5`, with the Accountable name at the top and the five sections below. The active section has a filled Sea Green pill with Midnight text. The content area has a page title and the page's main action (such as "Add deal") on one line, then the content in white rounded panels with no outline. There is no border on one edge of any panel and no line across the top of the page. Rows in tables are separated by spacing and a light hover tint, not by lines.

**Dashboard.** Design C, "Working day" (`docs/mockups/c-working-day.html`). It puts what needs doing next first. Two columns: the left one is 440 px, and the right one takes the rest.

- Left: the follow-ups panel, then recent activity.
- Right: one panel with the four figures in a two by two grid, the revenue line chart, the deals-won bar chart, and the funnel with its stage table under it.

Follow-ups are grouped under Overdue, This week, Next week and Later, each with its count, and a group with nothing in it is left out. The Overdue group sits on a pale Raspberry fill, and its rows say how late they are, such as "8 days overdue". Other rows give the date, or "Today" or "Tomorrow". The funnel is a horizontal bar for each stage in its stage color, longest at the top, with the value beside it. Charts have tooltips that show the full figure with currency, light gridlines, no chart border, and a clear message when there is nothing to plot. The line is Sea Green with a soft filled area under it, which is the one gradient on the page. Bars are Cerulean, with the count above each. Late and overdue items use Raspberry.

**Organizations, Contacts, Deals.** The title row, then a panel holding the search box (and the status filter on Contacts) above the table. Stage and status show as colored badges. Late shows as a Raspberry badge next to the stage.

**Detail pages.** A header panel with the record's name, its badges and its fields, and Edit and Delete buttons. Below it, panels for linked records (small tables) and the timeline, with a "Log activity" button on contacts and deals only. A back link to the list sits above the header.

**Import.** A wide dialog with three steps: choose the file (with the template link and column list), check the preview, and see the result. The preview has count tiles for added, updated, unchanged and skipped, then the rows, with errors first. The button states what it will do, such as "Import 42 contacts", and is disabled when no row can be imported.

**Pipeline.** Design C again. A summary panel at the top has the open value, expected revenue and open deal count, and under them a bar split by each open stage's share of the open value, labeled with the stage and its percentage. Below it are the six columns, as white panels holding cards in the page color. Each column header has the stage name as a colored badge, count, total value, expected revenue and an add button. Each card has a thin bar in the stage color, filled to the deal's probability, with the percentage written below it. Cards lift slightly and show a shadow while dragged, and a drop slot is shown in the target column. The Won and Lost columns show their own totals but are not counted in the summary panel.

**Empty states.** Each list shows the section name, one sentence on what it's for, and an add button. The dashboard with no data shows zero for each figure, an empty-state message in each chart, and "Nothing due" in the follow-ups panel. The pipeline shows six empty columns with their add buttons, and the summary panel shows zeros and no share bar.

### 3.7 Visual design (brand)

**Type.** Instrument Sans for headings, body and labels. JetBrains Mono for figures in tables, cards and tiles, and for identifiers. Instrument Serif for a single accent line: the tagline under the app name in the sidebar ("Sales, in one place"). Tabular figures everywhere numbers line up in a column.

**Sizes.** Page title 24 px semibold. Panel title 16 px semibold. Body 14 px. Table text 14 px. Small labels 12 px, never smaller. Dashboard figures 28 px in JetBrains Mono.

**Color tokens.**

| Token | Value | Use |
| --- | --- | --- |
| `midnight` | `#073B4C` | Text, Won stage, dark fills |
| `sea-green` | `#06D6A0` | Primary buttons, active nav, revenue line, New stage |
| `marigold` | `#FFC145` | Secondary accents, Qualified stage |
| `coral` | `#F78C6B` | Third accent, Proposal stage |
| `cerulean` | `#118AB2` | Information, bars, Negotiation stage |
| `raspberry` | `#EF476F` | Chart marks, dots and icons for late and overdue |
| `page` | `#F0F4F5` | Page background |
| `panel` | `#FFFFFF` | Panels and cards |
| `sea-green-text` | about `#047857` | Sea Green used as small text or an icon on white |
| `marigold-text` | about `#8A5A00` | Marigold used as small text on white |
| `cerulean-text` | about `#0B6A89` | Cerulean as small text on white, and as a fill under white text |
| `raspberry-text` | about `#C7254E` | Raspberry as small text on white, and as a fill under white text |
| `muted` | `#4A6A77` | Secondary text (about 5.8:1 on white) |
| `lost` | `#8FA5AD` | Lost stage dot and chart marks |
| `lost-pale` | `#DCE4E7` | Lost badge fill, with Midnight text |

The "about" values are starting points, to be adjusted until each reaches at least 4.5:1 on white.

**Buttons.** Primary: Sea Green fill, Midnight text. Secondary: white fill, Midnight text, soft shadow. Destructive: `raspberry-text` fill, white text. Panels have 16 px rounded corners, cards and inputs 12 px, and none has an outline. Inputs sit on a slightly tinted fill with a visible focus ring in Cerulean.

**Stage badges.** Pill with the stage color fill and the brand's text color for that fill: Midnight on Sea Green, Marigold and Coral. White on Midnight, on `cerulean-text` for Negotiation, and on `raspberry-text` for Late and Overdue. Badges use 13 px semibold in sentence case. Lost uses `lost-pale` with Midnight text.

**Wording.** Plain business English and short labels: "Add deal", "Log activity", "Mark done", "Nothing due". Confirmation text states what will happen: "Delete Northwind Supply? Its 3 contacts and 2 deals will stay, but will no longer have an organization." No exclamation marks.

### 3.8 Sample data

Written in `sample_data.py` with dates set relative to the date the data is created (or to `ACCOUNTABLE_TODAY`), so there are always late deals and overdue follow-ups. Names are made up and industry-neutral.

- **12 organizations** across industries: logistics, healthcare, manufacturing, retail, software, education, construction, finance, food and beverage, energy, professional services, media. Each has a website and a short note.
- **30 contacts**: 9 leads, 8 qualified, 13 customers. Most have an organization. Two or three leads have none. All have a job title, and most have an email and phone.
- **46 deals**:
  - 30 won across the past 12 months, 1 to 4 a month and rising over the year, with values from $4,000 to $95,000 so the line and bars have some shape. Close dates are set inside the month.
  - 4 lost, spread over the past 6 months.
  - 12 open: 3 in New, 3 in Qualified, 3 in Proposal and 3 in Negotiation, with expected close dates from this month to 4 months ahead. Three of them have close dates in the past (late), one has no close date.
  - Probabilities follow the stage, with two set by hand.
- **About 110 activities**: notes, calls and emails across contacts and deals, mostly over the past three months, a stage-change entry for each won and lost deal (on its close date) and several open ones, about 10 follow-ups upcoming over the next two weeks, 4 overdue, and 8 done.

### 3.9 Import

| File | Columns | Needed for a new record | Matches an existing record by |
| --- | --- | --- | --- |
| Organizations | `name`, `website`, `industry`, `notes` | `name` | name |
| Contacts | `name`, `email`, `phone`, `job_title`, `organization`, `status` | `name` | email, or name and organization when the row has no email |
| Deals | `name`, `organization`, `contact_email`, `stage`, `value`, `probability`, `close_date` | `name`, `stage`, `value` | name and organization |

- **Matching** ignores case and spaces at either end. When the organization is part of the match and its cell is blank, the row matches only records with no organization. A row that matches more than one record is an error, and so is a second row in the file for the same record.
- **A row with an email that matches nobody** is a new contact, even if the name is already there.
- **Main contact**: `contact_email` must match exactly one contact already in Accountable, otherwise the row is an error. The dialog suggests importing contacts before deals.
- **Defaults**: a new contact with no status is a lead. A new deal with no probability takes its stage's.
- **Rules**: imported deals go through the same services as the forms, so a stage change sets the probability, sets the close date and adds a timeline entry (section 3.3). A probability or close date in the file wins over the automatic one.
- **Values**: a dollar sign and thousands commas are accepted, and half dollars round up. Dates can be `2026-03-12`, `12 Mar 2026`, `12-Mar-2026` or month/day/year, such as `3/12/2026`, `03/12/2026` or `3/12/26` (two-digit years are 2000 to 2099). A date that doesn't exist in that order, such as `25/12/2026`, is a row error that says month comes first.
- **Files**: UTF-8 (with or without a byte order mark) or Windows-1252, separated by commas or semicolons, up to 1,000 rows. A file with a missing or unknown column heading is refused as a whole, with a message naming the column. So is a file with a double quote that is never closed, with a message naming the row, because it would hide the rows after it.
- **Saving**: the backend works out a plan (add, update, unchanged or error for each row) with one function, used by both the preview and the import. The preview returns a fingerprint of that plan. The import works the plan out again and saves only if the fingerprint is the same. All good rows are saved in one transaction. An organization is created only if a good row needs it, and only once per file.

### 3.10 Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs the frontend packages and runs `uv sync` for the backend |
| `npm run dev` | Starts backend and frontend, prints `http://localhost:5173` |
| `npm test` | Runs Vitest, pytest, then Playwright. Fails if any fails |
| `npm run seed` | Backs up, then resets to the sample data, after a y/N prompt (`--yes` skips it) |
| `npm run clear` | Backs up, then empties the database, after a y/N prompt (`--yes` skips it) |

`docs/STATUS.md` gets the run instructions, including the prerequisites and how to restore a backup. `README.md` is left as it is.

## 4. Test plan

**Backend (pytest)**, against a temporary database: every endpoint's success and error cases, the probability rules (R5.2, R5.3), close date on Won and Lost (R5.4), position renumbering after moves within and across columns, deals reaching Won or Lost going to the top, cascade and unlink rules with their counts, the stage-change entries (written for moves between stages, not for moves within a column), the dashboard figures against known data (including a deal won on the last day of a month, and a late deal on the day before and the day of its close date), seed and clear behavior, the "stays empty after restart" rule, backups (made before erasing, complete, restorable, and nothing erased if one fails), the combined organization timeline, and the import: each matching rule, blank cells, repeated names, bad rows skipped while good ones are saved, created organizations, rounding, every accepted date format and a day-first date being refused, file encodings, and a changed fingerprint.

**Frontend (Vitest)**: money and date formatting, late and expected-revenue functions, the pipeline's optimistic move and rollback, each stage's share of the open value, follow-up grouping by week, table search and sort including empty values, the contact status filter.

**End to end (Playwright with Chrome)**, one test file per section, each also failing on any console error or failed request:

| Criterion | Checked by |
| --- | --- |
| 1: start and land on the dashboard with data | Open `/`, see the four figures, both charts, funnel, follow-ups and recent activity filled |
| 2: add, search, sort, edit, delete, persist | For each of the three tables: add a record, search for it, sort by two columns, edit it, reload and check it stays, delete it and read the confirmation counts. Restart the servers once and check the data again. Run reset and clear and check both results on every screen, then restore a backup by the documented steps |
| 3: status filter, linked records | Filter contacts by each status. Open an organization, contact and deal page, follow the links, and check the organization's combined timeline |
| 4: drag and drop | Drag a card to another column, check stage, probability and totals change at once, reload and check. Drag within a column to the top and to the bottom, reload, check the order. Add a deal from a column. Check a late deal's badge in the table and on its card |
| 5: activities and follow-ups | Log a call with a follow-up on a contact and a deal, check the timeline order, move a deal's stage and check the entry, mark the follow-up done and check the dashboard |
| 6: dashboard matches the data | Compute the expected figures from the API's lists in the test and compare them with the dashboard. Mark a deal won and check the revenue figure, line and bar change |
| 10: import | For each of the three templates: download it, fill it in with new, matching and faulty rows, check the preview, import, and check the records match the preview and blank cells changed nothing. Download the skipped rows, fix them and import again |
| 7, 9: look and feel, speed | Full-page screenshots of every screen at 1440 by 900 and 1280 by 720, saved for review. A check that a list screen is interactive within one second with 500 seeded records |
| 8: end-to-end use by a person | The Playwright tests are the repeatable part. Before calling the MVP done, I also drive it in Chrome by hand, go through every section and action in the intent, look at each screen, and watch the console |

## 5. Build order

1. Repo scaffolding: workspaces, `npm run dev`, health check, tokens, fonts, layout shell, test runners.
2. Database, repositories, services and API for organizations, contacts and deals, with pytest.
3. `DataTable`, dialogs, confirm-delete, and the three table screens with their forms.
4. Detail pages, activities and timelines.
5. Pipeline board, with stage-change rules and optimistic moves.
6. Dashboard endpoint and screen.
7. Seed data, backups, and the `seed` and `clear` commands.
8. CSV import: the plan function and API first, then the dialog.
9. Playwright suites, screenshot review against the brand, the manual end-to-end pass, and `docs/STATUS.md`.
