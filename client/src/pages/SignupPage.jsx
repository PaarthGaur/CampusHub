import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function SignupPage() {
  const { signup } = useContext(AuthContext);

  const [fullname, setFullname] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');
  const [semester, setSemester] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync Year & Semester using SyntheticBaseEvent (e.target.value)
  function handleYearChange(e) {
    const val = e.target.value;
    setYear(val);
    const y = parseInt(val, 10);
    if (!Number.isNaN(y)) {
      setSemester(String((y - 1) * 2 + 1));
    }
  }

  function handleSemesterChange(e) {
    const val = e.target.value;
    setSemester(val);
    const s = parseInt(val, 10);
    if (!Number.isNaN(s)) {
      setYear(String(Math.ceil(s / 2)));
    }
  }

  // Form submission handler using SyntheticBaseEvent
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match!');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (!terms) {
      setError('Please accept the Terms & Conditions.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signup({
        name: fullname.trim(),
        username: username.trim() || (email ? email.split('@')[0] : 'student'),
        email: email.trim(),
        password,
        department: course || 'Computer Science & AI',
        semester: Number(semester) || 4
      });

      if (res?.status === 'success') {
        window.location.assign('/dashboard');
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err) {
      setError(err.message || 'Failed to create account. Please try again.');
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
            <h1>Create Account</h1>
            <p>Join the student community today.</p>
          </div>

          {error && (
            <div className="modal_error" style={{ display: 'block', marginBottom: '14px' }}>
              {error}
            </div>
          )}

          <form className="signup-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="fullname">Full Name</label>
              <input
                type="text"
                id="fullname"
                name="fullname"
                placeholder="Enter your full name"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Enter your university email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="academic-row">
              <div className="input-group">
                <label htmlFor="course">Course</label>
                <select
                  id="course"
                  name="course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Select Course
                  </option>
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="ME">Mechanical</option>
                  <option value="CIVIL">Civil</option>
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="year">Year</label>
                <select id="year" name="year" value={year} onChange={handleYearChange} required>
                  <option value="" disabled>
                    Select Year
                  </option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="semester">Semester</label>
                <select
                  id="semester"
                  name="semester"
                  value={semester}
                  onChange={handleSemesterChange}
                  required
                >
                  <option value="" disabled>
                    Select Semester
                  </option>
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                  <option value="5">Semester 5</option>
                  <option value="6">Semester 6</option>
                  <option value="7">Semester 7</option>
                  <option value="8">Semester 8</option>
                </select>
              </div>
            </div>

            <div className="password-row">
              <div className="input-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Create a password (min 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label htmlFor="confirm-password">Confirm Password</label>
                <input
                  type="password"
                  id="confirm-password"
                  name="confirm-password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="terms">
              <input
                type="checkbox"
                id="terms"
                name="terms"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                required
              />
              <label htmlFor="terms">
                I agree to the <a href="#terms">Terms &amp; Conditions</a>
              </label>
            </div>

            <button type="submit" className="signup-button" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="login-text">
            <p>
              Already have an account? <Link to="/login">Login</Link>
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

