// The page shell shared by every page: skip link, header, main nav, content area, footer.
// Matches SRS §3.1: main menu = Feed, Events, Organizations, Sports, Following.
// <Outlet /> is where React Router renders the current page.
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const NAV_ITEMS = [
  { to: '/feed', label: 'Feed' },
  { to: '/events', label: 'Events' },
  { to: '/orgs', label: 'Organizations', short: 'Orgs' }, // "Orgs" on phones so all 5 fit at 320px
  { to: '/sports', label: 'Sports' },
  { to: '/following', label: 'Following' },
]

export default function Layout() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout() // FR-006
    navigate('/login')
  }

  return (
    <div className="app">
      {/* SQ#1: keyboard users can jump straight past the navigation */}
      <a className="skip-link" href="#main">Skip to main content</a>

      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="brand">Campus Finder</Link>
          <div className="header-actions">
            {loading ? null : user ? (
              <>
                {user.role === 'admin' && <Link to="/admin">Admin</Link>}
                <Link to="/profile">{user.displayName}</Link>
                <button type="button" className="link-button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <nav className="main-nav" aria-label="Main">
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              {/* NavLink adds the "active" class and aria-current="page" on the current page */}
              <NavLink to={item.to}>
                {item.short ? (
                  <>
                    <span className="nav-label--long">{item.label}</span>
                    <span className="nav-label--short">{item.short}</span>
                  </>
                ) : item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main id="main" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <ul>
            <li><Link to="/help">Help</Link></li>
            <li><Link to="/help#guidelines">Community Guidelines</Link></li>
            <li><Link to="/terms">Terms of Service</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/help#report">Report a Concern</Link></li>
          </ul>
          {/* SR#1: not an emergency service */}
          <p>Campus Finder is not an emergency service. In an emergency call 911 or TU Police at 410-704-4444.</p>
          <p>© 2026 Team AAGE · COSC 412 prototype</p>
        </div>
      </footer>
    </div>
  )
}
