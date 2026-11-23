// Fixed category lists. The server rejects anything not in these lists, and the React forms
// load them from the API so the two can never disagree.
const ORG_CATEGORIES = ['Academic', 'Arts', 'Cultural', 'Greek', 'Professional', 'Recreation', 'Service', 'Sports & Rec', 'Other'];
const POST_CATEGORIES = ['Announcement', 'General', 'Question', 'Opportunity', 'Lost & Found', 'Event Recap'];
const EVENT_CATEGORIES = ['Academic', 'Arts', 'Career', 'Cultural', 'Recreation', 'Service', 'Social', 'Sports & Rec', 'Other'];

// PR#4: at most 50 records per list response
const PAGE_SIZE = 50;

module.exports = { ORG_CATEGORIES, POST_CATEGORIES, EVENT_CATEGORIES, PAGE_SIZE };
