// Central config: reads .env once, so the rest of the code never touches process.env directly.
// TR#1: deployment is driven by environment variables. SC#9: credentials stay out of source code.
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const isTest = process.env.NODE_ENV === 'test';

// Cloud MySQL hosts (e.g. TiDB Cloud) only accept encrypted connections. DB_SSL=true turns on TLS
// and checks the server's certificate. Leave it unset for a local MySQL on your own laptop.
const dbSsl = process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined;

function required(name) {
  const value = process.env[name];
  if (!value) {
    // Name the missing variable but never print its value (SC#10).
    throw new Error(`Missing required environment variable: ${name} (see .env.example)`);
  }
  return value;
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT) || 3001,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    // Tests use a separate database so they can't overwrite demo data.
    database: isTest ? required('DB_NAME_TEST') : required('DB_NAME'),
    ...(dbSsl && { ssl: dbSsl }),
  },
  session: {
    secret: required('SESSION_SECRET'),
    idleMs: Number(process.env.SESSION_IDLE_MS) || 30 * 60 * 1000, // SC#5: 30-minute idle expiry
  },
};
