// Runs before each test file. Setting NODE_ENV=test makes config.js use DB_NAME_TEST,
// so tests never touch the demo database.
process.env.NODE_ENV = 'test';
