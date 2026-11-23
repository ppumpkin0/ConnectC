// "Email" sender for the prototype (FR-003).
//
// PROTOTYPE TRADEOFF: real email needs an SMTP provider, which is TBD-02 and out of scope for the
// prototype. Instead of sending, we PRINT the verification link to the server terminal.
//   + no email account, cost, or spam-filter problems during the demo
//   - not secure for production: anyone who can read the server logs can see the link
//     (SC#10 forbids this in production; that's why it never runs when NODE_ENV=production)
//
// Every route calls sendVerificationEmail(), so switching to a real provider later means
// changing only this one file.
const config = require('../config');

// In tests, "sent" emails are collected here so a test can read the link.
const testOutbox = [];

async function sendVerificationEmail(toEmail, link) {
  if (config.isTest) {
    testOutbox.push({ to: toEmail, link });
    return;
  }
  if (config.isProduction) {
    // A real email provider would be called here. Never log the link in production (SC#10).
    console.warn('[mailer] No email provider configured; verification email not sent.');
    return;
  }
  console.log('\n────────── PROTOTYPE EMAIL (not actually sent) ──────────');
  console.log(`To: ${toEmail}`);
  console.log('Subject: Verify your Campus Finder account');
  console.log(`Open this link within 24 hours to activate your account:\n  ${link}`);
  console.log('──────────────────────────────────────────────────────────\n');
}

module.exports = { sendVerificationEmail, testOutbox };
