# API contract

The REST API the frontend expects from the FastAPI backend (`API.py`).
The frontend's typed version of this contract lives in
[`frontend/src/api/types.ts`](../frontend/src/api/types.ts), and every call is in
[`frontend/src/api/httpClient.ts`](../frontend/src/api/httpClient.ts). If a route here
changes, only that one file changes.

## Implemented so far

The current `API.py` covers part of this contract. The frontend adapts through feature flags
(see `frontend/README.md`), so these differences don't break it:

| Contract | Current API | Frontend handles it by |
|---|---|---|
| `POST /api/queue/serve` returns 204 when nobody is waiting | Not handled yet | Disabling **Call next** while every line is empty |
| Unknown priority → 422 | Joins the last (lowest-priority) line, and the ticket shows that line | Nothing needed: the Join screen only offers real lines |
| `GET /api/history` returns a `Page` | Returns the latest `limit` rows | Fetching up to 200 rows, then paging and filtering in the browser |
| `GET /api/stats` | Not implemented | Calculating stats from the line and history |
| `POST /api/auth/login`, `DELETE /api/queue/{id}`, serve `{"priority"}` | Not implemented | Hiding staff sign-in, "Remove from line" and the "Serve from" picker |

## Conventions

- Base path: `/api`. Example: `GET /api/queue`.
- JSON in, JSON out. Field names in `snake_case`, the same as the Pydantic models.
- **Times are Unix epoch seconds** (a float), exactly what `time.time()` returns. This
  avoids SQLite's missing datetime type and leaves timezones to the browser.
- Errors use FastAPI's default shape, which the frontend shows to the user as-is:
  `{"detail": "The line is full (1000 people). Try again later."}`.
  Validation errors (422) use FastAPI's list form, which the frontend also reads.

| Status | When |
|---|---|
| 200 / 201 | Success |
| 204 | Nobody waiting when calling next |
| 401 | Staff-only action without a valid token, or wrong password at login |
| 404 | Ticket not found (already served or removed) |
| 409 | The line is full (`max_capacity` reached) |
| 422 | Missing name, unknown priority line, bad query parameters |

## Endpoints

| Method | Path | Body | Returns | Maps to |
|---|---|---|---|---|
| GET | `/api/health` | | `Health` | |
| GET | `/api/settings` | | `Settings` | `Service.priority_list`, `max_capacity` |
| POST | `/api/auth/login` | `LoginRequest` | `LoginResponse` or `401` | Staff sign-in |
| GET | `/api/queue` | | `QueueSnapshot` | `Service.show_line`, returning data instead of printing |
| POST | `/api/queue` | `JoinRequest` | `201 JoinResponse` | `Service.add_queue` |
| POST | `/api/queue/serve` 🔒 | `ServeRequest` | `200 HistoryEntry` or `204` | `Service.serve_queue` |
| DELETE | `/api/queue/{ticket_id}` 🔒 | | `200 HistoryEntry` (outcome `abandoned`) | Future requirement: someone leaves the line |
| GET | `/api/history?limit=50&offset=0&outcome=served` | | `Page<HistoryEntry>`, newest first | `HistoryRepo.get_n_latest` |
| GET | `/api/stats` | | `Stats` | `measurement.average_of_n` |

`limit` is capped at 200. `outcome` is optional: `served` or `abandoned`.

🔒 = staff only. Send `Authorization: Bearer <token>`, using the token from `/api/auth/login`.
Everything else is public, so customers can join without signing in.

## Staff authentication

Not every user can serve, so calling the next person and removing someone require a staff session.

1. Staff sign in once: `POST /api/auth/login` with `{"password": "..."}`.
   It returns `{"token": "...", "expires_at": 1797816577.0}`, or 401 for a wrong password.
2. The frontend sends `Authorization: Bearer <token>` with every request. It keeps the token in
   `sessionStorage`, so it lasts for the browser tab only. The password itself is never stored.
3. Protected routes check the token. A missing, unknown or expired token gets **401**. The
   frontend then forgets the token, asks for the password and retries the action.

Design notes:

- **Why a token, not the password on every request:** the password crosses the network once.
  Tokens can expire (shift length, for example 8 h) and can be revoked without changing the
  password.
- **Where the password lives:** in an environment variable on the server, never in the repo.
  Ideally store it hashed and compare with a constant-time check.
- **Token options:** a random token kept server-side (a dict, or a table if it must survive
  restarts and multiple workers), or a signed token such as a JWT that needs no storage but is
  harder to revoke.
- **Brute force:** limit login attempts, per IP for example.
- **HTTPS is required:** Vercel and the usual API hosts provide it.
- **401 vs 403:** 401 means "who are you?" (no valid token). If roles come later, for example
  a desk allowed to serve only the online line, a valid token without permission gets 403.
- **Customers leaving on their own** (future requirement): this can't be protected by the staff
  password. Instead, `POST /api/queue` would return a per-ticket secret, and only its holder can
  cancel that ticket. Otherwise anyone could remove anyone by guessing ticket ids.

## Models

```jsonc
// Health
{ "status": "ok", "version": "0.1.0" }

// LoginRequest / LoginResponse
{ "password": "..." }
{ "token": "9f1c...", "expires_at": 1797816577.0 }   // expires_at may be null

// Settings: priorities are ordered, index 0 is served first
{ "priorities": ["online", "real"], "max_capacity": 1000 }

// Ticket: someone waiting
{ "id": 27, "name": "Noa Levi", "priority": "online", "joined_at": 1797787777.27 }

// QueueSnapshot: lines in priority order, tickets first-in-line first
{
  "lines": [
    { "priority": "online", "tickets": [ /* Ticket, ... */ ] },
    { "priority": "real",   "tickets": [ /* Ticket, ... */ ] }
  ],
  "waiting": 8,
  "capacity": 1000
}

// JoinRequest
{ "name": "Noa Levi", "priority": "online" }

// JoinResponse
{
  "ticket": { /* Ticket */ },
  "position": 3,                  // 1-based place across ALL lines (higher-priority lines count first)
  "average_wait_seconds": 257.4   // average of the last N served; null when there is no history yet
}

// ServeRequest: priority is optional. Set = a desk that serves only that line.
{ "priority": "online" }

// HistoryEntry: a finished visit
{
  "id": 27,
  "name": "Noa Levi",
  "priority": "online",           // may be null for old rows
  "joined_at": 1797787777.27,
  "ended_at": 1797788034.67,
  "outcome": "served",            // "served" | "abandoned"
  "wait_seconds": 257.4
}

// Page<T>
{ "items": [ /* T, ... */ ], "total": 26, "limit": 50, "offset": 0 }

// Stats
{
  "waiting": 8,
  "capacity": 1000,
  "served_total": 23,
  "abandoned_total": 3,
  "average_wait_seconds": 257.4,  // last `window` served, all lines
  "window": 10,
  "lines": [
    { "priority": "online", "waiting": 3, "average_wait_seconds": 259.0 },
    { "priority": "real",   "waiting": 5, "average_wait_seconds": 240.0 }
  ]
}
```

## Rules the frontend relies on

These are also the rules the in-browser mock follows. Its tests
(`frontend/src/api/mockClient.test.ts`) are a runnable version of this list.

1. Calling next takes the first person in the highest-priority line that isn't empty.
   Inside a line, first come, first served.
2. With `priority` set, calling next only looks at that line.
3. Joining fails with 409 once `waiting >= max_capacity`.
4. A served or removed person moves to history with `wait_seconds = ended_at - joined_at`.
5. The average wait counts **served** visits only. People who left the line would make the
   average look shorter than it really is.
6. Ticket ids never repeat, including after a backend restart. The frontend uses them as
   keys and as the number shown to customers.
7. Calling next and removing someone return 401 unless the request carries a valid staff token.

## Hosting the backend: what this contract assumes

- **The data has to outlive a restart.** SQLite files need a persistent disk. Serverless
  platforms like Vercel Functions don't keep a writable disk between requests, so either run
  the API on a host with a volume (Railway or Fly.io, for example) or move storage to a hosted
  database.
- **State lives in one place.** `Service` keeps `counter` and `serial_id` in memory. That only
  works with a single process. With more than one worker or instance, read them from the
  database instead.
- **CORS:** if the frontend calls the API on another domain (`VITE_API_URL`), the API must allow
  the frontend's origin. Or use the Vercel rewrite described in `frontend/README.md`, which makes
  the calls same-origin, so no CORS is needed.
