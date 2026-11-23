// Last stop for any error thrown in a route. Express 5 automatically forwards errors
// from async route handlers here, so routes don't need try/catch everywhere.
//
// SC#10: the client only ever gets a generic message. Stack traces, SQL, hashes, and
// tokens are never sent to the browser.

// A small error type routes can throw on purpose, e.g. throw new HttpError(403, 'Not allowed')
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // optional field-level errors: { email: 'Must be a Towson email' }
  }
}

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their 4 arguments
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, errors: err.errors });
  }
  // A body that isn't valid JSON
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  // Unexpected failure: log only the message and code server-side (no request bodies, so no passwords).
  console.error(`[error] ${req.method} ${req.originalUrl}: ${err.code || ''} ${err.message}`);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

module.exports = { errorHandler, HttpError };
