import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function LoginPage() {
  const { login, isLoggedIn } = useContext(AuthContext);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // React Form Handler: `e` is a SyntheticBaseEvent provided by React
  async function handleSubmit(e) {
    e.preventDefault(); // Prevents browser full-page reload on form submit
    setError('');

    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setError('Please enter both your email/username and password.');
      return;
    }

    const emailAttempt = trimmed.includes('@')
      ? trimmed
      : `${trimmed.replace(/\s+/g, '').toLowerCase()}@campushub.edu`;

    setSubmitting(true);
    try {
      const res = await login(emailAttempt, password);
      if (res?.status === 'success') {
        window.location.assign('/dashboard');
      } else {
        setError(res?.message || 'Invalid credentials.');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-container">
      <section className="signup-card">
        <div className="form-section">
          <Link to="/" className="brand">
            <div className="brand-logo">C</div>
            <span className="brand-name">
              Campus<span>Hub</span>
            </span>
          </Link>

          <div className="form-header">
            <h1>Welcome Back!</h1>
            <p>Glad to have you back with us.</p>
          </div>

          {isLoggedIn && (
            <p style={{ marginBottom: '14px', fontSize: '14px', color: '#2563EB' }}>
              You are already signed in.{' '}
              <Link to="/dashboard" style={{ fontWeight: 'bold', textDecoration: 'underline' }}>
                Go to Dashboard →
              </Link>
            </p>
          )}

          {error && (
            <div className="modal_error" style={{ display: 'block', marginBottom: '14px' }}>
              {error}
            </div>
          )}

          <form className="signup-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="identifier">Email or Username</label>
              <input
                type="text"
                id="identifier"
                name="identifier"
                placeholder="Enter your email or username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="password-row">
              <div className="input-group" style={{ width: '100%' }}>
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="signup-button" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="login-text">
            <p>
              Do not have an account? <Link to="/signup">Sign Up</Link>
            </p>
          </div>
        </div>

        <aside className="visual-section">
          <div className="circle circle-one"></div>
          <div className="circle circle-two"></div>
          <div className="circle circle-three"></div>

          <div className="visual-content">
            <div className="learning-icon">🎓</div>
            <span className="visual-label">CAMPUSHUB</span>
            <h2>
              Your learning
              <br />
              journey starts here.
            </h2>
            <p>Connect, learn, collaborate and make your university experience better.</p>
          </div>

          <div className="visual-card">
            <div className="mini-icon">✦</div>
            <div>
              <strong>Learn. Connect. Grow.</strong>
              <span>Everything students need in one place.</span>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

