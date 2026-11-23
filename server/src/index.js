// Entry point: starts the HTTP server. Kept separate from app.js so tests can use the app without a port.
const app = require('./app');
const config = require('./config');

app.listen(config.port, () => {
  console.log(`Campus Finder API listening on http://localhost:${config.port} (${config.env})`);
});
