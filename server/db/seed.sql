-- =====================================================================
-- Campus Finder demo seed data. Run AFTER schema.sql:  npm run db:seed
--
-- DEMO ONLY. All four accounts share the password:  towson-demo-password
-- (meets SC#3: >= 15 characters). The hash below was made with
--   node db/hash-password.js "towson-demo-password"
-- using the same Argon2id settings as the app (SC#2). No plaintext passwords are stored.
--
-- Org contact emails use the reserved ".example" domain so the demo never emails a real person.
-- Organization names are fictional examples for the prototype, not official TU listings.
-- =====================================================================
USE `campus_finder`;

SET @demo_hash = '$argon2id$v=19$m=19456,t=2,p=1$70umStMwzOlpmrAk/lqR9g$AY/KgV44HkGzyYEIg9bkNb/483awb8dy6UosvJX0fQQ';

-- ---------------------------------------------------------------------
-- Users: 1 admin, 1 org rep, 2 students (all already verified = 'active')
-- ---------------------------------------------------------------------
INSERT INTO users (id, display_name, email, password_hash, role, status, major, interests) VALUES
  (1, 'Avery Admin',    'cf.admin@towson.edu',             @demo_hash, 'admin',   'active', NULL,                'Campus operations'),
  (2, 'Riley Rep',      'cf.rep@students.towson.edu',      @demo_hash, 'student', 'active', 'Computer Science',  'coding, chess, robotics'),
  (3, 'Sam Student',    'cf.sam@students.towson.edu',      @demo_hash, 'student', 'active', 'Kinesiology',       'running, intramurals, music'),
  (4, 'Jordan Student', 'cf.jordan@students.towson.edu',   @demo_hash, 'student', 'active', 'Mass Communication','photography, film, volunteering');

-- ---------------------------------------------------------------------
-- Organizations: 15 approved + 2 pending requests (for the admin review demo, FR-016)
-- ---------------------------------------------------------------------
INSERT INTO organizations (id, name, category, description, contact_email, meeting_info, status, created_by, decided_by, decided_at) VALUES
  (1,  'Tiger Coders',                     'Academic',      'Weekly coding sessions, hackathon prep, and interview practice for all majors and skill levels.', 'tigercoders@campusfinder.example', 'Tuesdays 6:00 PM, YR 104', 'approved', 2, 1, UTC_TIMESTAMP()),
  (2,  'Towson Chess Society',             'Recreation',    'Casual and rated chess for beginners through tournament players. Boards provided.', 'chess@campusfinder.example', 'Thursdays 7:00 PM, University Union 309', 'approved', 2, 1, UTC_TIMESTAMP()),
  (3,  'Pre-Health Professionals Network', 'Academic',      'Support for students heading to medical, dental, PA, and nursing programs: MCAT prep, shadowing, and speaker nights.', 'prehealth@campusfinder.example', 'Every other Monday 5:30 PM, Smith Hall 220', 'approved', 1, 1, UTC_TIMESTAMP()),
  (4,  'Caribbean Student Association',    'Cultural',      'Celebrating Caribbean culture through food, music, dance, and community events.', 'csa@campusfinder.example', 'Wednesdays 7:00 PM, University Union 314', 'approved', 1, 1, UTC_TIMESTAMP()),
  (5,  'Asian Cultural Alliance',          'Cultural',      'A welcoming space to share and learn about Asian cultures through festivals, food nights, and discussion.', 'aca@campusfinder.example', 'Fridays 5:00 PM, Liberal Arts 2310', 'approved', 1, 1, UTC_TIMESTAMP()),
  (6,  'Club Soccer',                      'Sports & Rec',  'Competitive club soccer team. Tryouts each fall; pickup games open to everyone.', 'clubsoccer@campusfinder.example', 'Mon/Wed 8:00 PM, Burdick Field', 'approved', 1, 1, UTC_TIMESTAMP()),
  (7,  'Ultimate Frisbee Club',            'Sports & Rec',  'Co-ed ultimate frisbee for fun and regional tournaments. No experience needed.', 'ultimate@campusfinder.example', 'Tue/Thu 4:30 PM, Intramural Fields', 'approved', 1, 1, UTC_TIMESTAMP()),
  (8,  'Tigers Running Club',              'Sports & Rec',  'Group runs for every pace, from 5K beginners to marathon training.', 'running@campusfinder.example', 'Daily 7:00 AM, Burdick Hall entrance', 'approved', 1, 1, UTC_TIMESTAMP()),
  (9,  'Campus Theatre Collective',        'Arts',          'Student-run productions, improv nights, and backstage crew opportunities.', 'theatre@campusfinder.example', 'Sundays 3:00 PM, Center for the Arts 1001', 'approved', 1, 1, UTC_TIMESTAMP()),
  (10, 'Photography Club',                 'Arts',          'Photo walks, editing workshops, and an end-of-semester gallery show.', 'photo@campusfinder.example', 'Thursdays 6:00 PM, Van Bokkelen 205', 'approved', 1, 1, UTC_TIMESTAMP()),
  (11, 'Habitat Builders',                 'Service',       'Volunteer home-building and repair projects around the Baltimore area.', 'habitat@campusfinder.example', 'Saturday build days; meetings Wednesdays 6:00 PM', 'approved', 1, 1, UTC_TIMESTAMP()),
  (12, 'Tiger Food Pantry Volunteers',     'Service',       'Stock shelves, run drives, and help fellow students access food on campus.', 'pantry@campusfinder.example', 'Shifts posted weekly', 'approved', 1, 1, UTC_TIMESTAMP()),
  (13, 'Business & Entrepreneurship Club', 'Professional',  'Pitch nights, networking with alumni founders, and startup workshops.', 'business@campusfinder.example', 'Tuesdays 5:00 PM, Stephens Hall 112', 'approved', 1, 1, UTC_TIMESTAMP()),
  (14, 'Women in Technology',              'Professional',  'Mentorship, conference trips, and career panels for women and allies in tech.', 'wit@campusfinder.example', 'Every other Thursday 6:30 PM, YR 201', 'approved', 1, 1, UTC_TIMESTAMP()),
  (15, 'Greek Life Council',               'Greek',         'Coordinating body for fraternities and sororities: recruitment info and joint service events.', 'greekcouncil@campusfinder.example', 'Mondays 8:00 PM, University Union 216', 'approved', 1, 1, UTC_TIMESTAMP()),
  (16, 'Robotics Club',                    'Academic',      'Build and program robots for regional competitions. Engineers, coders, and designers welcome.', 'robotics@campusfinder.example', 'Fridays 4:00 PM, Science Complex 115', 'pending', 2, NULL, NULL),
  (17, 'Film Society',                     'Arts',          'Weekly screenings and discussions, plus a student short-film festival in the spring.', 'film@campusfinder.example', 'Wednesdays 8:00 PM, Media Center', 'pending', 4, NULL, NULL);

-- Riley Rep represents Tiger Coders and the Chess Society (FR-017: can edit those two only)
INSERT INTO org_representatives (user_id, org_id) VALUES (2, 1), (2, 2);

-- Profile club affiliations (FR-008)
INSERT INTO user_clubs (user_id, org_id) VALUES (2, 1), (2, 2), (3, 6), (3, 8), (4, 10), (4, 11);

-- ---------------------------------------------------------------------
-- Sprint 2 sample content: a few posts and upcoming events.
-- Times are relative to "now" so events always show as upcoming during the demo.
-- ---------------------------------------------------------------------
INSERT INTO posts (author_id, org_id, category, body, created_at) VALUES
  (2, 1,    'Announcement', 'Tiger Coders hack night this Tuesday! Bring a laptop; pizza provided.', UTC_TIMESTAMP() - INTERVAL 2 HOUR),
  (3, NULL, 'Question',     'Anyone want to start a pickup basketball game at Burdick on Friday afternoons?', UTC_TIMESTAMP() - INTERVAL 5 HOUR),
  (2, 2,    'Announcement', 'Chess Society blitz tournament next week. All skill levels welcome.', UTC_TIMESTAMP() - INTERVAL 1 DAY),
  (4, NULL, 'General',      'The sunset from the top of the Union parking garage tonight was unreal.', UTC_TIMESTAMP() - INTERVAL 2 DAY);
-- Back-dated posts weren't edited, so updated_at must match created_at (otherwise the UI says "edited")
UPDATE posts SET updated_at = created_at;

INSERT INTO events (creator_id, org_id, title, category, starts_at, location, description) VALUES
  (2, 1,    'Hack Night',                'Academic',     UTC_TIMESTAMP() + INTERVAL 2 DAY,  'YR 104',                   'Build anything you like. Mentors on hand for beginners.'),
  (2, 2,    'Blitz Chess Tournament',    'Recreation',   UTC_TIMESTAMP() + INTERVAL 6 DAY,  'University Union 309',     'Five-minute games, Swiss format. Prizes for the top three.'),
  (1, 11,   'Saturday Build Day',        'Service',      UTC_TIMESTAMP() + INTERVAL 4 DAY,  'Meet at the Union circle', 'Transportation provided. Wear closed-toe shoes.'),
  (3, NULL, 'Intramural Signup Social',  'Sports & Rec', UTC_TIMESTAMP() + INTERVAL 9 DAY,  'Burdick Hall lobby',       'Find a team for spring intramurals.');
