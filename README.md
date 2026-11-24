# Campus Finder (repo: ConnectC)

Campus Finder puts Towson University campus life in one web app: an organization directory,
a community feed, campus events, following and notifications, and Towson sports scores.
Built by **Team AAGE** (Aniyah Davis, Ayodeji Fadairo, Evan Branch, Gedeon Sife) for COSC 412, Fall 2026.

> Scope note: the SRS (`docs/SRS.md`) is the source of truth. Personalization and recommendation
> algorithms are **out of scope** for v1, even though the early scope draft mentions them.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, React Router, **hand-written CSS only** (no UI frameworks) |
| Backend | Node.js (LTS) + Express 5, JSON REST API |
| Database | MySQL 8 (utf8mb4), `mysql2` driver, parameterized queries, no ORM |
| Auth | `express-session` + MySQL session store, Argon2id password hashing |
| Tests | Jest + Supertest |

## Setup (about 10 minutes)

### 1. Prerequisites
- **Node.js 20 or newer** (`node -v`)
- **MySQL 8**
  - macOS: `brew install mysql@8.0 && brew services start mysql@8.0`
  - Windows: install "MySQL Server 8.0" with the [MySQL Installer](https://dev.mysql.com/downloads/installer/)

### 2. Create the database user (once)
Open a MySQL shell as root (`mysql -u root`, or `-p` if root has a password) and run this,
choosing your own password:
```sql
CREATE USER 'campus_finder'@'localhost' IDENTIFIED BY 'pick-a-password';
GRANT ALL PRIVILEGES ON `campus_finder`.*      TO 'campus_finder'@'localhost';
GRANT ALL PRIVILEGES ON `campus_finder_test`.* TO 'campus_finder'@'localhost';
```
> On Homebrew the `mysql` command lives at `/opt/homebrew/opt/mysql@8.0/bin/mysql` (it isn't on PATH by default).

### 3. Configure, install, load data, run
```bash
git clone https://github.com/ppumpkin0/ConnectC.git
cd ConnectC
cp .env.example .env          # then edit DB_PASSWORD and SESSION_SECRET in .env
npm install                   # installs client + server (npm workspaces)
npm run db:schema             # creates the database and tables (WARNING: wipes existing data)
npm run db:seed               # loads demo users, orgs, posts, events
npm run dev                   # API on :3001, website on :5173
```
Open **http://localhost:5173**. Check the API with http://localhost:5173/api/health → `{"ok":true,"db":true}`.

### Demo accounts
Every demo account uses the password **`towson-demo-password`**.

| Email | Role |
|---|---|
| `cf.admin@towson.edu` | Admin (approves org listings) |
| `cf.rep@students.towson.edu` | Student, rep of Tiger Coders and the Chess Society |
| `cf.sam@students.towson.edu` | Student |
| `cf.jordan@students.towson.edu` | Student |

### Email verification in the prototype
The prototype doesn't send real email. When someone registers, the server **prints the
verification link in the terminal** running `npm run dev`. Open that link to activate the account.

## Scripts (run from the repo root)
| Command | What it does |
|---|---|
| `npm run dev` | Starts the API (nodemon) and React (Vite) together |
| `npm test` | Rebuilds the `campus_finder_test` DB and runs the API tests |
| `npm run db:schema` / `db:seed` | Recreates and loads the demo database |
| `npm run build` | Builds React into `client/dist` |
| `npm start` | Starts the API only (in production it also serves `client/dist`) |

## Project layout
```
client/   React app: src/pages, src/components, src/styles (hand-written CSS)
server/   Express API: src/routes, src/middleware, src/db; db/schema.sql + seed.sql; tests/
docs/     SRS, scope, WBS, assignment spec, LEARNING_LOG.md, traceability.md
```

## Deploying
Run `npm run build`, then start the server with `NODE_ENV=production npm start`. Express serves the
built React app and the API from one process. Set the same variables as `.env.example` on the host,
and put the site behind HTTPS (SC#1).

### Live deployment: Render + TiDB Cloud (both free)
```
Browser ──https──▶ Render web service (Express: React pages + /api)  ──TLS──▶  TiDB Cloud (MySQL)
```
One link serves everything. The frontend is not hosted separately: login uses a `sameSite: 'lax'`
session cookie, which only works when the pages and the API share one site.

1. **Database (TiDB Cloud).** Create a free cluster, then copy the host, port, user, and password
   from its **Connect** dialog. Load the tables and demo data from your laptop (repo root):
   ```bash
   DB_HOST=<host> DB_PORT=4000 DB_USER=<user> DB_PASSWORD=<password> DB_SSL=true npm run db:schema
   DB_HOST=<host> DB_PORT=4000 DB_USER=<user> DB_PASSWORD=<password> DB_SSL=true npm run db:seed
   ```
2. **App (Render).** New → **Blueprint** → pick this repo. Render reads `render.yaml` (build and start
   commands, health check, most settings) and asks for `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and
   `CLIENT_URL` (the site's own `https://….onrender.com` URL; it can be filled in after the first deploy).
3. **Check.** `https://<your-app>.onrender.com/api/health` should return `{"ok":true,"db":true}`.

Notes: the free Render service sleeps after ~15 minutes idle, so the first visit after that takes
about a minute. Every push to `main` redeploys automatically. Verification links for new sign-ups
appear in Render's **Logs** tab (no real email in the prototype); the seeded demo accounts are
already verified.

## Troubleshooting
- **`ER_ACCESS_DENIED_ERROR`**: `DB_USER`/`DB_PASSWORD` in `.env` don't match the MySQL user from step 2.
- **`ECONNREFUSED 3306`**: MySQL isn't running (`brew services start mysql@8.0`).
- **`Missing required environment variable`**: you skipped `cp .env.example .env`.
