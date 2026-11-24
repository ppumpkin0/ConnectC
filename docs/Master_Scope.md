# Technical Scope Document for Campus Finder
Version 1.0 (draft) · October 13, 2026 · Team AAGE

## 1. Business Requirements & Technical Scope
This scope document provides the foundation for what we are going to do and why. It clarifies the project's objectives and sets expectations for what is and is not included in the new system.

### 1.1 Background
Campus Finder is an algorithm-based application that gives consumers an interpersonal connection to their communities and a clear link to daily and future happenings.

The goal is to provide a convenient space that encourages participation by campus bodies and can expand to larger communities. This low-cost application meets the unspoken need for a safe, accessible, and collaborative environment to share common interests and communicate easily.

### 1.2 Technical Objectives
A web-based program built with HTML, CSS, JavaScript, Node.js, and MySQL, developed in Visual Studio Code, with collaboration through Git and GitHub. Low cost in device requirements and budget.

The UI will be appealing and accessible and will update with a curated algorithm based on a user's account history, following, and interests. Users can tie themselves to organizations they are interested in or participate in. Every account is equal regardless of student status, alumni, administrator, or organization leader. Moderation can trace each account back to its email. The database holding user preferences, settings, and private information will be encrypted. Safety is the main goal, since we handle potentially sensitive information.

### 1.3 Customer Requirements
Users must agree to Terms of Service protecting their rights and ours regarding the information they share. Users must keep hate speech, derogatory ideation, and bigotry off the platform. For the prototype, users must be direct affiliates of Towson University, willing to disclose affiliation, status, email, interests, and possibly a phone number or external email for authentication. Age may be collected for demographic research.

## 2. Scope and Limitations
The initial release focuses on a centralized, accessible, user-friendly web application that lets Towson University students and campus organizations connect, share information, and stay informed about campus activities without navigating multiple apps or social platforms.

### 2.1 Scope

#### 2.1.1 Product Scope
1. **User Accounts and Profiles**: students and organization reps create profiles showing majors, interests, and club affiliations.
2. **Organization and Club Directory**: searchable directory with descriptions and contact info.
3. **Student-Led Posting and Community Feed**: students and orgs share posts, announcements, and campus info.
4. **Campus Event Listings**: create, browse, and view upcoming events with dates, times, locations, and descriptions.
5. **Organization Following and Basic Notifications**: follow orgs, get in-app notifications about new posts and upcoming events.
6. **Campus Sports Score Updates**: basic feed of recent Towson sports scores, depending on available data sources.
7. **Accessible and Mobile-Friendly UI**: responsive and easy to navigate on computers, tablets, and smartphones.

#### 2.1.2 Project Scope
1. **Project Planning and Management**: kickoff, project management plan, schedule and budget, risk register, weekly status meetings.
2. **Requirements Gathering**: discovery sessions and workshops with students and org reps; write the SRS and revise it after a client walkthrough.
3. **System Design**: wireframes for each screen, database schema, system architecture and API, design document for client review.
4. **Development Environment Setup**: code repository, dev and test environments, database instance.
5. **Application Development**: three sprints, each with planning, development, testing, client demo, and revision.
6. **Testing**: test scripts, defect logging and resolution, regression, user acceptance testing with students.
7. **Documentation and Training**: user guide, system documentation, training for org reps.
8. **Deployment and Project Closeout**: deployment plan, deploy to hosting, final demo, closeout report.

### 2.2 Limitations and Exclusions

#### 2.2.1 Product Scope Exclusions
1. Advanced personalization and recommendation systems
2. Direct messaging and group chats
3. Monetization and advertising features
4. Alumni networking features
5. Organization analytics and reporting
6. Multi-campus support

#### 2.2.2 Project Scope Exclusions
1. Production support after go-live
2. Load and performance testing
3. Third-party security audit and penetration testing
4. Data migration from existing university systems
5. Native mobile application development
