// Runs a .sql file against MySQL using the settings in .env.
// Usage: node db/run-sql.js db/schema.sql   (wrapped by `npm run db:schema` / `npm run db:seed`)
//
// Why a Node script instead of the `mysql` command-line tool? Teammates on Windows may not have
// the mysql CLI on their PATH, but everyone has Node. It also reads the same .env as the app.
//
// It connects WITHOUT selecting a database, because schema.sql creates the database itself.
// Pass --test to load into the test database instead (used by the test setup).
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

async function run() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node db/run-sql.js <file.sql> [--test]');
    process.exit(1);
  }
  const useTest = process.argv.includes('--test');
  const dbName = useTest ? process.env.DB_NAME_TEST : process.env.DB_NAME;

  // schema.sql and seed.sql are written for the database name `campus_finder`.
  // For the test DB, swap in the test database name.
  let sql = fs.readFileSync(path.resolve(file), 'utf8');
  sql = sql.replace(/`campus_finder`/g, `\`${dbName}\``);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
    timezone: 'Z',
    multipleStatements: true, // allowed ONLY in this trusted admin script, never in the app pool
    // Same rule as the app (see src/config.js): cloud MySQL hosts require TLS.
    ...(process.env.DB_SSL === 'true' && { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
  });
  try {
    await conn.query("SET time_zone = '+00:00'"); // OR#9: seed timestamps in UTC, same as the app
    await conn.query(sql);
    console.log(`✔ Ran ${path.basename(file)} against \`${dbName}\``);
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error(`✘ Failed: ${err.code || ''} ${err.message}`);
  process.exit(1);
});
