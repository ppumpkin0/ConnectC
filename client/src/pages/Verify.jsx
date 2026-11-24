// Email verification landing page (FR-003). The link looks like /verify?token=abc...
// This page sends the token to the server with POST, which activates the account.
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import '../styles/auth.css'

export default function Verify() {
  const [params] = useSearchParams()
  const [state, setState] = useState({ status: 'working', message: 'Verifying your email…' })
  // React StrictMode runs effects twice in development. Tokens are single-use, so a second
  // request would fail and show an error. This ref makes sure we only send once.
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    api
      .post('/auth/verify', { token: params.get('token') || '' })
      .then((data) => setState({ status: 'ok', message: data.message }))
      .catch((err) => setState({ status: 'error', message: err.message }))
  }, [params])

  return (
    <section className="auth-card card">
      <h1>Email verification</h1>
      <div
        className={`alert ${state.status === 'error' ? 'alert--error' : 'alert--success'}`}
        role={state.status === 'error' ? 'alert' : 'status'}
      >
        {state.message}
      </div>
      {state.status === 'ok' && <Link className="btn" to="/login">Log in</Link>}
      {state.status === 'error' && <Link to="/register">Register again</Link>}
    </section>
  )
}
