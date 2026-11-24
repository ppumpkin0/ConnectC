// One labeled form field with an optional hint and error message. Used by every form.
// Accessibility (SQ#1):
//   - <label htmlFor> is tied to the input, so clicking the label focuses the input and
//     screen readers announce the label
//   - aria-invalid + aria-describedby make screen readers read the error with the field
import { useId } from 'react'

export default function FormField({ label, error, hint, as = 'input', children, ...inputProps }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const Control = as // 'input' | 'textarea' | 'select'

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <span id={hintId} className="field__hint">{hint}</span>}
      <Control id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...inputProps}>
        {children}
      </Control>
      {error && <span id={errorId} className="field__error">{error}</span>}
    </div>
  )
}
