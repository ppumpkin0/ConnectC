// Date/time helpers (OR#9).
// The API always sends UTC ISO strings, e.g. "2026-11-25T23:00:00.000Z".
// We DISPLAY them in Towson's time zone (America/New_York, DST-aware) as MM/DD/YYYY and 12-hour time.

const DISPLAY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const DATE_ONLY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
})

// "2026-11-25T23:00:00Z" → "11/25/2026, 6:00 PM"
export function formatDateTime(iso) {
  return iso ? DISPLAY.format(new Date(iso)) : ''
}

// "2026-11-25T23:00:00Z" → "11/25/2026"
export function formatDate(iso) {
  return iso ? DATE_ONLY.format(new Date(iso)) : ''
}

// Parts for the event "calendar tile": { month: 'NOV', day: '25' } in Towson time
export function dateTile(iso) {
  const d = new Date(iso)
  return {
    month: new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short' }).format(d).toUpperCase(),
    day: new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', day: 'numeric' }).format(d),
  }
}

// <input type="datetime-local"> works in the browser's local time with no zone, e.g. "2026-11-25T18:00".
// UTC ISO → that format (for pre-filling the edit form)
export function toDatetimeLocal(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// "2026-11-25T18:00" (local) → UTC ISO for the API. Returns '' if empty or invalid.
export function fromDatetimeLocal(value) {
  if (!value) return ''
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString()
}

// <input type="date"> "2026-11-25" → start/end of that local day as UTC ISO (for event date filters)
export const dayStartIso = (value) => (value ? new Date(`${value}T00:00:00`).toISOString() : '')
export const dayEndIso = (value) => (value ? new Date(`${value}T23:59:59.999`).toISOString() : '')
