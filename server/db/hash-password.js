// One-off helper: prints the Argon2id hash of a password so it can be pasted into seed.sql.
// Usage:  node db/hash-password.js "towson-demo-password"
// Why? seed.sql is plain SQL and can't run Argon2. We hash once with the same settings the app uses.
const { hashPassword, validatePassword } = require('../src/utils/password');

const password = process.argv[2];
const problem = validatePassword(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}
hashPassword(password).then((hash) => console.log(hash));
