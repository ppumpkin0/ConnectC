// Previous / Next page controls for lists (PR#4: the API returns at most 50 items per page).
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn--secondary" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        ← Previous
      </button>
      <span aria-live="polite">Page {page} of {totalPages}</span>
      <button type="button" className="btn btn--secondary" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Next →
      </button>
    </nav>
  )
}
