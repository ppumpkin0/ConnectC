// One shared MySQL connection pool for the whole app.
// A "pool" keeps a few open connections and lends them out per query, which is much
// faster than opening a new connection on every request.
//
// SC#8: every query in this project uses placeholders, e.g.
//   pool.query('SELECT * FROM users WHERE email = ?', [email])
// The driver sends the value separately from the SQL text, so user input can never
// change the meaning of the SQL. That prevents SQL injection.
const mysql = require('mysql2/promise');
const config = require('../config');

const pool = mysql.createPool({
  ...config.db,
  charset: 'utf8mb4', // OR#2: full Unicode, including emoji
  timezone: 'Z', // OR#9: read and write DATETIMEs as UTC; the browser converts to America/New_York
  waitForConnections: true,
  connectionLimit: 10,
});

// OR#9: make MySQL ITSELF work in UTC on every connection. `timezone: 'Z'` above only tells the
// driver how to convert JS Dates; without this line, DEFAULT CURRENT_TIMESTAMP would use the
// server's local zone (e.g. Eastern time on a laptop) and mix with UTC values.
pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

module.exports = pool;
