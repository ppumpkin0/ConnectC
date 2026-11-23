// Password hashing with Argon2id (SC#2).
//
// Hashing = a one-way scramble. We store the hash, never the password. At login we hash
// what the user typed and compare. Argon2id is deliberately slow and memory-hungry, which
// makes guessing millions of passwords from a stolen database very expensive.
// argon2 automatically creates a unique random "salt" for each hash, so two users with the
// same password still get different hashes.
const argon2 = require('argon2');

// Exactly the parameters SC#2 requires: >= 19 MiB memory, 2 iterations, parallelism 1.
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // KiB = 19 MiB
  timeCost: 2,
  parallelism: 1,
};

// SC#3: 15-128 characters, spaces allowed, no composition rules.
// (The common-password check is deferred until after Sprint 2.)
const MIN_LENGTH = 15;
const MAX_LENGTH = 128;

function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) return 'Password is required.';
  if (password.length < MIN_LENGTH) return `Password must be at least ${MIN_LENGTH} characters.`;
  if (password.length > MAX_LENGTH) return `Password must be at most ${MAX_LENGTH} characters.`;
  return null; // null = valid
}

function hashPassword(password) {
  return argon2.hash(password, OPTIONS);
}

async function verifyPassword(hash, password) {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false; // malformed hash: treat as a failed login, never crash
  }
}

module.exports = { hashPassword, verifyPassword, validatePassword, MIN_LENGTH, MAX_LENGTH };
