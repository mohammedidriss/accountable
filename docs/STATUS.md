The MVP is built: all eight phases of `docs/plan.md`. The dashboard, organizations, contacts, deals, pipeline, activities and CSV import all work.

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

Every change is reviewed against `docs/REVIEW.md` before it merges. The MVP has not been reviewed yet.

## Still to check

- **By a person**: use the app as a salesperson would, with the browser console open, and judge the look against the brand (success criteria 7 to 9 in `docs/intent.md`). The tests cover every action, but not whether it feels right.
- **Windows and Linux**: only tried on a Mac so far.
