// Wraps pages that need a logged-in user. Anonymous visitors are sent to /login, and after
// logging in they come back to the page they wanted.
// NOTE: this only improves the experience. Real security is on the SERVER (requireAuth, SC#4);
// someone who bypasses this component still gets 401 from the API.
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p>Loading…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (role && user.role !== role) {
    return (
      <section>
        <h1>Not allowed</h1>
        <p>You don’t have permission to view this page.</p>
      </section>
    )
  }
  return children
}
