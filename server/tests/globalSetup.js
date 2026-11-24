// Runs ONCE before the whole test suite: rebuilds the test database from schema.sql + seed.sql.
// Every test run therefore starts from the same known data, so results are repeatable.
const { execFileSync } = require('child_process');
const path = require('path');

module.exports = async () => {
  const serverDir = path.join(__dirname, '..');
  for (const file of ['db/schema.sql', 'db/seed.sql']) {
    execFileSync('node', ['db/run-sql.js', file, '--test'], { cwd: serverDir, stdio: 'inherit' });
  }
};
