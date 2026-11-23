# Campus Finder: 5-Minute Demo Script

**Goal:** show a working, database-backed web app with full CRUD, built from scratch (no templates
or UI frameworks), where **every team member presents the feature they committed**.

## Before the demo (10 minutes early)
1. `npm run db:schema && npm run db:seed` (fresh demo data; event dates are always upcoming)
2. `npm run dev`, then open http://localhost:5173 in Chrome
3. Open a second **private/incognito** window for the second account
4. Keep the terminal running `npm run dev` visible (it shows the verification "email")
5. Every demo account uses the password **`towson-demo-password`**

| Account | Use it for |
|---|---|
| `cf.rep@students.towson.edu` | Riley Rep, who manages Tiger Coders and the Chess Society |
| `cf.admin@towson.edu` | Admin approvals |
| `cf.sam@students.towson.edu` | A regular student |

---

## 0:00–0:30 · The problem: **Ayodeji**
- Home page (`/`): "Towson students check Involved@TU, Fizz, Yik Yak, and a dozen Instagram and GroupMe accounts. Campus Finder puts orgs, events, and campus news in one place."
- Point out that the "Happening soon" events are **live from the database**.
- One line on the stack: React + hand-written CSS, Node/Express REST API, MySQL.

## 0:30–1:30 · Accounts and profile (FR-001–010): **Ayodeji**
1. **Register** with `demo@gmail.com` and password `short`. Show the **field-level errors** (Towson email only, 15+ characters).
2. Register with `yourname.demo@students.towson.edu` and a long passphrase. Show "Check your email".
3. Switch to the **terminal**: "Prototype mode prints the one-time verification link instead of emailing it." Open the link → "verified" → log in.
4. **Profile → Edit**: set a major and pick two clubs → Save (**Update**).
5. Say: "Delete account is at the bottom. It asks for the password, then a confirmation dialog we built ourselves." (Don't actually delete during the demo.)
- *Security line:* "Passwords are hashed with Argon2id. A wrong email and a wrong password get the exact same error."

## 1:30–2:45 · Organization directory and admin review (FR-012–020): **Evan**
1. **Organizations**: alphabetical list. Search `chess`, then filter category **Cultural** (**Read**).
2. Click **Request a listing**, fill it in, Submit → "sent for review" (**Create**). It is *not* in the directory yet.
3. Log out and log in as **admin** → **Admin** link → **Approve** it. Now it's in the directory.
4. Log in as **Riley Rep** → **Towson Chess Society** → **Edit listing** → change the meeting time (**Update**).
5. Open **Asian Cultural Alliance**: no Edit button, because Riley isn't a rep there. "The server also returns 403 if you try it directly; we have a test for that."
6. (Optional) Delete the org you just created: **confirmation dialog** → gone (**Delete**).

## 2:45–3:45 · Community feed (FR-021–027): **Aniyah**
1. **Feed**: newest first. Click **Post** with an empty form → field errors.
2. Write a post, category **Announcement**, **Post as: Tiger Coders** → it appears at the top (**Create**).
3. **Edit** it → Save (**Update**). **Delete** it → confirmation dialog (**Delete**).
4. Filter by **Organization: Towson Chess Society**.
5. In the incognito window (logged out or as Sam): no Edit/Delete on Riley's posts.

## 3:45–4:45 · Events (FR-030–037): **Gedeon**
1. **Events**: upcoming, in time order, with date tiles. Filter by category **Service** and by a date range.
2. **Create event** with a start time in the **past** → "must be in the future". Fix it → created (**Create**).
3. **Edit event**: change the location (**Update**).
4. **Cancel event** → confirmation → the detail page says **Cancelled** and it's gone from the list. "Cancel is a *soft delete*: the row stays so the link still works." (**Delete**)
5. Times display in Eastern Time as MM/DD/YYYY; the database stores UTC.

## 4:45–5:00 · Wrap-up: **anyone**
- Resize the window to phone width: the nav moves to the bottom, nothing scrolls sideways.
- "14 automated API tests (one success and one rejection per area), every requirement traced in `docs/traceability.md`, all CSS hand-written."
- "Next sprint: following, notifications, sports scores, reporting."

---

## Likely questions (answers are in `docs/LEARNING_LOG.md`)
| Question | Short answer |
|---|---|
| Did you use a template or CSS framework? | No. Every style is in `client/src/styles/*.css`. React is a JS library; it ships no design. |
| How is SQL injection prevented? | Every query uses `?` placeholders (parameterized queries). |
| How are passwords stored? | Argon2id hashes with a unique salt. Never plaintext. |
| How do you stop someone editing another club's post? | The server checks ownership on every request (`utils/permissions.js`) and returns 403. |
| Why print the verification link instead of emailing it? | No email provider in the prototype (TBD-02). It's disabled in production. |
| Where's the CRUD? | Orgs, posts, and events all have create/read/update/delete. Profile has read/update/delete. |

## If something breaks during the demo
- **Blank page or "could not reach the server":** check the `npm run dev` terminal; restart it.
- **Login fails for the seed accounts:** run `npm run db:schema && npm run db:seed` again.
- **MySQL not running:** `brew services start mysql@8.0`.
