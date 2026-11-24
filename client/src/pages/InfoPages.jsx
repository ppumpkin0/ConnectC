// Footer pages: Help (with Community Guidelines and Report a Concern), Terms of Service, Privacy Policy, 404.
// OR#4: linked from every page footer. SR#1: says plainly that this is NOT an emergency service.
// PROTOTYPE TEXT: the real Terms/Privacy wording needs team and university approval (TBD-05).
import { Link } from 'react-router-dom'
import '../styles/pages.css'

const EMERGENCY = (
  <div className="alert alert--error" role="note">
    <strong>Campus Finder is not an emergency service.</strong> If you or someone else is in danger, call 911 or Towson
    University Police. Don’t use Campus Finder to report emergencies.
  </div>
)

export function Help() {
  return (
    <article className="prose">
      <h1>Help</h1>
      {EMERGENCY}
      <h2>Getting started</h2>
      <ul>
        <li><strong>Create an account:</strong> register with your @students.towson.edu or @towson.edu email, then open the verification link.</li>
        <li><strong>Find organizations:</strong> use <Link to="/orgs">Organizations</Link> to search by name, category, or keyword.</li>
        <li><strong>Events:</strong> <Link to="/events">Events</Link> lists upcoming events. Filter by date and category.</li>
        <li><strong>Posting:</strong> share announcements and questions on the <Link to="/feed">Feed</Link>.</li>
        <li><strong>Add your organization:</strong> log in and choose “Request a listing.” An admin reviews it.</li>
      </ul>
      <h2 id="guidelines">Community Guidelines</h2>
      <ul>
        <li>Be respectful. No hate speech, harassment, threats, or bigotry.</li>
        <li>Post accurate information. You’re responsible for what you post.</li>
        <li>No spam, scams, or advertising unrelated to campus life.</li>
        <li>Respect privacy. Don’t share other people’s personal information.</li>
      </ul>
      <h2 id="report">Report a Concern</h2>
      <p>
        To report content that breaks these guidelines, contact the Campus Finder team. In-app reporting of posts and
        events is coming in a later release.
      </p>
      {EMERGENCY}
    </article>
  )
}

export function Terms() {
  return (
    <article className="prose">
      <h1>Terms of Service</h1>
      <p className="alert alert--success">Prototype draft for COSC 412. Not yet approved for real use.</p>
      <h2>Who can use Campus Finder</h2>
      <p>Campus Finder is for Towson University students, faculty, and staff with a valid Towson email address.</p>
      <h2>Your content</h2>
      {/* OR#5 */}
      <p>
        You own the content you post. By posting, you give Campus Finder permission to display it to other users of the
        service. You’re responsible for making sure your content is accurate and follows the Community Guidelines.
      </p>
      <h2>Acceptable use</h2>
      <p>Follow the <Link to="/help#guidelines">Community Guidelines</Link>. We may remove content or suspend accounts that don’t.</p>
    </article>
  )
}

export function Privacy() {
  return (
    <article className="prose">
      <h1>Privacy Policy</h1>
      <p className="alert alert--success">Prototype draft for COSC 412. Not yet approved for real use.</p>
      <h2>What we collect</h2>
      <p>Your display name, Towson email, password (stored only as a secure hash), and any profile details you choose to add: major, interests, and clubs.</p>
      <h2>How we use it</h2>
      <p>Only to run Campus Finder: signing you in, showing your profile and posts, and listing the organizations you manage. We don’t sell your data or show ads.</p>
      <h2>Deleting your account</h2>
      <p>You can delete your account at any time from <Link to="/profile">your profile</Link>. Your profile and personal posts are removed.</p>
    </article>
  )
}

export function NotFound() {
  return (
    <section className="prose">
      <h1>Page not found</h1>
      <p>We couldn’t find that page. <Link to="/">Go to the home page</Link>.</p>
    </section>
  )
}
