# Campus Finder: WBS and Budget Estimate (Team AAGE)

> Converted from the WBS & Budget PDF. The task list and totals are included. The
> per-task hour columns didn't convert cleanly from the PDF, so see the original
> spreadsheet for per-role hours.

**Billable rates:** PM $175/hr · Systems Analyst $100/hr · Architect $175/hr · Developer $130/hr · Technical Writer/Trainer $100/hr

## Phase 1: Planning
- 1.1 Project Kickoff: schedule, agenda, conduct, minutes, publish minutes
- 1.2 Project Management Plan: draft v1.0, internal review, revise to v1.1, client approval
- 1.3 Project Schedule and WBS: develop WBS, build schedule, review, baseline
- 1.4 Communications Plan: draft, review with stakeholders, approve
- 1.5 Master Scope Document: draft v1.0, client walkthrough, revise to v1.1, approval
- 1.6 Budget and Cost Estimate: research rates, review, baseline
- 1.7 Risk Management: workshop, register, review, mitigation strategies
- 1.8 Collaboration and Dev Environment Setup
  - 1.8.1 Create GitHub repository and define branching strategy
  - 1.8.2 Establish team collaboration site and document library
  - 1.8.3 Define and document coding and documentation standards
- 1.9 Ongoing Governance: weekly status meetings and reports (14 weeks), issue/action log

## Phase 2: Requirements / Analysis
- 2.1 Stakeholder Discovery: sessions with undergrads, org officers, Student Activities staff
- 2.2 Requirements Workshops: accounts/profiles, directory, posting/feed, events, following/notifications, sports feed, accessibility/mobile UI
- 2.3 SRS: functional reqs, non-functional reqs, user stories, assemble v1.0, walkthrough, revise to v1.1, approval
- 2.4 Requirements Traceability: build and baseline the traceability matrix

## Phase 3: Design
- 3.1 UI Design: wireframes for registration/login/profile, directory and search, feed and posting, events, following and notification center, sports feed; design review; revisions
- 3.2 Data Design: MySQL schema, data dictionary, review, baseline
- 3.3 System Architecture
  - 3.3.1 Architecture for React, Node.js, Express, and MySQL
  - 3.3.2 REST API endpoint specifications
  - 3.3.3 Authentication, session, and password handling approach
  - 3.3.4 Hosting, environment, and deployment architecture
  - 3.3.5–3.3.6 Review and revise
- 3.4 Blueprint Design Document: v1.0, walkthrough, v1.1, approval
- 3.5 Accessibility Design: standards checklist, review designs against it

## Phase 4: Implementation
- 4.1 Environment Setup: dev environment, test environment, MySQL instance, build scripts and version control workflow

### 4.2 Sprint 1: Accounts, Profiles and Directory
- 4.2.1 Sprint 1 planning
- 4.2.2 Build user registration and authentication
- 4.2.3 Build user profile creation and editing
- 4.2.4 Build organization and club directory with search
- 4.2.5–4.2.6 Write and run unit tests, log defects
- 4.2.7–4.2.9 Client demo, feedback, revisions
- 4.2.10 Retrospective

### 4.3 Sprint 2: Posting, Community Feed and Events
- 4.3.1 Sprint 2 planning
- 4.3.2 Build student-led posting
- 4.3.3 Build community feed with sorting and filtering
- 4.3.4 Build event creation, browsing, and detail views
- 4.3.5–4.3.6 Write and run unit tests, log defects
- 4.3.7–4.3.9 Client demo, feedback, revisions
- 4.3.10 Retrospective

### 4.4 Sprint 3: Following, Notifications, Sports and UI
- 4.4.1 Sprint 3 planning
- 4.4.2 Build organization following
- 4.4.3 Build in-app notification system
- 4.4.4 Build campus sports score feed and data integration
- 4.4.5 Responsive and accessible UI refinements
- 4.4.6–4.4.7 Write and run unit tests, log defects
- 4.4.8–4.4.10 Client demo, feedback, revisions
- 4.4.11 Retrospective

### 4.5–4.8 Wrap-up
- 4.5 Integration and System Testing: test scripts, integration and system tests, defect triage, regression, user acceptance testing with students
- 4.6 Documentation and Training: end-user guide, system/admin docs, training for org officers
- 4.7 Deployment and Go-Live: deployment plan, deploy to hosting, smoke testing
- 4.8 Project Closeout: final demo, closeout report, lessons learned

## Totals
| Item | Amount |
|---|---|
| Total hours (all roles) | 3,103 |
| Total labor cost | $406,330 |
| Cloud hosting (12 mo) | $1,200 |
| Managed MySQL (12 mo) | $900 |
| Domain + TLS certificate | $120 |
| Sports data API license | $600 |
| Total direct expenses | $2,820 |
| Contingency (10%) | $40,915 |
| **Total project estimate** | **$450,065** |

## Assumptions
- One academic semester, about 14 working weeks
- PM time is 10–20% of total staff hours (QC check: 9.8%)
- Every deliverable has create, review, revise, and approve steps
- Three sprints, each with planning, build, unit test, client demo, feedback, revision, and retrospective
- Tasks trace to the seven in-scope features in Master Scope §2.1
- Exclusions: no production support after go-live, no load testing, no third-party security audit, no data migration
