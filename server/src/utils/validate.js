// Small server-side validation helpers (SC#8: never trust the browser; always re-check on the server).
// Routes collect problems into an `errors` object keyed by field name, e.g.
//   { email: 'Use your Towson email', password: 'Password must be at least 15 characters.' }
// The React form shows each message next to its input (FR-027, FR-036 "identify the field to fix").
const { HttpError } = require('../middleware/errorHandler');

// FR-001/FR-002: only Towson addresses. Students use @students.towson.edu; faculty/staff use @towson.edu (US#17).
const TOWSON_EMAIL = /^[^\s@]+@(students\.)?towson\.edu$/i;
// General email shape for org contact emails (any domain)
const ANY_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Trim strings; turn anything else (undefined, numbers, objects) into ''
function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeEmail(value) {
  return clean(value).toLowerCase();
}

// Checks a required text field's presence and max length. Returns an error message or null.
function requiredText(value, label, max) {
  if (!value) return `${label} is required.`;
  if (value.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

// Checks an optional text field's max length.
function optionalText(value, label, max) {
  if (value && value.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

// Drops fields with no error; throws 400 with field-level messages if any remain.
function throwIfErrors(errors) {
  const real = Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));
  if (Object.keys(real).length > 0) {
    throw new HttpError(400, 'Please fix the highlighted fields.', real);
  }
}

// Parses a positive integer ID from a URL param; 404 if it isn't one.
function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Not found.');
  return id;
}

// PR#4: ?page=N → LIMIT/OFFSET values (50 per page)
function parsePage(value, pageSize) {
  const page = Math.max(1, Math.min(10000, Number.parseInt(value, 10) || 1));
  return { page, limit: pageSize, offset: (page - 1) * pageSize };
}

// Escapes % and _ so a search for "100%" matches literally inside LIKE '%...%'
function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// Optional positive integer (e.g. an orgId filter). Returns null when empty, NaN when invalid.
function optionalId(value) {
  if (value === undefined || value === null || value === '') return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : NaN;
}

module.exports = {
  parsePage,
  escapeLike,
  optionalId,
  TOWSON_EMAIL,
  ANY_EMAIL,
  clean,
  normalizeEmail,
  requiredText,
  optionalText,
  throwIfErrors,
  parseId,
};
