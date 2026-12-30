The MVP is built. The dashboard, organizations, contacts, deals, pipeline, activities and CSV import all work.

## Setting up

You need Node.js 24 or later, [uv](https://docs.astral.sh/uv/getting-started/installation/) and, for the tests, Google Chrome.

`npm install` (needs internet, the first time only)

## Running it

`npm run dev`, then open the address it prints, usually http://localhost:5173

Press Ctrl+C to stop it. If another program is using a port, Accountable picks a free one, so go by the printed address. The first start fills the app with sample data.

## Your data

Everything is in `data/accountable.db`. Git ignores the `data` folder.

| To do this | Run |
| --- | --- |
| Erase everything and bring back the sample data | `npm run seed` |
| Erase everything and start empty | `npm run clear` |

Both ask first, and save a backup in `data/backups` before erasing. They work while the app is open: refresh the page to see the change. Add `-- --yes` to skip the question. An import saves a backup too.

To put a backup back:

1. Stop the app with Ctrl+C.
2. In the `data` folder, delete `accountable.db`, and `accountable.db-wal` and `accountable.db-shm` if they are there.
3. Copy the backup you want from `data/backups` into `data`, and rename the copy `accountable.db`.
4. Start the app with `npm run dev`.

This replaces what is there now. To keep that as well, run `npm run seed` first, which backs it up.

## Importing

Organizations, Contacts and Deals each have an Import button, with a CSV template to download. Import contacts before deals, because a deal's main contact has to be in the app already. You see what every row will do before anything is saved.

## Testing

`npm test` runs every test and takes about two minutes. It can run while the app is open, and uses its own database. To run one set: `npm run test:frontend`, `npm run test:backend` or `npm run test:e2e`.

The browser tests save a picture of every screen in `test-results/screens`.

## Reviewing

Every change is reviewed against `docs/REVIEW.md` before it merges.

### Review of the MVP, 30 December 2026

Commit `05ff8fc`: the code under `backend/app` and `frontend/src`, apart from the sample data, the styles and three small display files. Each finding was reproduced or checked against the code.

| | Level | Where | What goes wrong | Status |
| --- | --- | --- | --- | --- |
| 1 | Important | `frontend/src/api/queryClient.ts` | If the computer loses its internet connection while the app is open, lists stop loading and saves wait until it is back, although everything runs on this computer (R1.4) | Fixed |
| 2 | Important | `backend/app/main.py` | The backend answers any website. A page open in the same browser could import records into Accountable without being seen, or read them by pointing its own address at this computer | Fixed |
| 3 | Important | `backend/app/services/csv_files.py` | A quote that is never closed in a CSV swallows every row after it into one cell. The preview counts one good row, and the others are lost without an error (R10.6) | Fixed |
| 4 | Important | `frontend/src/features/pipeline/useBoard.ts` | When two cards are moved quickly and the first can't be saved, it jumps back with no message (R6.6) | Fixed |
| 5 | Minor | `backend/app/services/deals.py` | The close date of a won deal can be blanked, and its revenue then disappears from the dashboard | Fixed |
| 6 | Minor | `backend/app/services/csv_files.py` | An amount of 29 digits or more in a CSV stops the whole file with "Accountable is not responding" | Fixed |
| 7 | Minor | `frontend/src/components/FormDialog.tsx` | Logging an activity on a record that has just been deleted does nothing and says nothing, because the message is for a field the form doesn't show | Fixed |
| 8 | Minor | `backend/tests/test_import_api.py` | No test proves that an import that fails partway saves nothing | Fixed |
| 9 | Nit | `backend/app/config.py` | `now()` reads the date and the time separately, so an entry logged exactly at midnight can be a day out | Fixed |
| 10 | Nit | `docs/spec.md` | Says the sample data is in `seed.py`. It is in `sample_data.py` | Fixed |

After the fixes, all 288 tests pass: 179 backend, 76 frontend and 33 in Chrome. The offline and other-website fixes were also checked in the running app.

The review was done by the same agent that built the MVP, so a second reviewer may see things it missed. It did not cover Windows and Linux, how the app looks, or every test file line by line.

## Still to check

- **By a person**: use the app as a salesperson would, with the browser console open, and judge the look against the brand. The tests cover every action, but not whether it feels right.
- **Windows and Linux**: only tried on a Mac so far.
- **Form focus**: when a form opens, the Close button has the focus, not the first field, so you have to click or press Tab before typing. The original design meant the first field to have it.
