# Requirements Traceability Matrix

Maps each requirement to the code that implements it and the test that verifies it.
Status: ✅ done · 🟡 partial · ⬜ not started · ⏸ deferred (with reason)
API tests are in `server/tests/`. "UI" means verified in the scripted Chrome walkthrough (11/23).

## Functional requirements
| Req | Description | Status | Implementation | Test |
|---|---|---|---|---|
| FR-001 | Register | ✅ | `server/src/routes/auth.js` POST /register · `client/src/pages/Register.jsx` | auth.test.js · UI |
| FR-002 | Registration validation | ✅ | `routes/auth.js`, `utils/validate.js` | auth.test.js rejection · UI |
| FR-003 | Email verification (prototype: console link) | ✅ | `routes/auth.js` POST /verify · `utils/mailer.js` · `pages/Verify.jsx` | auth.test.js · UI |
| FR-004 | Login | ✅ | `routes/auth.js` POST /login · `pages/Login.jsx` | auth.test.js · UI |
| FR-005 | Generic invalid-login error | ✅ | `routes/auth.js` (same message + dummy-hash timing) | auth.test.js rejection · UI |
| FR-006 | Logout | ✅ | `routes/auth.js` POST /logout · `components/Layout.jsx` | auth.test.js |
| FR-007 | Password recovery | ⏸ | Deferred to Sprint 3 (team decision 11/23). `email_tokens.type='reset'` is in the schema | |
| FR-008 | View profile | ✅ | `routes/users.js` GET /me · `pages/Profile.jsx` | users.test.js · UI |
| FR-009 | Update profile | ✅ | `routes/users.js` PUT /me (transaction) | users.test.js · UI |
| FR-010 | Delete account | ✅ | `routes/users.js` DELETE /me · ConfirmDialog | users.test.js rejection · UI |
| FR-011 | Account suspension | ⏸ | Deferred (M). `status='suspended'` is already blocked by `requireAuth` | |
| FR-012 | Search organizations | ✅ | `routes/orgs.js` GET / (`q`) · `pages/OrgDirectory.jsx` | orgs.test.js · UI |
| FR-013 | Filter organizations | ✅ | `routes/orgs.js` (`category`) | orgs.test.js · UI |
| FR-014 | View organization details | ✅ | `routes/orgs.js` GET /:id · `pages/OrgDetail.jsx` | UI |
| FR-015 | Request a listing | ✅ | `routes/orgs.js` POST / · `pages/OrgForm.jsx` | admin.test.js · UI |
| FR-016 | Review requests | 🟡 | `routes/admin.js` · `pages/Admin.jsx`. Approve/reject, decision recorded, requester made rep. Assigning *additional* reps deferred until after Sprint 2 | admin.test.js · UI |
| FR-017 | Update listing | ✅ | `routes/orgs.js` PUT /:id | orgs.test.js · UI |
| FR-018 | Organization permissions | ✅ | `utils/permissions.js` `canManageOrg` | orgs.test.js rejection · UI |
| FR-019 | Delete listing | ✅ | `routes/orgs.js` DELETE /:id · ConfirmDialog | orgs.test.js rejection |
| FR-020 | Browse A–Z | ✅ | `routes/orgs.js` `ORDER BY name` | orgs.test.js · UI |
| FR-021 | Create post | ✅ | `routes/posts.js` POST / · `pages/Feed.jsx` | posts.test.js · UI |
| FR-022 | Feed newest first | ✅ | `routes/posts.js` `ORDER BY created_at DESC` | posts.test.js · UI |
| FR-023 | Filter feed | ✅ | `routes/posts.js` (`category`, `orgId`) | posts.test.js · UI |
| FR-024 | Post details | ✅ | `routes/posts.js` GET /:id · `pages/PostDetail.jsx` | posts.test.js |
| FR-025 | Update post (author/rep) | ✅ | `routes/posts.js` PUT /:id · `components/PostCard.jsx` | posts.test.js · UI |
| FR-026 | Delete post | ✅ | `routes/posts.js` DELETE /:id · ConfirmDialog | posts.test.js · UI |
| FR-027 | Validate post | ✅ | `routes/posts.js` `validatePostBody` | posts.test.js rejection · UI |
| FR-028–029 | Report content, moderation | ⬜ | Sprint 3 | |
| FR-030 | Create event | ✅ | `routes/events.js` POST / · `pages/EventForm.jsx` | events.test.js · UI |
| FR-031 | Upcoming, chronological | ✅ | `routes/events.js` GET / | events.test.js · UI |
| FR-032 | Filter by date range/category | ✅ | `routes/events.js` (`from`, `to`, `category`) · `pages/Events.jsx` | events.test.js · UI |
| FR-033 | Event details | ✅ | `routes/events.js` GET /:id · `pages/EventDetail.jsx` | events.test.js · UI |
| FR-034 | Update event | ✅ | `routes/events.js` PUT /:id | events.test.js · UI |
| FR-035 | Cancel event (soft delete) | ✅ | `routes/events.js` POST /:id/cancel · ConfirmDialog | events.test.js · UI |
| FR-036 | Validate event | ✅ | `routes/events.js` `validateEventBody` + future-date rule | events.test.js rejection · UI |
| FR-037 | Event permissions | ✅ | `utils/permissions.js` `canEditEventSync` | events.test.js rejection · UI |
| FR-038–050 | Follow, notifications, sports | ⬜ | Sprint 3 (code hooks marked in posts.js/events.js) | |

## Non-functional requirements
| Req | Description | Status | Implementation | Test |
|---|---|---|---|---|
| PR#4 | ≤50 per list + pagination | ✅ | `utils/constants.js` PAGE_SIZE, `components/Pagination.jsx` | |
| SR#2 | Confirm before delete/cancel | ✅ | `components/ConfirmDialog.jsx` (profile, org, post, event, reject) | UI |
| SR#3 | Transactions | ✅ | register, profile update, admin decision, verify | |
| SC#1 | HTTPS | ⏸ | At deploy time (secure cookie enabled in production) | |
| SC#2 | Argon2id (19 MiB, t=2, p=1) | ✅ | `utils/password.js` | auth.test.js |
| SC#3 | Password 15–128 chars | 🟡 | `utils/password.js`. Common-password list deferred until after Sprint 2 | auth.test.js |
| SC#4 | Server-side status/role/ownership | ✅ | `middleware/auth.js`, `utils/permissions.js` | every rejection test |
| SC#5 | 30-min idle sessions; invalidate on delete | ✅ | `app.js` rolling cookie; `requireAuth` re-checks the DB | auth.test.js |
| SC#6 | Single-use hashed tokens, 24h | ✅ | `routes/auth.js` | auth.test.js |
| SC#7 | Login throttling | ⏸ | Deferred until after Sprint 2 (team decision 11/23) | |
| SC#8 | Validation, parameterized SQL, XSS-safe display | ✅ | `utils/validate.js`, every route uses `?` params, React escaping | |
| SC#10 | No secrets in errors/logs | 🟡 | `errorHandler.js`, `publicUser()`. Known gap: the session store logs its own DB errors in full | |
| SQ#1 | Accessibility | 🟡 | Labels, `aria-invalid`, focus ring, skip link, native dialog, contrast in `variables.css`. Full audit is Sprint 3 | UI (skip link) |
| SQ#2 | 320–1920px | 🟡 | Mobile-first CSS, bottom nav on phones | UI (no horizontal scroll at 320px) |
| SQ#5 | Happy + rejection tests | ✅ | `server/tests/*.test.js` (14 tests) | |
| SYS#4 | Audit log | 🟡 | `utils/audit.js`: login, register, logout, org request/update/delete/approve/reject, post delete, event cancel, account delete | |
| SYS#5 | Health check | ✅ | `GET /api/health` | health.test.js |
| OR#2 | utf8mb4 | ✅ | `schema.sql`, `pool.js` | |
| OR#4 / SR#1 | Footer links, emergency notice | ✅ | `Layout.jsx`, `pages/InfoPages.jsx` | |
| OR#5 | Users own their content | ✅ | `pages/InfoPages.jsx` (Terms) | |
| OR#9 | Store UTC; show Eastern MM/DD/YYYY 12h | ✅ | `pool.js` (`SET time_zone`), `client/src/utils/format.js` | auth.test.js |
| TR#1 | Documented setup | ✅ | `README.md`, `.env.example` | |
| TR#2 | Honest network errors | 🟡 | `client/src/api.js` | |
