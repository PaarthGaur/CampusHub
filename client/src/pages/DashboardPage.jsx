import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';

const CARD_COLORS = ['blue', 'teal', 'purple', 'yellow', 'red', 'green'];

export default function DashboardPage() {
  const { user, isLoggedIn } = useContext(AuthContext);

  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [bookmarkedNoteIds, setBookmarkedNoteIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const userSemester = user?.semester
    ? parseInt(String(user.semester).replace(/\D/g, ''), 10)
    : null;

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        // 1. Load subjects (user semester first, fallback to all)
        let fetchedSubjects = [];
        if (userSemester) {
          const semRes = await CampusAPI.getSubjects({ semester: userSemester });
          fetchedSubjects = semRes?.data?.subjects || [];
        }
        if (fetchedSubjects.length === 0) {
          const allRes = await CampusAPI.getSubjects();
          fetchedSubjects = allRes?.data?.subjects || [];
        }
        setSubjects(fetchedSubjects);

        // 2. Load recent recommended notes
        const notesRes = await CampusAPI.getNotes({ limit: 4, sort: '-createdAt' });
        setNotes(notesRes?.data?.notes || []);

        // 3. Load user bookmarks if logged in
        if (isLoggedIn) {
          const bmRes = await CampusAPI.getBookmarks();
          const list = bmRes?.data?.bookmarks || [];
          const ids = list
            .map((b) => (b.note?._id ? String(b.note._id) : b.note ? String(b.note) : null))
            .filter(Boolean);
          setBookmarkedNoteIds(ids);
        } else {
          setBookmarkedNoteIds([]);
        }
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [userSemester, isLoggedIn]);

  // Virtual DOM updates only the changed bookmark icon when state updates
  async function handleToggleBookmark(noteId) {
    if (!isLoggedIn) {
      alert('Please log in to save bookmarks.');
      return;
    }

    try {
      const res = await CampusAPI.toggleBookmark(noteId, null);
      const isBookmarked = Boolean(res?.bookmarked);
      setBookmarkedNoteIds((prev) =>
        isBookmarked
          ? [...prev, String(noteId)]
          : prev.filter((id) => id !== String(noteId))
      );
    } catch (err) {
      alert(err.message || 'Failed to update bookmark.');
    }
  }

  // Client-side search filtering demonstrates Virtual DOM diffing cleanly
  const filteredSubjects = subjects.filter((s) =>
    `${s.name} ${s.code}`.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const filteredNotes = notes.filter((n) =>
    `${n.title} ${n.description || ''}`.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  return (
    <DashboardLayout
      activePage="dashboard"
      mainClassName="main-content"
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search subjects, notes, resources..."
    >
      <div className="content">
        {/* WELCOME */}
        <section className="welcome">
          <div>
            <p className="hello">Good morning 👋</p>
            <h1>Your Semester Dashboard</h1>
            <p>
              Everything you need for your current semester, all in one place.
            </p>
          </div>

          <div className="semester-badge">
            <span>CURRENT SEMESTER</span>
            <strong>{userSemester ? `Semester ${userSemester}` : 'All Semesters'}</strong>
          </div>
        </section>

        {/* SUBJECTS */}
        <section className="subjects-section">
          <div className="section-heading">
            <div>
              <h2>Your Subjects</h2>
              <p>Select a subject to explore its resources.</p>
            </div>
            <span className="subject-count">{filteredSubjects.length} Subjects</span>
          </div>

          {loading ? (
            <p style={{ padding: '20px 0', color: 'var(--muted, #64748B)' }}>
              Loading subjects...
            </p>
          ) : error ? (
            <p style={{ padding: '20px 0', color: '#dc2626' }}>{error}</p>
          ) : filteredSubjects.length === 0 ? (
            <p style={{ padding: '20px 0', color: 'var(--muted, #64748B)' }}>
              No subjects found.
            </p>
          ) : (
            <div className="subject-grid">
              {filteredSubjects.map((subject, i) => {
                const iconText = (subject.code || subject.name || 'SU')
                  .substring(0, 2)
                  .toUpperCase();
                const colorClass = CARD_COLORS[i % CARD_COLORS.length];

                return (
                  <Link
                    key={subject._id}
                    to={`/subject-details?id=${encodeURIComponent(subject._id)}`}
                    className="subject-card"
                  >
                    <div className={`subject-icon ${colorClass}`}>{iconText}</div>
                    <div className="subject-info">
                      <span className="subject-code">{subject.code}</span>
                      <h3>{subject.name}</h3>
                      <p>
                        Semester {subject.semester || 1} • {subject.credits || 4} Credits
                      </p>
                    </div>
                    <span className="arrow">→</span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* LOWER GRID */}
        <div className="main-grid">
          <div className="left-column">
            {/* RECOMMENDED */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Recommended For You</h2>
                  <p>Popular resources from your semester.</p>
                </div>
                <Link to="/notes">View all →</Link>
              </div>

              <div className="recommended-grid">
                {!loading && filteredNotes.length === 0 ? (
                  <p style={{ padding: '20px 0', color: 'var(--muted, #64748B)', gridColumn: '1 / -1' }}>
                    No resources uploaded yet. Check back soon!
                  </p>
                ) : (
                  filteredNotes.map((note) => {
                    const isBookmarked = bookmarkedNoteIds.includes(String(note._id));
                    const isTeacher =
                      note.author?.role === 'faculty' || note.author?.role === 'admin';
                    const tagClass = isTeacher ? 'teacher' : 'student';
                    const tagLabel = isTeacher
                      ? 'TEACHER'
                      : note.fileType?.toUpperCase() || 'STUDENT';
                    const authorName = note.author?.name || 'Faculty / Student';
                    const initials =
                      authorName
                        .trim()
                        .split(/\s+/)
                        .map((p) => p[0])
                        .join('')
                        .substring(0, 2)
                        .toUpperCase() || 'U';
                    const subjectTitle =
                      note.subject?.name || note.subject?.code || 'Course Material';

                    return (
                      <article key={note._id} className="resource-card">
                        <div className="resource-top">
                          <span className={`resource-tag ${tagClass}`}>{tagLabel}</span>
                          <button
                            type="button"
                            className={`bookmark-btn ${isBookmarked ? 'active' : ''}`}
                            onClick={() => handleToggleBookmark(note._id)}
                            title={isBookmarked ? 'Remove bookmark' : 'Bookmark resource'}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '18px',
                              cursor: 'pointer'
                            }}
                          >
                            {isBookmarked ? '🔖' : '♡'}
                          </button>
                        </div>
                        <h3>{note.title}</h3>
                        <p>{note.description || 'Course study notes and materials.'}</p>
                        <div className="resource-author">
                          <div className={`mini-avatar ${isTeacher ? 'teacher-avatar' : ''}`}>
                            {initials}
                          </div>
                          <div>
                            <strong>{authorName}</strong>
                            <span>{subjectTitle}</span>
                          </div>
                        </div>
                        <div className="resource-footer">
                          <span>📥 {note.downloadCount || 0} downloads</span>
                          <span>📑 Unit {note.unit || 1}</span>
                          {note.fileUrl ? (
                            <a
                              href={CampusAPI.getDownloadUrl(note.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                marginLeft: 'auto',
                                color: 'var(--primary, #2563EB)',
                                fontWeight: 600
                              }}
                            >
                              Open →
                            </a>
                          ) : (
                            <Link
                              to="/notes"
                              style={{
                                marginLeft: 'auto',
                                color: 'var(--primary, #2563EB)',
                                fontWeight: 600
                              }}
                            >
                              Open →
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            {/* QUICK ACCESS */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Quick Access</h2>
                  <p>Useful tools for your semester.</p>
                </div>
              </div>

              <div className="quick-grid">
                <Link to="/notes" className="quick-card">
                  <div className="quick-icon blue">📄</div>
                  <div>
                    <h3>Previous Year Papers</h3>
                    <p>Find papers by subject and semester.</p>
                  </div>
                  <span>→</span>
                </Link>

                <div
                  className="quick-card is-upcoming"
                  role="link"
                  aria-disabled="true"
                  tabIndex={-1}
                  title="Coming Soon"
                >
                  <div className="quick-icon teal">✦</div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <h3 style={{ marginBottom: 0 }}>Generate AI Quiz</h3>
                      <small className="upcoming-badge badge-upcoming">UPCOMING</small>
                    </div>
                    <p>Practice using your study material.</p>
                  </div>
                  <span>→</span>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <aside className="right-column">
            <section className="ai-card is-upcoming" aria-disabled="true" title="Coming Soon">
              <div className="ai-symbol">✦</div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px'
                }}
              >
                <span>EASYLEARN AI</span>
                <small
                  className="upcoming-badge badge-upcoming"
                  style={{
                    background: 'rgba(226, 232, 240, 0.2)',
                    color: '#E2E8F0',
                    borderColor: 'rgba(226, 232, 240, 0.3)'
                  }}
                >
                  UPCOMING
                </small>
              </div>
              <h2>Your personal study assistant.</h2>
              <p>
                Ask questions, summarize notes, generate quizzes and understand
                difficult topics.
              </p>
              <button
                type="button"
                disabled
                className="is-upcoming-btn"
                aria-disabled="true"
                tabIndex={-1}
              >
                Ask AI →
              </button>
            </section>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}

