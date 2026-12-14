import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';

export default function SubjectDetailsPage() {
  const { isLoggedIn } = useContext(AuthContext);

  const [subject, setSubject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [notesCount, setNotesCount] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const params = new URLSearchParams(window.location.search);
  const subjectId = params.get('id');

  useEffect(() => {
    async function loadDetails() {
      if (!subjectId) {
        setError('No subject ID was provided.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const subRes = await CampusAPI.getSubject(subjectId);
        const doc = subRes?.data?.subject;
        if (!doc) {
          setError('Subject not found.');
          setLoading(false);
          return;
        }

        setSubject(doc);
        setNotesCount(subRes?.data?.notesCount ?? 0);

        const notesRes = await CampusAPI.getNotes({
          subject: doc._id,
          sort: '-createdAt'
        });
        setNotes(notesRes?.data?.notes || []);

        if (isLoggedIn) {
          const bmRes = await CampusAPI.getBookmarks();
          const list = bmRes?.data?.bookmarks || [];
          const ids = list
            .map((b) => (b.note?._id ? String(b.note._id) : b.note ? String(b.note) : null))
            .filter(Boolean);
          setBookmarkedIds(ids);
        }
      } catch (err) {
        setError(err.message || 'Failed to load subject details.');
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [subjectId, isLoggedIn]);

  async function handleToggleBookmark(noteId) {
    if (!isLoggedIn) {
      alert('Please log in to bookmark resources.');
      return;
    }

    try {
      const res = await CampusAPI.toggleBookmark(noteId, null);
      const bookmarked = Boolean(res?.bookmarked);
      setBookmarkedIds((prev) =>
        bookmarked ? [...prev, String(noteId)] : prev.filter((id) => id !== String(noteId))
      );
    } catch (err) {
      alert(err.message || 'Failed to update bookmark.');
    }
  }

  const units = [
    { num: 'UNIT 1', title: 'Core Fundamentals', desc: 'Introduction, key definitions, and foundational concepts.' },
    { num: 'UNIT 2', title: 'Architecture & Design', desc: 'System structure, models, and problem-solving techniques.' },
    { num: 'UNIT 3', title: 'Implementation & Practice', desc: 'Applied algorithms, hands-on workflows, and case studies.' },
    { num: 'UNIT 4', title: 'Exam Preparation', desc: 'Revision summaries, previous-year papers, and key questions.' }
  ];

  return (
    <DashboardLayout activePage="subjects" mainClassName="main-content">
      <div className="content">
        <div className="subject-page">
          <Link to="/subjects" className="subject-back">
            ← Back to Subjects
          </Link>

          {loading ? (
            <p style={{ padding: '20px 0', color: 'var(--muted, #64748B)' }}>
              Loading subject details...
            </p>
          ) : error ? (
            <p style={{ padding: '20px 0', color: '#dc2626' }}>{error}</p>
          ) : (
            <>
              <section className="subject-hero">
                <div className="subject-hero-content">
                  <span className="subject-code-large">{subject.code}</span>
                  <h1>{subject.name}</h1>
                  <p className="subject-hero-description">
                    {subject.description || 'Course study curriculum and resources.'}
                  </p>
                  <div className="subject-teacher">
                    🏛️ {subject.department || 'Faculty Department'}
                  </div>
                </div>
                <div className="subject-big-icon">📚</div>
              </section>

              <section className="subject-section">
                <div className="subject-stats">
                  <div className="subject-stat">
                    <div className="subject-stat-icon">📄</div>
                    <strong>{notesCount}</strong>
                    <span>Resources</span>
                  </div>
                  <div className="subject-stat">
                    <div className="subject-stat-icon">📚</div>
                    <strong>{subject.credits || 4}</strong>
                    <span>Credits</span>
                  </div>
                  <div className="subject-stat">
                    <div className="subject-stat-icon">🏛️</div>
                    <strong>Sem {subject.semester || 1}</strong>
                    <span>Semester</span>
                  </div>
                  <div className="subject-stat">
                    <div className="subject-stat-icon">⭐</div>
                    <strong>5.0</strong>
                    <span>Curriculum</span>
                  </div>
                </div>
              </section>

              <section className="subject-section">
                <div className="subject-heading">
                  <span className="small-title">STUDY MATERIALS</span>
                  <h2>Uploaded Resources</h2>
                  <p>Notes, slides, and practice materials for this subject.</p>
                </div>

                <div className="subject-resources">
                  {notes.length === 0 ? (
                    <p style={{ padding: '20px 0', color: 'var(--muted, #64748B)', gridColumn: '1 / -1' }}>
                      No resources uploaded for this subject yet.
                    </p>
                  ) : (
                    notes.map((note) => {
                      const isBookmarked = bookmarkedIds.includes(String(note._id));
                      return (
                        <article key={note._id} className="subject-resource">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className="resource-tag">
                              {(note.fileType || 'PDF').toUpperCase()}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleBookmark(note._id)}
                              style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}
                            >
                              {isBookmarked ? '🔖' : '♡'}
                            </button>
                          </div>

                          <h3>{note.title}</h3>
                          <p>{note.description || 'Study material and lecture reference.'}</p>

                          <div className="resource-footer">
                            <span>Unit {note.unit || 1} • 📥 {note.downloadCount || 0}</span>
                            {note.fileUrl ? (
                              <a
                                href={CampusAPI.getDownloadUrl(note.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Download →
                              </a>
                            ) : (
                              <Link to="/notes">View →</Link>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="subject-section">
                <div className="subject-heading">
                  <span className="small-title">SYLLABUS</span>
                  <h2>Course Units</h2>
                  <p>Key modules covered in this subject.</p>
                </div>

                <div className="subject-units">
                  {units.map((u) => (
                    <div key={u.num} className="subject-unit">
                      <div className="unit-number">{u.num}</div>
                      <div>
                        <h3>{u.title}</h3>
                        <p>{u.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

