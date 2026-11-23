// Login page. FR-004 login · FR-005 shows the server's generic error (never says which field was wrong)
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import FormField from '../components/FormField.jsx'
import '../styles/auth.css'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setErrors({})
    setMessage('')
    try {
      await login(form.email, form.password)
      // Go back to the page that sent us here (ProtectedRoute), or the directory
      navigate(location.state?.from || '/orgs', { replace: true })
    } catch (err) {
      setErrors(err.errors)
      setMessage(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-card card">
      <h1>Log in</h1>
      {message && <div className="alert alert--error" role="alert">{message}</div>}
      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField label="Towson email" type="email" value={form.email} onChange={update('email')} error={errors.email} autoComplete="email" required />
        <FormField label="Password" type="password" value={form.password} onChange={update('password')} error={errors.password} autoComplete="current-password" required />
        <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="auth-card__switch">New to Campus Finder? <Link to="/register">Create an account</Link></p>
    </section>
  )
}
