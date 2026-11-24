// Registration page. FR-001 register · FR-002 field-level validation errors · FR-003 verification notice
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import FormField from '../components/FormField.jsx'
import '../styles/auth.css'

export default function Register() {
  const [form, setForm] = useState({ displayName: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setMessage('')
    try {
      await api.post('/auth/register', form)
      setDone(true)
    } catch (err) {
      setErrors(err.errors) // the server names each bad field
      setMessage(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <section className="auth-card card">
        <h1>Check your email</h1>
        <div className="alert alert--success" role="status">
          We sent a verification link to <strong>{form.email}</strong>. Open it within 24 hours to activate your account.
        </div>
        <p className="field__hint">
          Prototype note: no real email is sent. The link is printed in the terminal running the server.
        </p>
        <Link to="/login">Go to log in</Link>
      </section>
    )
  }

  return (
    <section className="auth-card card">
      <h1>Create your account</h1>
      {message && <div className="alert alert--error" role="alert">{message}</div>}
      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField label="Display name" value={form.displayName} onChange={update('displayName')} error={errors.displayName} maxLength={60} autoComplete="nickname" required />
        <FormField label="Towson email" type="email" value={form.email} onChange={update('email')} error={errors.email} hint="@students.towson.edu or @towson.edu" autoComplete="email" required />
        <FormField label="Password" type="password" value={form.password} onChange={update('password')} error={errors.password} hint="At least 15 characters. Spaces are allowed, so a short phrase works well." autoComplete="new-password" required />
        <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-card__switch">Already have an account? <Link to="/login">Log in</Link></p>
    </section>
  )
}
