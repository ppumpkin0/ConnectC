// Confirmation dialog shown before every delete or cancel (SR#2: name the affected item and require
// an explicit confirmation). Built by us on the browser's native <dialog> element, NOT window.confirm
// or a UI library. showModal() gives us accessibility for free:
//   - focus moves into the dialog and stays there (keyboard users can't tab "behind" it)
//   - Escape closes it, and screen readers announce it as a dialog
//
// Usage:
//   <ConfirmDialog open={open} title="Delete post?" message="This removes …" confirmLabel="Delete post"
//                  onConfirm={async () => { await api.delete(...) }} onCancel={() => setOpen(false)} />
// If onConfirm throws, the error is shown inside the dialog and it stays open.
import { useEffect, useRef, useState } from 'react'
import '../styles/dialog.css'

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel, children }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Open or close the native dialog when the `open` prop changes
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setError('')
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleConfirm = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    // onCancel fires when the user presses Escape. We route it through our own handler.
    <dialog ref={ref} className="confirm-dialog" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); if (!busy) onCancel() }}>
      <h2 id="confirm-title">{title}</h2>
      <p>{message}</p>
      {children}
      {error && <div className="alert alert--error" role="alert">{error}</div>}
      <div className="confirm-dialog__actions">
        <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={busy} autoFocus>
          Keep it
        </button>
        <button type="button" className={`btn ${danger ? 'btn--danger' : ''}`} onClick={handleConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
