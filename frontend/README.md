# Queue Manager: frontend

A React + TypeScript single-page app for the queue manager. It covers three jobs:

| Screen | Path | Who uses it | What it does |
|---|---|---|---|
| **Line board** | `/` | Staff at the desk | Shows who's being served, calls the next person (all lines by priority, or one line only), shows every line live, removes someone from the line. Calling and removing need the staff password |
| **Join** | `/join` | Customers (phone or kiosk tablet) | Gets a ticket for a line, then shows your number and your place, updating live until you're called |
| **History** | `/history` | Managers | Served / left counts, recent average wait, wait time per person (chart), full history table with filters, CSV export |

> AI use: this frontend was written with AI assistance, which the assignment allows for frontend code.

## Quick start

Requires Node 22.22 or newer.

```bash
cd frontend
npm install

npm run dev:mock   # runs against an in-browser fake backend, no API needed
npm run dev        # runs against the real API: forwards /api to http://localhost:8000
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server, `/api` forwarded to `DEV_PROXY_TARGET` (default `http://localhost:8000`) |
| `npm run dev:mock` | Dev server with the in-browser mock backend (`.env.mock`). Staff password, if sign-in is on: `staff` |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` / `npm run lint` | TypeScript and oxlint |
| `npm run build` | Production build into `dist/` |
| `npm run build:mock` | Production build that uses the mock (for a demo deploy) |

### Configuration

All settings are environment variables, read at build time (see `.env.example`):

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | `/api` | Base URL of the API, including the `/api` prefix |
| `VITE_USE_MOCK` | `false` | `true` = use the in-browser fake backend |
| `VITE_POLL_INTERVAL_MS` | `3000` | How often live screens refresh |
| `DEV_PROXY_TARGET` | `http://localhost:8000` | Local dev only: where `/api` is forwarded |

**Optional backend features.** The UI only offers what the API implements. Each flag defaults to off; set it to `true` once the matching endpoint exists.

| Variable | Turns on | Needs |
|---|---|---|
| `VITE_FEATURE_STAFF_LOGIN` | Staff sign-in before calling next or removing | `POST /api/auth/login` + bearer token check |
| `VITE_FEATURE_REMOVE` | "Remove from line" button | `DELETE /api/queue/{id}` |
| `VITE_FEATURE_DESK_FILTER` | "Serve from" line picker at the desk | `POST /api/queue/serve` reading `{"priority"}` |
| `VITE_FEATURE_STATS` | Stats from the server | `GET /api/stats` (off = calculated in the browser from the line and history) |
| `VITE_FEATURE_JOIN_BODY` | Join sends a JSON body | `POST /api/queue` with a body model (off = `?name=&priority=` query parameters) |

## Deploying to Vercel

1. In Vercel, choose **Add New → Project** and import the GitHub repo.
2. Set **Root Directory** to `frontend`. Vercel detects Vite; `vercel.json` already holds the build settings and the SPA fallback, so deep links like `/history` work.
3. Pick how the app reaches the API:
   - **Demo before the API is live:** set `VITE_USE_MOCK=true`.
   - **API on another domain (option A):** set `VITE_API_URL=https://your-api.example.com/api`. The FastAPI app then has to allow the Vercel origin in CORS.
   - **Same-origin through Vercel (option B, no CORS):** leave `VITE_API_URL` empty and add this rule **first** in `vercel.json` → `rewrites`:
     ```json
     { "source": "/api/:path*", "destination": "https://your-api.example.com/api/:path*" }
     ```
4. Deploy. Every push to `main` redeploys, and every pull request gets a preview URL.

Environment variables are baked in at build time, so changing one in Vercel requires a redeploy.

## How it's built

```
src/
  api/
    types.ts         the contract: TypeScript mirror of the Pydantic models
    client.ts        QueueApi interface + picks the HTTP or mock implementation
    httpClient.ts    the only file that knows URLs and HTTP verbs
    mockClient.ts    in-memory backend with the same rules (demo + tests)
    errors.ts        ApiError + reading FastAPI's {"detail": ...} errors
    session.ts       the staff token (sessionStorage), shared by the client and the UI
  hooks/
    queries.ts       TanStack Query hooks: every read and write the UI does
    liveUpdates*.ts  the "Live updates" switch (polling on/off)
    staffAuthContext.ts  requireStaff(): run an action as staff, signing in first if needed
    useWaitingSamples.ts
  components/
    auth/            StaffAuthProvider + the sign-in dialog
    board/           ServingDesk, LineColumn, CapacityMeter, WaitingTrend, PriorityTag
    history/         WaitChart
    layout/          AppLayout (nav, live switch, API health dot)
    ui/              Button, Field, Dialog (native <dialog>), ConfirmDialog, StateMessage
  pages/             BoardPage, JoinPage, HistoryPage
  lib/               formatting, line colors, useNow
```

Data flows one way: **page → hook (`queries.ts`) → `api` (`client.ts`) → HTTP or mock**. Components never call `fetch`.

The API this app expects is documented in [`../docs/api-contract.md`](../docs/api-contract.md).

## Design decisions

These are the choices a reviewer is likely to ask about, with the alternative and the reason.

**Vite + React 19 SPA, not Next.js.**
The backend is already a separate FastAPI service, so the frontend doesn't need a server of its own. The screens are internal and live-updating, with no SEO or first-paint concerns that would call for server rendering. A static build is the simplest thing to host: Vercel serves it from its CDN. With Next.js I'd be running a second backend layer for nothing, and its bundled React typically lags behind the latest release. This app is on React 19.3.

**TanStack Query for server state, no Redux or Zustand.**
Almost all the state here is *server* state: the line, history and stats. TanStack Query handles caching, de-duplicating requests (two components reading the line share one request), polling, refetching on window focus, loading and error states, and refreshing after a write. The only client state is the "Live updates" switch (React Context, saved in localStorage) and form inputs (local `useState`). A global store would just be a hand-written cache.

**Polling every 3 s, not WebSockets or SSE.**
Polling is stateless, works through any proxy, and needs nothing extra from FastAPI. It also pauses by itself when the tab is hidden. The cost is up to 3 s of delay and a steady request rate. For a waiting line that's fine: the number on screen changes every few minutes. If it needed to be instant, or to serve many screens, the upgrade is Server-Sent Events: the server pushes "line changed", and the hooks call `invalidateQueries` instead of polling. Components don't change, because they only talk to the hooks.

**An API interface with two implementations (HTTP and mock).**
`QueueApi` is an interface. `httpClient.ts` implements it with `fetch`, and `mockClient.ts` implements it in memory. This let the UI be built and demoed before `API.py` existed. It also isolates the backend: a route rename changes one file. The mock follows the same rules as `Service.py`, and its tests pin those rules down, so they double as an executable version of the API contract.

**Staff sign-in with a token, asked for only when needed.**
Calling next and removing people are staff actions. The board stays visible to everyone (it can hang on a screen in the waiting room), but pressing **Call next** without a session opens a sign-in dialog. After signing in, the action you tried runs. The token from `POST /api/auth/login` lives in `sessionStorage` (this tab only), and the password is never stored. Any 401 clears the token and brings the dialog back, so an expired session recovers without a reload. One `requireStaff(action)` function (`hooks/staffAuthContext.ts`) is the only gate, so adding a new protected action is one line. The full flow is in the API contract.

**"Now serving" comes from history, not from local state.**
After "Call next", the desk shows the newest *served* history entry. With two desks open, or after a reload, every screen agrees on who is being served, because the server is the single source of truth.

**Places in line are computed from the snapshot.**
The backend owns the order. The client only counts: your place = everyone in higher-priority lines + the people ahead of you in your own line. That's the same rule `Service.serve_queue` uses (first non-empty line in priority order).

**Times are epoch seconds on the wire.**
This matches `time.time()` in the backend, avoids SQLite's lack of a datetime type, and leaves formatting and time zones to the browser, where they belong.

**Errors in one place.**
`ApiError` carries the HTTP status and FastAPI's `detail` message. Every failed write shows that message as a toast through one `MutationCache.onError`. Reads retry network failures but not 4xx answers, because asking again won't change those.

**Tailwind CSS v4 with design tokens, and no component library.**
Colors and fonts are defined once in `index.css` (`@theme`). The UI needs only a handful of components, so a library like MUI would add weight and a look to fight. Dialogs use the native `<dialog>` element, which gives focus trapping, Esc to close and an inert background for free.

**Colors carry identity, never meaning alone.**
Each priority line gets a fixed color by its position in the priority list. The palette was checked for color-blind separation and 3:1 contrast. Colors always appear next to text (line name, "Served", "Left the line"), never on their own.

**Accessibility.**
All form fields have labels. "Now serving" and the customer's place are `aria-live`, so screen readers announce changes. Staff can press **N** to call the next person. Keyboard focus is visible, `prefers-reduced-motion` is respected, and the chart has an exact table version (the history table).

## Known gaps and next steps

- **Calculated stats.** Without `GET /api/stats`, totals cover only the most recent 200 history rows, the most the browser fetches.
- **One shared staff password.** That's enough for one team. With several desks or roles, the next step is per-user accounts (or OAuth/OIDC) with roles, and a 403 for a desk that isn't allowed to serve a given line. History is public for now; it could move behind the same sign-in.
- **No rate limiting on `/join`.** A public join form should limit requests per IP to stop someone filling the line up to the capacity limit.
- **Polling, not push.** See the SSE upgrade above.
- **No end-to-end tests.** The next step is a Playwright run of join → call next → history against the mock build.
- **Runtime validation.** Responses are trusted to match `types.ts`. Validating them at the boundary (for example with zod), or generating the types from FastAPI's `/openapi.json` with `openapi-typescript`, would catch contract drift automatically.
