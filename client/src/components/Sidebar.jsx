import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Sidebar({ activePage }) {
  // useContext hook reads global auth state without props drilling
  const { isLoggedIn, logout } = useContext(AuthContext);

  return (
    <aside className="sidebar">
      <Link to="/" className="logo">
        <div className="logo-icon">📚</div>
        <span>CampusHub</span>
      </Link>

      <nav>
        <p className="nav-title">MAIN</p>

        {/* Link from react-router-dom enables client-side navigation without page reload */}
        <Link
          to="/dashboard"
          className={`nav-link ${activePage === 'dashboard' ? 'active' : ''}`}
        >
          <span>⌂</span>
          Dashboard
        </Link>

        <Link
          to="/subjects"
          className={`nav-link ${activePage === 'subjects' ? 'active' : ''}`}
        >
          <span>📚</span>
          Subjects
        </Link>

        <Link
          to="/notes"
          className={`nav-link ${activePage === 'notes' ? 'active' : ''}`}
        >
          <span>📄</span>
          Resources
        </Link>

        <Link
          to="/bookmarks"
          className={`nav-link ${activePage === 'bookmarks' ? 'active' : ''}`}
        >
          <span>🔖</span>
          Bookmarks
        </Link>

        <p className="nav-title">AI TOOLS</p>

        <span
          className="nav-link is-upcoming nav-link--disabled"
          role="link"
          aria-disabled="true"
          tabIndex={-1}
          title="Coming Soon"
        >
          <span>✦</span>
          AI Study Assistant
          <small className="upcoming-badge badge-upcoming">UPCOMING</small>
        </span>

        <span
          className="nav-link is-upcoming nav-link--disabled"
          role="link"
          aria-disabled="true"
          tabIndex={-1}
          title="Coming Soon"
        >
          <span>✓</span>
          AI Quiz
          <small className="upcoming-badge badge-upcoming">UPCOMING</small>
        </span>

        <p className="nav-title">COMMUNITY</p>

        <span
          className="nav-link is-upcoming nav-link--disabled"
          role="link"
          aria-disabled="true"
          tabIndex={-1}
          title="Coming Soon"
        >
          <span>💬</span>
          Discussions
          <small className="upcoming-badge badge-upcoming">UPCOMING</small>
        </span>

        <span
          className="nav-link is-upcoming nav-link--disabled"
          role="link"
          aria-disabled="true"
          tabIndex={-1}
          title="Coming Soon"
        >
          <span>🏆</span>
          Leaderboard
          <small className="upcoming-badge badge-upcoming">UPCOMING</small>
        </span>
      </nav>

      <div className="sidebar-bottom">
        {/* Fragment groups Settings and Auth links without adding extra wrapper divs */}
        <>
          <Link
            to="/settings"
            className={`nav-link ${activePage === 'settings' ? 'active' : ''}`}
          >
            <span>⚙</span>
            Settings
          </Link>

          {/* Conditional Rendering: show Logout when signed in, Login when guest */}
          {isLoggedIn ? (
            <Link to="/login" className="nav-link logout" onClick={logout}>
              <span>↪</span>
              Logout
            </Link>
          ) : (
            <Link to="/login" className="nav-link">
              <span>↪</span>
              Login
            </Link>
          )}
        </>
      </div>
    </aside>
  );
}

