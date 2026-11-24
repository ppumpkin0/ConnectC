// The route table: which URL shows which page.
// Every route sits inside <Layout> so all pages share the header, nav, and footer.
// <ProtectedRoute> sends logged-out visitors to /login (the API enforces this too, SC#4).
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Placeholder from './pages/Placeholder.jsx'
import Home from './pages/Home.jsx'
import Register from './pages/Register.jsx'
import Login from './pages/Login.jsx'
import Verify from './pages/Verify.jsx'
import Profile from './pages/Profile.jsx'
import OrgDirectory from './pages/OrgDirectory.jsx'
import OrgDetail from './pages/OrgDetail.jsx'
import OrgForm from './pages/OrgForm.jsx'
import Admin from './pages/Admin.jsx'
import Feed from './pages/Feed.jsx'
import PostDetail from './pages/PostDetail.jsx'
import Events from './pages/Events.jsx'
import EventDetail from './pages/EventDetail.jsx'
import EventForm from './pages/EventForm.jsx'
import { Help, Terms, Privacy, NotFound } from './pages/InfoPages.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        {/* Sprint 1: accounts, profile, directory */}
        <Route path="register" element={<Register />} />
        <Route path="login" element={<Login />} />
        <Route path="verify" element={<Verify />} />
        <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="orgs" element={<OrgDirectory />} />
        <Route path="orgs/new" element={<ProtectedRoute><OrgForm /></ProtectedRoute>} />
        <Route path="orgs/:id" element={<OrgDetail />} />
        <Route path="orgs/:id/edit" element={<ProtectedRoute><OrgForm /></ProtectedRoute>} />
        <Route path="admin" element={<ProtectedRoute role="admin"><Admin /></ProtectedRoute>} />

        {/* Sprint 2: posts and events */}
        <Route path="feed" element={<Feed />} />
        <Route path="posts/:id" element={<PostDetail />} />
        <Route path="events" element={<Events />} />
        <Route path="events/new" element={<ProtectedRoute><EventForm /></ProtectedRoute>} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="events/:id/edit" element={<ProtectedRoute><EventForm /></ProtectedRoute>} />

        {/* Sprint 3 (not built yet) */}
        <Route path="sports" element={<Placeholder title="Sports scores" />} />
        <Route path="following" element={<Placeholder title="Following" />} />

        {/* Footer pages (OR#4, SR#1) */}
        <Route path="help" element={<Help />} />
        <Route path="terms" element={<Terms />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
