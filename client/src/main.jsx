// Entry point: mounts React into <div id="root"> in index.html.
// CSS ORDER MATTERS: global styles are imported BEFORE App, so page-specific CSS (imported by each
// page inside App) loads later and can override the base rules. Tokens → base → layout → pages.
import './styles/variables.css'
import './styles/base.css'
import './styles/layout.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter turns URL paths like /orgs into pages without full page reloads */}
    <BrowserRouter>
      {/* AuthProvider makes the logged-in user available to every page */}
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
