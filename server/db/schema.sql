-- =====================================================================
-- Campus Finder database schema (MySQL 8)
-- Run with:  npm run db:schema      (WARNING: drops and recreates the database)
--
-- Conventions
--   * InnoDB engine: supports foreign keys and transactions (SR#3).
--   * utf8mb4: full Unicode, including emoji (OR#2).
--   * Every DATETIME is stored in UTC (OR#9). The app connects with timezone 'Z';
--     the browser converts to America/New_York for display.
--   * Foreign key (FK) = a column that must match a row in another table, so the
--     database itself prevents orphaned data (e.g. a post by a user who doesn't exist).
-- Sprint 3 tables (follows, notifications, reports, sports_results) are added in Sprint 3.
--   * The app connects with time_zone '+00:00', so CURRENT_TIMESTAMP is UTC too.
-- =====================================================================

DROP DATABASE IF EXISTS `campus_finder`;
CREATE DATABASE `campus_finder` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `campus_finder`;

-- ---------------------------------------------------------------------
-- users: one row per account.  FR-001..FR-010, SC#2, SC#4
-- "Org representative" is NOT a role here; it's a row in org_representatives,
-- so a student can be a rep of one org and a regular user everywhere else.
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  display_name   VARCHAR(60)  NOT NULL,
  email          VARCHAR(254) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,                 -- Argon2id hash, never the password (SC#2)
  role           ENUM('student','admin','moderator') NOT NULL DEFAULT 'student',
  status         ENUM('pending','active','suspended') NOT NULL DEFAULT 'pending', -- pending until email verified (FR-003)
  major          VARCHAR(100) NULL,
  interests      VARCHAR(500) NULL,                     -- comma-separated for the prototype
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)                     -- FR-002: one account per email
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- email_tokens: one-time links for email verification (FR-003) and,
-- in Sprint 3, password reset (FR-007).  SC#6
-- Only a SHA-256 hash of the token is stored. If the DB leaked, the hashes
-- couldn't be turned back into working links.
-- ---------------------------------------------------------------------
CREATE TABLE email_tokens (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  type        ENUM('verify','reset') NOT NULL,
  token_hash  CHAR(64) NOT NULL,                        -- hex SHA-256
  expires_at  DATETIME NOT NULL,                        -- verify: 24h (SC#6)
  used_at     DATETIME NULL,                            -- set once used, so each token works one time
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_email_tokens_hash (token_hash),
  KEY idx_email_tokens_user_type (user_id, type),
  CONSTRAINT fk_email_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- organizations: the directory.  FR-012..FR-020
-- New listings start 'pending'; only 'approved' ones appear in the public directory.
-- ---------------------------------------------------------------------
CREATE TABLE organizations (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(120)  NOT NULL,
  category       VARCHAR(50)   NOT NULL,
  description    VARCHAR(2000) NOT NULL,
  contact_email  VARCHAR(254)  NOT NULL,
  meeting_info   VARCHAR(300)  NULL,
  status         ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_by     INT UNSIGNED NULL,                     -- requester; NULL if their account is deleted (SYS#3)
  decided_by     INT UNSIGNED NULL,                     -- admin who approved/rejected (FR-016 "records the decision")
  decided_at     DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_organizations_name (name),
  KEY idx_organizations_status_name (status, name),     -- speeds up the A-Z directory (FR-020)
  KEY idx_organizations_category (category),
  CONSTRAINT fk_org_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_org_decided_by FOREIGN KEY (decided_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- org_representatives: which users may edit which orgs.  FR-016..FR-019, FR-025, FR-034
-- Composite primary key = the same user can't be added twice to the same org.
-- ---------------------------------------------------------------------
CREATE TABLE org_representatives (
  user_id  INT UNSIGNED NOT NULL,
  org_id   INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, org_id),
  KEY idx_org_reps_org (org_id),
  CONSTRAINT fk_org_reps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_org_reps_org  FOREIGN KEY (org_id)  REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- user_clubs: clubs a user lists on their profile.  FR-008, FR-009
-- ---------------------------------------------------------------------
CREATE TABLE user_clubs (
  user_id  INT UNSIGNED NOT NULL,
  org_id   INT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, org_id),
  CONSTRAINT fk_user_clubs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_clubs_org  FOREIGN KEY (org_id)  REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- posts: community feed (Sprint 2).  FR-021..FR-027
-- org_id is optional: a post can be personal or on behalf of an org the author represents.
-- ---------------------------------------------------------------------
CREATE TABLE posts (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  author_id   INT UNSIGNED NOT NULL,
  org_id      INT UNSIGNED NULL,
  category    VARCHAR(50)   NOT NULL,
  body        VARCHAR(2000) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_posts_created (created_at),                   -- newest-first feed (FR-022)
  KEY idx_posts_org (org_id),
  KEY idx_posts_category (category),
  CONSTRAINT fk_posts_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,  -- SYS#3: personal posts removed with the account
  CONSTRAINT fk_posts_org    FOREIGN KEY (org_id)    REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- events: campus events (Sprint 2).  FR-030..FR-037
-- Cancelling is a "soft delete": status becomes 'cancelled' and the row stays,
-- so the detail page can still say "Cancelled" (FR-035).
-- ---------------------------------------------------------------------
CREATE TABLE events (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  creator_id   INT UNSIGNED NULL,
  org_id       INT UNSIGNED NULL,
  title        VARCHAR(150)  NOT NULL,
  category     VARCHAR(50)   NOT NULL,
  starts_at    DATETIME      NOT NULL,                  -- UTC
  location     VARCHAR(200)  NOT NULL,
  description  VARCHAR(2000) NOT NULL,
  status       ENUM('active','cancelled') NOT NULL DEFAULT 'active',
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_events_status_start (status, starts_at),      -- upcoming list, chronological (FR-031)
  KEY idx_events_org (org_id),
  CONSTRAINT fk_events_creator FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE SET NULL,  -- org events survive (SYS#3)
  CONSTRAINT fk_events_org     FOREIGN KEY (org_id)     REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- audit_logs: who did what, and whether it worked.  SYS#4
-- No FK on actor_id on purpose: audit records must survive account deletion.
-- Never store passwords, hashes, or tokens here (SC#10).
-- ---------------------------------------------------------------------
CREATE TABLE audit_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id     INT UNSIGNED NULL,
  action       VARCHAR(50) NOT NULL,                    -- e.g. 'login', 'org.approve', 'post.delete'
  object_type  VARCHAR(30) NULL,
  object_id    INT UNSIGNED NULL,
  outcome      ENUM('success','failure') NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_created (created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- sessions: server-side login sessions (SC#5), used by express-mysql-session.
-- The browser only holds the random session_id in an httpOnly cookie; who is logged in is in `data`.
-- Defined here (same structure the library expects) so re-running this file while the server
-- is running doesn't break logins. The library would otherwise create it only at startup.
-- ---------------------------------------------------------------------
CREATE TABLE sessions (
  session_id  VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
  expires     INT UNSIGNED NOT NULL,                    -- Unix time; expired rows are cleared automatically
  data        MEDIUMTEXT COLLATE utf8mb4_bin,
  PRIMARY KEY (session_id)
) ENGINE=InnoDB;
