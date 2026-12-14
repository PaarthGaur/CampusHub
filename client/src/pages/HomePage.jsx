import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const STUDY_QUOTES = [
  'Small consistent study sessions build lasting mastery.',
  'Organize your notes today so exam week feels effortless.',
  'Great engineers learn by building and sharing knowledge.',
  'Focus on concepts first, and problem-solving follows naturally.'
];

export default function HomePage() {
  const { isLoggedIn } = useContext(AuthContext);
  const [quoteIndex, setQuoteIndex] = useState(0);

  // Rotate welcome study quote every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % STUDY_QUOTES.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="landing-page">
      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          📚 CampusHub
        </a>

        <ul className="nav_links">
          <li>
            <a href="#home">Home</a>
          </li>
          <li>
            <Link to="/notes">Resources</Link>
          </li>
          <li>
            <Link to="/subjects">Subjects</Link>
          </li>

          {/* Conditional Rendering using Fragment */}
          {isLoggedIn ? (
            <li>
              <Link to="/dashboard" className="login_btn">
                Dashboard
              </Link>
            </li>
          ) : (
            <>
              <li>
                <Link to="/login">Login</Link>
              </li>
              <li>
                <Link to="/signup" className="login_btn">
                  Sign Up
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero_content">
          <div className="hero_badge">✨ Built for students, by students</div>

          <h1>
            Your Campus.
            <br />
            <span>Your Knowledge.</span>
          </h1>

          <div className="hero_badge">
            <span>{STUDY_QUOTES[quoteIndex]}</span>
          </div>

          <p className="hero_description">
            Discover study resources, previous-year papers, useful learning
            material, and smarter ways to prepare — all in one place.
          </p>

          <div className="hero_buttons">
            <Link to="/notes" className="primary_btn">
              Explore Resources →
            </Link>
            <Link to="/subjects" className="secondary_btn">
              📚 Browse Subjects
            </Link>
          </div>

          <div className="hero_stats">
            <div>
              <strong>500+</strong>
              <span>Study Resources</span>
            </div>
            <div>
              <strong>20+</strong>
              <span>Subjects</span>
            </div>
            <div>
              <strong>24/7</strong>
              <span>Student Access</span>
            </div>
          </div>
        </div>

        <div className="hero_visual">
          <div className="floating_card card_one">
            📖
            <strong>Study Resources</strong>
            <span>Notes &amp; PYQs</span>
          </div>

          <div className="floating_card card_two">
            🔖
            <strong>Bookmarks</strong>
            <span>Save for exams</span>
          </div>

          <div className="floating_card card_three">
            🎯
            <strong>Your Progress</strong>
            <span>Keep improving</span>
          </div>

          <div className="hero_circle">
            <span>📚</span>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features section" id="features">
        <div className="section_heading">
          <p className="section_label">WHY CAMPUSHUB?</p>
          <h2>Everything You Need to Learn Better</h2>
          <p>
            One simple place for your resources, subjects, bookmarks, and
            semester preparation.
          </p>
        </div>

        <div className="feature_grid">
          <div className="feature_card">
            <div className="feature_icon blue_icon">📖</div>
            <h3>Study Resources</h3>
            <p>
              Find notes, previous-year papers, presentations and useful study
              material.
            </p>
            <Link to="/notes">Explore →</Link>
          </div>

          <div className="feature_card ai_card">
            <div className="feature_icon teal_icon">📚</div>
            <h3>Semester Subjects</h3>
            <p>
              Browse subjects organized by semester, credits, and department.
            </p>
            <Link to="/subjects">View Subjects →</Link>
          </div>

          <div className="feature_card">
            <div className="feature_icon yellow_icon">🔖</div>
            <h3>Saved Bookmarks</h3>
            <p>
              Bookmark important lecture notes and subjects for quick revision.
            </p>
            <Link to="/bookmarks">My Bookmarks →</Link>
          </div>

          <div className="feature_card">
            <div className="feature_icon blue_icon">🎯</div>
            <h3>Personalized Learning</h3>
            <p>
              Track your semester curriculum and manage your student profile.
            </p>
            <Link to={isLoggedIn ? '/dashboard' : '/signup'}>Get Started →</Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer_main">
          <div className="footer_brand">
            <a href="#home" className="footer_logo">
              📘 CampusHub
            </a>
            <p>Your University Knowledge Hub</p>
          </div>

          <div className="footer_links">
            <Link to="/">Home</Link>
            <Link to="/notes">Resources</Link>
            <Link to="/subjects">Subjects</Link>
            <Link to="/dashboard">Dashboard</Link>
          </div>
        </div>

        <div className="footer_bottom">
          <p>© 2026 CampusHub. All rights reserved.</p>
          <p>Built for students, by students.</p>
        </div>
      </footer>
    </div>
  );
}

