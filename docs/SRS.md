# Software Requirements Specification for Campus Finder
Version 1.0 · Prepared by Aniyah Davis, Ayodeji Fadairo, Evan Branch, Gedeon Sife · Team AAGE · 10/27/2026

---

## 1 Introduction

### 1.1 Purpose
This document specifies Campus Finder v1.0. This version covers the initial deployment, which lets users create accounts and build profiles. CF promotes Towson University's campus activities and organizations to users. This SRS covers a workspace that accepts information from users and potential sponsors so they can access campus community information.

### 1.2 Document Conventions
Requirement priorities are listed alongside their descriptions. Dependencies may be marked with `*` or stated explicitly.

### 1.3 Intended Audience and Reading Suggestions
For developers, testers, managers, and stakeholders. This document is actively being adapted as Campus Finder evolves. Suggested order: Sections 1–2 (overview), then User Stories, then Sections 4, 5, 6, and 3 in any order.

### 1.4 Product Scope
Accessible, user-friendly, engaging, community-focused software for Towson University affiliates, built to increase campus engagement, starting with the current student body.

**Included in the initial release:** account creation, organization directory, student-focused media posting, community feed, campus events, organization following, notification system, campus sports scores directory, accessible UI.

**Excluded from the initial release:** direct messaging, personalization algorithms, advertising features, alumni networking, organization analytics, multi-campus support.

### 1.5 References
AAGE Technical Scope Document, v1.0, October 13, 2026

---

## 2 Overall Description

### 2.1 Product Perspective
Campus Finder is a new, self-contained web application. It does not replace an existing system and is not part of an existing product family. It works alongside the tools Towson students already use and brings together campus information that is currently scattered.

Existing systems that overlap with it:
- **Official university engagement platforms** (Involved@TU): registered org directory, built for admin workflows (registration, budgets, event approvals).
- **Campus-specific social apps** (Fizz, Yik Yak): anonymous posting, with no structured club directory or event calendar.
- **General social platforms** (Instagram, GroupMe, Discord): students must follow many separate accounts.

Campus Finder does **not** interface with any of these in the initial release. It has its own directory, posts, and events in its own database. The only external dependency under consideration is a campus sports score data source. Automated updates are not guaranteed until a source is confirmed.

### 2.2 Product Functions
- **User Accounts and Profiles**: major, interests, club affiliations.
- **Organization and club directory**: search; view descriptions and contact info.
- **Student-led posting and community feed**: posts and announcements.
- **Campus event listings**: create, browse, view (date, time, location, description).
- **Organization following and basic notifications**: in-app notifications on new posts and events.
- **Campus sports score updates**: recent Towson scores and results.
- **Accessible, mobile-friendly UI**: responsive on computers, tablets, and phones.

### 2.3 User Classes and Characteristics
All accounts have equal standing in the initial release. Classes are defined by usage, not tier.
- **Undergraduate students** (primary, largest): browse the directory, feed, and events; post occasionally. New and transfer students are the key subset.
- **Student organization representatives** (secondary): create and maintain org listings, events, and announcements. They need to manage their own org's content.
- **Graduate students, alumni, staff** (tertiary): not targeted; they use the product like undergrads.

### 2.4 Operating Environment
Browser-based web application with no install. Supports the current and previous major release of Chrome, Firefox, Edge, and Safari. Clients: Windows 10+ or macOS 12+; iOS 16+ or Android 12+ via the device browser (no native app). Server: **Node.js with Express**, cloud hosted, and a **MySQL** database.

### 2.5 Design and Implementation Constraints
- **Delivery platform**: browser-based only; a native mobile app is out of scope.
- **Budget**: hosting, database, and domain costs must fit the project management plan budget.
- **University system access**: no SSO, no Involved@TU data, no internal directories.
- **Data protection**: profile info, credentials, and personal info must be encrypted.
- **User-generated content**: basic moderation controls (character limits, content restrictions).

### 2.6 User Documentation
- End-user guide (web page and PDF): account creation, profile, directory search, posting, following, events.
- Organization representative guide: maintaining listings, events, announcements.
- System/administrator documentation: database schema, architecture, deployment, maintenance.
- In-application help: contextual help text and labeled controls.
- Application tour: automated, based on account type, after the first login or on request.

### 2.7 Assumptions and Dependencies
**Assumptions:** Towson-only initial release; students and reps contribute content; authors are responsible for accuracy; listings use public info or info provided by the organization.

**Dependencies:**
- **Sports score data source**: automated updates need a reliable, permitted source. Until then, this feature is limited or manual.
- **University approval**: university login and internal system access stay out of scope unless approved.

---

## 3 External Interface Requirements

### 3.1 User Interfaces
- **Layout:** every page after login has a header, navigation menu, main content, optional filters, and footer. On small screens, filters become a button and navigation moves to the bottom.
- **Navigation:** main menu: Feed, Events, Organizations, Sports, Following. Header: search bar, notifications, profile menu.
- **Text and colors:** readable, with sufficient contrast. Logo and colors TBD.
- **Confirmation:** confirm important actions (delete account, post, or event).
- **Screen sizes:** small phones to large monitors.
- **Help:** every page footer links to Help, Community Guidelines, Terms of Service, and Report a Concern.
- **Accessibility:** WCAG 2.1 Level AA and Section 508: keyboard navigation, readable text, image descriptions, clear structure.

### 3.2 Hardware Interfaces
No special hardware. Keyboard, mouse, or touch. Users can upload images from their device or camera; the system receives only the files they choose. Cloud hosted, with no physical servers.

### 3.3 Software Interfaces
- **React**: UI; communicates with the server.
- **Node.js and Express**: handle requests, logins, and processing; connect to the database.
- **MySQL**: users, profiles, orgs, posts, events, notifications, reports, activity records; secure (parameterized) queries.
- **File storage**: profile and post images.
- **Scheduled tasks**: check Towson sports scores; send event reminders.
- **GitHub**: source control and collaboration.

### 3.4 Communications Interfaces
- **Website and server**: HTTPS; JSON over a REST API.
- **Email service**: account verification and password reset with secure one-time links.
- **Sports information**: outside source, updated at least every 5 minutes during games; source TBD.
- **Notifications**: in-app only; poll every 60 seconds. No email or push notifications in v1.
- **Domain and security**: registered domain and TLS certificate.

---

## 4 System Features: Functional Requirements

Priorities: **H** = essential for initial release, **M** = supporting, **L** = enhancement. Account-specific actions require sign-in. Org management, moderation, and admin actions require appropriate permissions.

| Req ID | Feature | Requirement | Pri |
|---|---|---|---|
| FR-001 | Account Registration | Register using display name, Towson University email, and password. | H |
| FR-002 | Registration Validation | Reject registration when required fields are missing, the email isn't a Towson address, or the email already has an account. | H |
| FR-003 | Email Verification | Send a verification link to the registration email; activate the account after verification. | H |
| FR-004 | User Login | Activated users sign in with email and password. | H |
| FR-005 | Invalid Login | Reject incorrect credentials with an error that doesn't say whether the email or the password was wrong. | H |
| FR-006 | User Logout | Signed-in user can log out and end the session. | H |
| FR-007 | Password Recovery | Request a single-use, time-limited reset link by email and set a new password. Expiration TBD. | H |
| FR-008 | View Profile | Show display name, major, interests, club affiliations. | H |
| FR-009 | Update Profile | Update own display name, major, interests, club affiliations. | H |
| FR-010 | Delete Account | Delete own account after confirmation, end sessions, prevent further sign-in. | H |
| FR-011 | Account Suspension | Admin suspends an abusive account, ends its sessions, and blocks sign-in while suspended. | M |
| FR-012 | Search Organizations | Search approved listings by name, category, or keyword. | H |
| FR-013 | Filter Organizations | Filter approved listings by category. | H |
| FR-014 | View Organization Details | Show name, category, description, contact info, meeting info. | H |
| FR-015 | Request Organization Listing | Signed-in user submits a listing request (name, category, description, contact, meeting info). | H |
| FR-016 | Review Organization Requests | Admin approves or rejects requests, records the decision, assigns authorized reps. | H |
| FR-017 | Update Organization Listing | Authorized rep or admin updates the listing. | H |
| FR-018 | Organization Permissions | Reject modify or delete requests from users who are neither an authorized rep nor an admin. | H |
| FR-019 | Delete Organization Listing | Authorized rep or admin deletes the listing after confirmation. | M |
| FR-020 | Browse Organization Directory | Show approved listings alphabetically by name. | H |
| FR-021 | Create Community Post | Publish a post (text and category) tied to the author and optionally an org they represent. | H |
| FR-022 | View Community Feed | Show posts newest first. | H |
| FR-023 | Filter Community Feed | Filter posts by category or organization. | H |
| FR-024 | View Post Details | Show text, category, author, date/time, associated org. | H |
| FR-025 | Update Community Post | Only the author or an authorized rep of the posting org can edit. | H |
| FR-026 | Delete Community Post | Author or authorized rep deletes after confirmation; removed from the feed. | H |
| FR-027 | Validate Community Post | Reject blank text or missing category; identify the field to fix. | H |
| FR-028 | Report Content | Signed-in user reports a post or event with a reason. | M |
| FR-029 | Content Moderation | Moderator reviews reports, keeps or removes content per the Community Guidelines, records the decision. | M |
| FR-030 | Create Campus Event | Create an event (title, category, start date/time, location, description) tied to the creator and optionally an org. | H |
| FR-031 | Browse Campus Events | Show upcoming, non-cancelled events chronologically by start time. | H |
| FR-032 | Filter Campus Events | Filter upcoming events by date range and category. | H |
| FR-033 | View Event Details | Show title, category, start date/time, location, description, organizer, status. | H |
| FR-034 | Update Campus Event | Creator or authorized rep of its org updates details. | H |
| FR-035 | Cancel Campus Event | Creator or authorized rep cancels; removed from upcoming list; detail page labeled cancelled. | H |
| FR-036 | Validate Campus Event | Reject missing fields or invalid date/time; reject a past start time for new events; identify what to fix. | H |
| FR-037 | Event Permissions | Reject update or cancel from users who are neither the creator nor an authorized rep. | H |
| FR-038 | Follow Organization | Follow an approved org; at most one follow per user–org pair. | H |
| FR-039 | Unfollow Organization | Unfollow; stop new notifications and reminders from that follow. | H |
| FR-040 | View Followed Organizations | List orgs the user follows. | M |
| FR-041 | New Post Notifications | Notify an org's followers when it publishes a post. | H |
| FR-042 | New Event Notifications | Notify an org's followers when it publishes an event. | H |
| FR-043 | Event Change Notifications | Notify followers when an event is cancelled or its start date, time, or location changes. | H |
| FR-044 | View Notifications | Show notifications newest first with message, created date/time, read/unread. | H |
| FR-045 | Open Notification | Mark read when opened; show the content, or an "unavailable" message if it was removed. | H |
| FR-046 | Event Reminders | Remind current followers before an upcoming, non-cancelled event. Lead time TBD. | M |
| FR-047 | Browse Sports Scores | Show stored Towson game results, newest to oldest. | M |
| FR-048 | View Sports Result | Show sport, teams, game date, final score, source. | M |
| FR-049 | Obtain Sports Results | Load results via an approved data source or data-entry process. Source, method, and interval TBD. | M |
| FR-050 | Unavailable Sports Results | Show a "scores unavailable" message when there are no results. | M |

---

## 5 Other Nonfunctional Requirements

### 5.1 Performance (tested with 50 concurrent users, 10k posts, 1k events, 100 orgs)
| ID | Category | Requirement | Pri |
|---|---|---|---|
| PR#1 | API response | ≥95% of directory, feed, and event reads complete within 2s during a 15-min load test. | H |
| PR#2 | Page rendering | Primary content and navigation render within 3s in ≥95% of visits. | H |
| PR#3 | Notifications | Store new-post, new-event, and event-change notifications within 60s; poll for unread every 60s while signed in. | H |
| PR#4 | Result limits | ≤50 records per directory, feed, event, or sports response, with pagination. | M |

### 5.2 Safety
| ID | Category | Requirement | Pri |
|---|---|---|---|
| SR#1 | Emergency notice | Help and Report a Concern state they aren't emergency services and direct urgent issues to official channels. | H |
| SR#2 | Destructive actions | Identify the affected item and require explicit confirmation before delete or cancel. | H |
| SR#3 | Data integrity | Related DB changes commit as one transaction or roll back together. | H |

### 5.3 Security
| ID | Category | Requirement | Pri |
|---|---|---|---|
| SC#1 | Transport | HTTPS required; reject unencrypted credential or personal-data submission. | H |
| SC#2 | Password storage | Argon2id, unique salt, ≥19 MiB memory, 2 iterations, parallelism 1; never plaintext or reversible. | H |
| SC#3 | Password policy | 15–128 characters, spaces allowed, reject common passwords, no composition rules. | H |
| SC#4 | Authorization | Enforce account status, role, and ownership server-side on every protected request; reject without changing data. | H |
| SC#5 | Sessions | Expire after 30 min idle; invalidate all sessions on account deletion, suspension, or password reset. | H |
| SC#6 | Email tokens | Single use; verification expires in 24h, reset in 30 min; a new token invalidates older ones of the same type. | H |
| SC#7 | Login throttling | Block for 15 min after 5 failed attempts in 15 min; generic message. | H |
| SC#8 | Input handling | Server-side validation, parameterized queries, encode user text on display (XSS). | H |
| SC#9 | Data protection | Encrypt personal data and backups at rest; keys and credentials kept out of source code. | H |
| SC#10 | Secret handling | No passwords, hashes, session tokens, reset links, or credentials in user-visible errors or logs. | H |

### 5.4 Software Quality Attributes
| ID | Category | Requirement | Pri |
|---|---|---|---|
| SQ#1 | Accessibility | WCAG 2.1 AA for all workflows; automated plus manual keyboard, screen-reader, contrast, and form-error tests. | H |
| SQ#2 | Responsive layout | Usable from 320 to 1920 CSS px and at 200% zoom; no horizontal scrolling for ordinary content. | H |
| SQ#3 | Compatibility | Registration, sign-in, search, posting, event, and follow tests pass on every browser in §2.4. | H |
| SQ#4 | Usability | 4 of 5 first-time users find an org, view an event, and follow an org within 5 min. | M |
| SQ#5 | Release quality | Pass all H-priority acceptance tests incl. unauthorized-access and invalid-input; M/L failures have a recorded disposition. | H |

### 5.5 Technical
| ID | Category | Requirement | Pri |
|---|---|---|---|
| TR#1 | Deployment | Runs in the cloud on React, Node.js, Express, MySQL with documented versions, install steps, env config. | H |
| TR#2 | Connectivity | Show a connection message when offline; never report unsaved work as saved. | H |
| TR#3 | File storage | Uploads stored outside executable dirs, server-generated names, authorization enforced. | H |

### 5.6 System and Operational
| ID | Category | Requirement | Pri |
|---|---|---|---|
| SYS#1 | Backups | Encrypted backup every 24h; keep the 7 most recent; admin-only access. | H |
| SYS#2 | Recovery | Restore within 4h with ≤24h data loss; restore test before release. | H |
| SYS#3 | Retention | Deleted account's profile, credentials, and personal posts removed within 24h; shared org content unlinked; backups expire in 7 days; audit records in 90 days. | H |
| SYS#4 | Audit logs | Log auth outcomes, role changes, moderation, destructive actions (actor, action, object, time, outcome); admin-only; 90-day retention. | H |
| SYS#5 | Availability | 99% monthly via 5-min health checks, excluding ≤2h/month announced maintenance. | M |
| SYS#6 | Dependency failure | Content stays available during email or sports-provider outages; show unavailable or last-updated status; no false success. | H |
| SYS#7 | Contingency | Document restart, restore, credential rotation, rollback; assign primary and backup operators. | H |

---

## 6 Other Requirements
| ID | Category | Requirement | Pri |
|---|---|---|---|
| OR#1 | Database | Relational tables for users, orgs, posts, events, follows, notifications. | H |
| OR#2 | Database | All text stored as UTF-8 (utf8mb4). | M |
| OR#3 | Database | Maintain a data dictionary for every table and field. | M |
| OR#4 | Legal | Terms of Service and Privacy Policy linked from every page footer. | H |
| OR#5 | Legal | ToS states users own their content and license it to Campus Finder for display. | M |
| OR#6 | Legal | Use sports data only per the source's license or terms. | H |
| OR#7 | Legal | Use SQ#1/SQ#2 criteria; confirm university and deployment obligations instead of claiming unverified compliance. | H |
| OR#8 | Language | English UI; interface text kept in resource files for future languages. | L |
| OR#9 | Date and time | Store UTC; display MM/DD/YYYY and 12-hour time in America/New_York (DST aware). | M |

---

## 7 User Stories
| ID | Role | Function | So that I may |
|---|---|---|---|
| US#1 | New student | Register with my Towson email and verify it | Securely access the platform as a verified student |
| US#2 | Student | Build a profile with major, interests, clubs | Personalize my experience and discover matching orgs |
| US#3 | Student | View an org's description, contact, meeting info | Decide whether to join |
| US#4 | Student | Browse and filter upcoming events by date and category | Find events that fit my interests and schedule |
| US#5 | Student | Follow organizations | Stay updated on their activities |
| US#6 | Student | Receive in-app notifications and reminders | Avoid missing events |
| US#7 | Student | Create a post about an activity | Share activities and connect |
| US#8 | Student | View the feed filtered by category and org | Stay informed |
| US#9 | Sports fan | View recent Towson sports scores | Keep up without another app |
| US#10 | Student | Reset my password by email | Regain access |
| US#11 | Org representative | Request or claim my org's listing | Make sure students can find us |
| US#12 | Org officer | Post and create events for my org | Reach students without many social accounts |
| US#13 | Org officer | Edit or cancel an event | Keep followers accurately informed |
| US#14 | Moderator | Review reports and remove violating content | Keep the community safe |
| US#15 | Administrator | Approve org requests and suspend abusive accounts | Keep the directory accurate and stop misuse |
| US#16 | Student | Delete my account | Remove my personal info |
| US#17 | Faculty/staff | Register and browse orgs and events | Stay aware and share campus info |
| US#18 | Student | Search orgs by name, category, keyword | Quickly find matching clubs |

---

## Appendix A: Glossary
API: client–server contract · CF: Campus Finder · CSS: stylesheets · FR: functional requirement · H/M/L: priorities · HTTPS: HTTP over TLS · JSON: data format · OR: other requirement · PR: performance requirement · REST: web API style · SC: security requirement · Section 508: US accessibility standard · SQ: software quality requirement · SR: safety requirement · SYS: system/operational requirement · TBD: to be determined · TR: technical requirement · US: user story · UTC: universal time · WCAG: Web Content Accessibility Guidelines

## Appendix B: To Be Determined List
| ID | Topic | Decision Required | Needed By |
|---|---|---|---|
| TBD-01 | Sports source and imports | Choose a permitted source, approve its terms, decide on automation and refresh interval. **Manual entry of final results is the fallback.** | Before automated imports |
| TBD-02 | Budget and services | Confirm hosting, domain, DB, email, and image-storage providers; dependency versions; costs. | Before deployment |
| TBD-03 | Branding | Approve logo and colors while meeting accessibility targets. | Before UI acceptance |
| TBD-04 | Moderation and operations | Assign admins, moderators, operators; approve Community Guidelines and escalation. | Before role testing |
| TBD-05 | Policies | Approve ToS, Privacy Policy, deletion and retention, university and accessibility obligations. | Before real user data |
| TBD-06 | Acceptance targets | Review performance, availability, recovery, security, reminder, post-length, upload-size limits. | Before implementation baseline |
| TBD-07 | Document metadata | Confirm AAGE vs. AGGE spelling and the scope doc version. | Before submission |
| TBD-08 | Contribution record | Confirm Section 2 and 5 contributors and reviewers; verify the spelling "Gedeon Sife". | Before submission |
| TBD-09 | Future features | Prioritize excluded features after the initial release. | After release |

## Contribution Summary
| Section | Contributor(s) |
|---|---|
| Cover, Revision History, TOC | Aniyah Davis, Evan Branch |
| 1. Introduction | Aniyah Davis |
| 2. Overall Description | Evan Branch |
| 3. External Interface Requirements | Ayodeji Fadairo |
| 4. System Features | G |
| 5. Nonfunctional Requirements | (not recorded) |
| 6. Other Requirements | Ayodeji Fadairo |
| 7. User Stories | Ayodeji Fadairo |
| Appendices A–B | Aniyah Davis, Ayodeji Fadairo |
