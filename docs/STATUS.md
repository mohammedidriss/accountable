Phase 1 of `docs/plan.md` is done: the app starts, and its five sections open but are empty. There is no data yet.

## Running it

You need Node.js 24 or later, [uv](https://docs.astral.sh/uv/getting-started/installation/) and, for the tests, Google Chrome.

1. `npm install` (needs internet, the first time only)
2. `npm run dev`, then open the address it prints, usually http://localhost:5173

Press Ctrl+C to stop it. If another program is using a port, Accountable picks a free one, so go by the printed address.

`npm test` runs every test. It can run while the app is open.

## Done

- Planning: `docs/intent.md`, `docs/spec.md`, `docs/plan.md`, and `docs/mockups/`. We're building design C, `c-working-day.html`
- Phase 1: the frontend, the backend, the start command, the brand's colors and offline fonts, the sidebar, and the three test runners

`npm run seed` and `npm run clear` come in phase 2. Only tried on a Mac so far, not on Windows or Linux.

Next: phase 2, data and rules.
