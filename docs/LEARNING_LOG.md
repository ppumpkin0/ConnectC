# Campus Finder: Learning Log

Study guide for the presentation. Each section explains *what* a part does, *why* it's built that way,
*how* data flows through it, which requirements it meets, and a likely professor question.

---

## Glossary (read first)
- **Client / server:** the client is the React app running in the browser. The server is the Express app that talks to the database.
- **REST API:** URLs the client calls with HTTP methods (GET = read, POST = create, PUT = update, DELETE = delete) that send and receive JSON.
- **Middleware:** a function Express runs *before* the route handler, e.g. "is this user logged in?" It can stop the request early.
- **Session:** how the server remembers who is logged in. The browser holds only a random ID in a cookie; the real data lives in the server's `sessions` table.
- **Hashing:** a one-way scramble. We store the password's hash, never the password.
- **Parameterized query:** SQL with `?` placeholders. Values are sent separately, so user input can't rewrite the SQL (prevents SQL injection).
- **Foreign key (FK):** a column that must match a row in another table, so the database prevents orphaned data.
- **Transaction:** a group of SQL statements that all succeed or all roll back together.
- **CORS:** a browser rule that blocks one origin (e.g. `:5173`) from calling another (`:3001`) unless allowed. We avoid it with a proxy.
- **Workspace (npm):** one repo containing several packages (`client`, `server`) installed with one `npm install`.

---

## Step 2: Project skeleton (11/23/2026)

### Data flow (applies to every feature)
```
Browser → React page → api.js fetch('/api/...') → [dev: Vite proxy] → Express app.js
       → session middleware → (auth/role middleware) → route handler → pool.query(SQL, [params])
       → MySQL → JSON response → React updates the page
```

### Root files
| File | What | Why |
|---|---|---|
| `.gitignore` | Keeps `node_modules`, `.env`, and builds out of git | Secrets never reach GitHub (SC#9, SC#10) |
| `.env.example` | Template of every config variable | Same code runs anywhere; only config changes (TR#1) |
| `package.json` | npm workspaces + `dev`/`test`/`db:*` scripts | One install, one command to run everything. `overrides` forces a patched `mysql2` (security fix) |

**Professor Q:** *Where are your DB credentials?* → In `.env`, which git ignores. Only `.env.example` with placeholders is committed.

### Server
| File | What | Why / requirement |
|---|---|---|
| `server/src/config.js` | Reads `.env` once; fails fast if a variable is missing | One place for config. Never prints secret values (SC#10) |
| `server/src/db/pool.js` | Shared MySQL connection pool | Reusing connections is faster. `utf8mb4` (OR#2), UTC (`timezone: 'Z'`, OR#9) |
| `server/src/app.js` | Builds the Express app: JSON parsing, sessions, routes, error handler | Exported *without* `listen()` so tests can use it. Sessions: httpOnly cookie, 30-min **rolling** idle timeout (SC#5), stored in MySQL |
| `server/src/index.js` | Starts the server on `PORT` | Kept separate from `app.js` for testability |
| `server/src/middleware/errorHandler.js` | Turns any error into safe JSON; `HttpError` for intentional errors | Users never see stack traces or SQL (SC#10). Field-level `errors` for forms (FR-027, FR-036) |
| `server/src/utils/password.js` | Argon2id hash/verify + 15–128 length rule | SC#2 parameters (19 MiB, t=2, p=1); SC#3 length |
| `server/db/run-sql.js` | Runs a `.sql` file using `.env` settings | Works on Windows without the `mysql` CLI. `multipleStatements` is enabled **only** in this admin script |
| `server/db/hash-password.js` | Prints an Argon2id hash for seed data | Plain SQL can't run Argon2 |

**Alternatives rejected**
- *ORM (Sequelize/Prisma):* hides the SQL; we want to show and explain every query.
- *JWT in localStorage:* readable by any injected script, and hard to revoke. Server sessions can be destroyed instantly (logout, delete account).
- *bcrypt:* fine, but the SRS (SC#2) specifies Argon2id.

**Professor Q:** *How do you stop SQL injection?* → Every query uses `?` placeholders through `mysql2`, so values are never pasted into the SQL text (SC#8).
**Professor Q:** *What does "rolling: true" do?* → Each request resets the cookie's 30-minute timer, so the session only expires after 30 minutes of *inactivity* (SC#5).

### Database: `server/db/schema.sql`
- Tables: `users`, `email_tokens`, `organizations`, `org_representatives`, `user_clubs`, `posts`, `events`, `audit_logs` (plus `sessions`, auto-created).
- **Org rep is a relationship, not a role.** `org_representatives(user_id, org_id)` lets someone edit only *their* orgs.
- **Composite primary keys** on `org_representatives` and `user_clubs` stop duplicate pairs at the DB level.
- **FK delete rules:** `CASCADE` when the child row is meaningless without its parent (a user's tokens and personal posts). `SET NULL` when shared content should survive (an org's `created_by`, an event's `creator_id`), per SYS#3.
- **Soft delete for events:** cancel sets `status='cancelled'` instead of deleting, so the detail page can show "Cancelled" (FR-035).
- **Tokens are stored hashed** (SHA-256), so a leaked DB doesn't leak working verification links (SC#6).
- **Indexes** match the main queries: `(status, name)` for the A–Z directory, `(status, starts_at)` for upcoming events, `created_at` for the newest-first feed.

**Professor Q:** *Why does `audit_logs.actor_id` have no foreign key?* → Audit records must survive even if the user deletes their account (SYS#4).

### Seed data: `server/db/seed.sql`
4 users (admin, rep, 2 students) sharing the demo password `towson-demo-password`, 15 approved orgs plus 2 pending, sample posts, and upcoming events.
Event times use `UTC_TIMESTAMP() + INTERVAL n DAY`, so they're always in the future on demo day.
Contact emails use the reserved `.example` domain so nobody real gets emailed.

### Client
| File | What | Why |
|---|---|---|
| `vite.config.js` | Proxies `/api` to Express on :3001 | Browser sees one origin, so there's no CORS, and cookies behave like production |
| `src/main.jsx` | Mounts React and loads CSS in order | Tokens, then base, then layout |
| `src/App.jsx` | The route table | Each URL maps to a page; all pages share `Layout` |
| `src/components/Layout.jsx` | Header, main nav, content, footer | SRS §3.1 nav (Feed, Events, Organizations, Sports, Following); footer links (OR#4); emergency notice (SR#1); skip link (SQ#1) |
| `src/api.js` | fetch wrapper | One place for JSON, cookies, errors. Network failure gives an honest message (TR#2) |
| `src/styles/variables.css` | Design tokens (colors, spacing, fonts) | Contrast ratios documented (SQ#1). `rem` units scale at 200% zoom (SQ#2) |
| `src/styles/base.css` | Reset, buttons, forms, alerts, focus ring | Visible keyboard focus (SQ#1). 44px touch targets |
| `src/styles/layout.css` | Page shell with Flexbox | Mobile-first: bottom nav on phones, top nav ≥768px (SRS §3.1, SQ#2) |

**Professor Q:** *Did you use a template or CSS framework?* → No. Every rule is in `client/src/styles/*.css`, written by us. `package.json` has no UI libraries. React is a JavaScript library for building the UI; it ships no visual design.

### Tests
`server/tests/globalSetup.js` rebuilds `campus_finder_test` before every run, so results are repeatable and demo data is never touched. `health.test.js` has 1 happy-path and 1 rejection test (SQ#5).

---

## Sprint 1, Feature 1: Auth (FR-001 to FR-006). Owner: Ayodeji

### Endpoints
| Method | Path | Who | FR |
|---|---|---|---|
| POST | `/api/auth/register` | Anyone | FR-001, FR-002, FR-003 |
| POST | `/api/auth/verify` | Anyone with the link | FR-003, SC#6 |
| POST | `/api/auth/login` | Anyone | FR-004, FR-005, SC#5 |
| POST | `/api/auth/logout` | Signed in | FR-006 |
| GET | `/api/auth/me` | Anyone (returns the user or `null`) | — |

### Flow: register → verify → login
1. **Register:** React posts `{displayName, email, password}`. The server validates (Towson email, 15–128-char password), checks for a duplicate email, hashes the password with Argon2id, and in **one transaction** inserts a `pending` user plus a verification token. It stores only the **SHA-256 of the token**.
2. **"Email":** `utils/mailer.js` prints the link to the server terminal (prototype mode). It's swappable for a real provider by changing one file.
3. **Verify:** the `/verify?token=…` page POSTs the token. The server finds an unused, unexpired matching hash, locks it (`FOR UPDATE`), marks it used, and sets the user `active`.
4. **Login:** the server compares the password with the hash. On success it **regenerates the session ID** (prevents session fixation) and stores `userId` in the session. The browser gets only an httpOnly cookie.
5. **Every protected request:** `requireAuth` reloads the user from the DB and checks `status = 'active'`. A deleted or suspended account is locked out immediately, even in other browsers (SC#4, SC#5).

### Files
| File | What | Why / requirement |
|---|---|---|
| `server/src/routes/auth.js` | The five auth endpoints | FR-001–006 |
| `server/src/middleware/auth.js` | `requireAuth`, `optionalAuth`, `requireRole`, `publicUser` | SC#4: server-side checks. `publicUser` never includes `password_hash` (SC#10) |
| `server/src/utils/validate.js` | Field validation and the Towson email regex | FR-002, field-level errors (FR-027/036 pattern) |
| `server/src/utils/mailer.js` | Prototype email: prints the link to the console | FR-003 tradeoff (see below). Never prints in production |
| `server/src/utils/audit.js` | Writes `audit_logs` rows | SYS#4: login success and failure |
| `client/src/context/AuthContext.jsx` | Shares the logged-in user with every page | The cookie is httpOnly, so React asks `/auth/me` |
| `client/src/components/FormField.jsx` | Label + input + hint + error | SQ#1: `aria-invalid`, `aria-describedby` |
| `client/src/components/ProtectedRoute.jsx` | Sends anonymous users to /login | UX only; the real check is on the server |
| `client/src/pages/Register.jsx`, `Login.jsx`, `Verify.jsx` | The three pages | FR-001–005 |

### Security decisions worth explaining
- **Same error for a wrong email or a wrong password (FR-005).** For an unknown email we still run Argon2 against a dummy hash, so the *response time* doesn't reveal which emails exist either.
- **Verification uses POST, not GET.** Email scanners auto-"click" GET links and would burn the single-use token.
- **Tokens: 256 random bits, stored hashed, single use, 24h expiry** (SC#6).
- **`regenerate()` at login** gives a new session ID, so a session ID planted before login is useless.
- **Prototype email tradeoff:** printing links to the terminal avoids needing an email provider (TBD-02) for the demo. It's not production-safe, because anyone reading the logs could activate accounts. That's why it's disabled when `NODE_ENV=production`.

### Bugs found while testing (good presentation material)
1. **Timestamps weren't UTC.** `timezone: 'Z'` in mysql2 only affects how the *driver* converts dates. MySQL's `CURRENT_TIMESTAMP` still used the Mac's Eastern time. Fix: `SET time_zone = '+00:00'` on every pool connection. A test now checks `createdAt` is within 2 minutes of the real UTC time (OR#9).
2. **Resetting the DB broke logins.** The session library creates its `sessions` table only at server startup, so `npm run db:schema` (which drops the DB) left it missing. Fix: define `sessions` in `schema.sql`.

**Professor Q:** *Why not tell users "no account with that email"?* → FR-005. It would let attackers check which Towson emails have accounts. (Registration does say "already exists", because FR-002 requires it. That's a documented tradeoff.)
**Professor Q:** *If I delete my account in one browser, am I still logged in on my phone?* → No. `requireAuth` checks the database on every request, so the other session gets 401 immediately.

---

## Shared building blocks (used by every feature below)
| File | What | Why |
|---|---|---|
| `server/src/utils/permissions.js` | `canManageOrg`, `canEditPostSync`, `canEditEventSync`, `getRepOrgIds` | **One place** for the ownership rules (SC#4). The API check and the `canEdit` flag that shows or hides buttons use the same function, so they can't disagree |
| `server/src/utils/constants.js` | Category lists, `PAGE_SIZE = 50` | The server owns the lists; React loads them from `/…/categories`. PR#4 page size |
| `server/src/utils/validate.js` | `parsePage`, `escapeLike`, `optionalId`, field checks | Pagination (PR#4). `escapeLike` stops `%`/`_` in a search acting as wildcards |
| `client/src/components/ConfirmDialog.jsx` | Hand-built confirmation on the native `<dialog>` | SR#2. `showModal()` keeps keyboard focus inside the dialog and closes on Escape (SQ#1). Not `window.confirm`, not a library |
| `client/src/utils/format.js` | Show UTC times as `MM/DD/YYYY, h:mm AM` in America/New_York | OR#9, using the browser's built-in `Intl.DateTimeFormat` (handles daylight saving) |
| `client/src/styles/pages.css` | Cards, filters, badges, detail pages | Hand-written Grid/Flexbox, mobile-first (SQ#2) |

**Pattern: "show the button" vs. "allow the action".** The API returns `canEdit: true/false` so React knows whether to *show* Edit/Delete. That's only for convenience. Every PUT/DELETE re-checks permissions on the server and returns 403 if the user isn't allowed, even if someone calls the API directly with curl (SC#4, FR-018, FR-037).

---

## Sprint 1, Feature 2: Profile (FR-008 to FR-010). Owner: Ayodeji
| Method | Path | Who | FR |
|---|---|---|---|
| GET | `/api/users/me` | Signed in | FR-008 (also returns the orgs you manage and your listing requests) |
| PUT | `/api/users/me` | Signed in | FR-009 |
| DELETE | `/api/users/me` | Signed in + password | FR-010 |

- **Update = one transaction (SR#3):** update the user row, delete the old clubs, insert the new clubs. If any step fails, nothing changes.
- **Delete:** requires re-entering the password (protects against someone at an unlocked laptop). The schema's foreign keys do the cleanup: tokens, clubs, rep links, and personal posts are **CASCADE**-deleted, while orgs they requested and events they created are kept with the creator set to NULL (SYS#3). Other logged-in browsers lose access immediately because `requireAuth` can't find the user anymore (SC#5).
- **Page:** `client/src/pages/Profile.jsx`. View mode, edit mode (club checkboxes), "Organizations I manage", "My listing requests" with status badges, and a red "Delete account" section that uses ConfirmDialog.

**Bug found in browser testing:** after deleting, the app went to `/login` instead of home. React Router runs navigations as low-priority *transitions*, so clearing the user re-rendered `ProtectedRoute` first, and it redirected. Fix: a full page load (`window.location.replace('/')`), which also wipes the deleted user's data from memory.

**Professor Q:** *What happens to an org's events if the person who created them deletes their account?* → They stay. `events.creator_id` is `ON DELETE SET NULL`, so the event remains, organized by the org (SYS#3: shared org content is unlinked, not deleted).

---

## Sprint 1, Feature 3: Organization directory (FR-012 to FR-015, FR-017 to FR-020). Owner: Evan
| Method | Path | Who | FR |
|---|---|---|---|
| GET | `/api/orgs?q=&category=&page=` | Anyone | FR-012, 013, 020, PR#4 |
| GET | `/api/orgs/categories` | Anyone | FR-013 |
| GET | `/api/orgs/:id` | Anyone (pending: admin or requester only) | FR-014 |
| POST | `/api/orgs` | Signed in | FR-015 (creates `pending`) |
| PUT | `/api/orgs/:id` | Rep of that org or admin | FR-017, 018 |
| DELETE | `/api/orgs/:id` | Rep of that org or admin | FR-019, 018 |

- **Search SQL:** `WHERE status='approved' AND (name LIKE ? OR category LIKE ? OR description LIKE ?) ORDER BY name LIMIT 50 OFFSET ?`. The WHERE clause is built from pieces, but **values always go in the params array**, never into the SQL string (SC#8).
- **Filters live in the URL** (`/orgs?q=chess&category=Arts`), so results can be bookmarked and the Back button works.
- **Pages:** `OrgDirectory.jsx` (search, filter, card grid, pagination), `OrgDetail.jsx` (details plus the org's upcoming events and recent posts; Edit/Delete only for reps and admins), `OrgForm.jsx` (one form for both "request" and "edit").
- **Route order matters:** `/categories` is declared before `/:id`, otherwise Express would treat "categories" as an id.

**Professor Q:** *How do you stop a student from editing an org they don't run?* → `PUT /api/orgs/:id` calls `canManageOrg(user, id)`, which checks `org_representatives` for that exact user+org pair (or admin). Otherwise it returns 403 and changes nothing. A test proves it (`orgs.test.js`).

---

## Sprint 1, Feature 4: Admin review (FR-016). Owner: Evan
| Method | Path | Who |
|---|---|---|
| GET | `/api/admin/orgs/pending` | Admin |
| POST | `/api/admin/orgs/:id/decision` `{decision: 'approve'\|'reject'}` | Admin |

- `router.use(requireAuth, requireRole('admin'))` protects **every** admin route in one line.
- **Approve is one transaction (SR#3):** lock the row (`SELECT … FOR UPDATE`, so two admins can't decide the same request at once), set the status plus `decided_by`/`decided_at` ("records the decision"), add the requester to `org_representatives`, and write an audit log row (SYS#4). Deciding twice returns 409.
- **Page:** `Admin.jsx`. Approve is one click; Reject asks for confirmation first.
- Deferred (team decision): `POST /admin/orgs/:id/reps` (adding more reps by email).

---

## Sprint 2, Feature 5: Posts and feed (FR-021 to FR-027). Owner: Aniyah
| Method | Path | Who | FR |
|---|---|---|---|
| GET | `/api/posts?category=&orgId=&page=` | Anyone | FR-022, 023 |
| GET | `/api/posts/:id` | Anyone | FR-024 |
| POST | `/api/posts` `{body, category, orgId?}` | Signed in (orgId only if you're its rep) | FR-021, 027 |
| PUT | `/api/posts/:id` | Author or rep of the post's org | FR-025, 027 |
| DELETE | `/api/posts/:id` | Author or rep of the post's org | FR-026 |

- **Newest first:** `ORDER BY created_at DESC, id DESC`. The `id` breaks ties between posts created in the same second.
- **One query per list, not 50:** `getRepOrgIds()` loads the user's rep orgs once, then `canEditPostSync` checks each post in memory.
- **Validation (FR-027):** blank text (after trimming) and a missing or unknown category each get their own field message.
- **XSS (SC#8):** React escapes text automatically when it renders `{post.body}`, so a post containing `<script>` shows as plain text. We never use `dangerouslySetInnerHTML`.
- **Pages:** `Feed.jsx` (composer with "Post as: Myself / org", filters, list), `PostCard.jsx` (inline edit, delete with ConfirmDialog), `PostDetail.jsx`.

**Professor Q:** *How do you prevent XSS?* → Server-side validation plus React's automatic escaping on display. User text is always rendered as text, never as HTML.

---

## Sprint 2, Feature 6: Events (FR-030 to FR-037). Owner: Gedeon
| Method | Path | Who | FR |
|---|---|---|---|
| GET | `/api/events?category=&from=&to=&orgId=&page=` | Anyone | FR-031, 032 |
| GET | `/api/events/:id` | Anyone (cancelled events too) | FR-033 |
| POST | `/api/events` | Signed in (orgId only if rep) | FR-030, 036 |
| PUT | `/api/events/:id` | Creator or rep of the event's org | FR-034, 036, 037 |
| POST | `/api/events/:id/cancel` | Creator or rep of the event's org | FR-035, 037 |

- **Cancel is a soft delete:** `status = 'cancelled'`. The event disappears from the upcoming list (`WHERE status='active' AND starts_at >= UTC_TIMESTAMP()`), but its detail page still loads and says **Cancelled**, so people who saved the link aren't confused.
- **Time zones (OR#9):** the form's `datetime-local` input is in the browser's local time. React converts it to a UTC ISO string before sending, and the DB stores UTC. Display converts back to Eastern Time. Date filters work the same way: "From 12/01" becomes 12/01 00:00 Eastern, expressed in UTC.
- **Past-date rule (FR-036):** a *new* event must start in the future. On edit, the start time can stay unchanged even if it's now in the past, but a *changed* start time must be in the future.
- **Pages:** `Events.jsx` (date-tile list and filters), `EventDetail.jsx` (Cancel with ConfirmDialog), `EventForm.jsx` (create and edit).

**Professor Q:** *Why soft delete events but hard delete posts?* → FR-035 says the detail page must show "cancelled", which needs the row. Followers (Sprint 3) also need to be notified about cancellations (FR-043). A deleted post just disappears (FR-026).

---

## Landing and footer pages
- `Home.jsx`: the "advertisement" landing page, with a hero, three feature cards, and **live** upcoming events from the API.
- `InfoPages.jsx`: Help (including Community Guidelines and Report a Concern), Terms (OR#5: users own their content), Privacy, and a 404 page. The "not an emergency service" notice is on Help and in every footer (SR#1). The text is a prototype draft pending TBD-05 approval.

## Bugs found by browser testing (presentation material)
1. **CSS import order:** the home page's gold button rendered black. `main.jsx` imported `App` (whose pages import their own CSS) *before* `base.css`, so the generic `.btn` rule loaded last and won. Fix: import global CSS first.
2. **Phone nav overflow:** five labels didn't fit at 320px. Fix: phones show "Orgs" instead of "Organizations" (CSS swaps two spans).
3. **"Edited" on every seed post:** back-dated `created_at` with `updated_at = now`. Fix: the seed sets them equal.
4. **Delete-account redirect** (see Profile above).

## How we tested
- **API:** `npm test`. 7 files × (1 happy path + 1 rejection) = 14 tests (SQ#5).
- **Browser:** a scripted Chrome walkthrough of 23 steps: register → verify → profile → request org → delete account; admin approval; rep edits org; post create/edit/delete; event create/edit/cancel; filters; non-owners see no Edit buttons; no horizontal scroll at 320px; Tab reaches the skip link first.
