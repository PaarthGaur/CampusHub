import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';

export default function BookmarksPage() {
  const { isLoggedIn } = useContext(AuthContext);

  const [bookmarks, setBookmarks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadBookmarks() {
    if (!isLoggedIn) {
      setBookmarks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await CampusAPI.getBookmarks();
      setBookmarks(res?.data?.bookmarks || []);
    } catch (err) {
      setError(err.message || 'Failed to load bookmarks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookmarks();
  }, [isLoggedIn]);

  async function handleRemoveBookmark(bookmarkId) {
    try {
      await CampusAPI.deleteBookmark(bookmarkId);
      setBookmarks((prev) => prev.filter((b) => b._id !== bookmarkId));
    } catch (err) {
      alert(err.message || 'Failed to remove bookmark.');
    }
  }

  const filteredBookmarks = bookmarks.filter((b) => {
    if (!b.note && !b.subject) return false;
    const title = b.note?.title || b.subject?.name || '';
    const desc = b.note?.description || b.subject?.description || '';
    return `${title} ${desc}`.toLowerCase().includes(searchTerm.trim().toLowerCase());
  });

  return (
    <DashboardLayout
      activePage="bookmarks"
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search your bookmarks..."
    >
      <section className="page_content">
        <div className="page_heading">
          <div>
            <p className="section_label">SAVED RESOURCES</p>
            <h1>My Bookmarks</h1>
            <p>Quickly access the resources you saved for later.</p>
          </div>

          <div className="bookmark_count">🔖 {filteredBookmarks.length} Saved</div>
        </div>

        <div className="bookmark_grid">
          {!isLoggedIn ? (
            <div style={{ gridColumn: '1 / -1', padding: '40px 20px', textAlign: 'center', color: 'var(--muted, #64748B)' }}>
              <p style={{ fontSize: '16px', marginBottom: '12px' }}>
                You are currently browsing as a guest.
              </p>
              <Link
                to="/login"
                style={{
                  display: 'inline-block',
                  padding: '8px 18px',
                  background: 'var(--primary, #2563EB)',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 600
                }}
              >
                Log in to view your bookmarks →
              </Link>
            </div>
          ) : loading ? (
            <p style={{ gridColumn: '1 / -1', color: 'var(--muted)', padding: '20px 0' }}>
              Loading your saved bookmarks...
            </p>
          ) : error ? (
            <p style={{ gridColumn: '1 / -1', color: '#dc2626', padding: '20px 0' }}>
              {error}
            </p>
          ) : filteredBookmarks.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', padding: '40px 20px', textAlign: 'center', color: 'var(--muted, #64748B)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔖</div>
              <h3 style={{ marginBottom: '6px', color: 'var(--text, #172033)' }}>
                No bookmarks saved yet
              </h3>
              <p style={{ fontSize: '14px', marginBottom: '16px' }}>
                Browse your semester subjects and notes to save materials for quick access.
              </p>
              <Link to="/subjects" style={{ color: 'var(--primary, #2563EB)', fontWeight: 600 }}>
                Explore Subjects →
              </Link>
            </div>
          ) : (
            filteredBookmarks.map((b) => {
              if (b.note) {
                const note = b.note;
                const subjectName = note.subject?.name || note.subject?.code || 'Subject Resource';
                const fileType = (note.fileType || 'NOTES').toUpperCase();
                let tagClass = 'notes';
                if (fileType === 'PDF') tagClass = 'pyq';
                if (fileType === 'PPT' || fileType === 'PPTX') tagClass = 'revision';

                return (
                  <div key={b._id} className="bookmark_card">
                    <div className="bookmark_top">
                      <span className={`resource_tag ${tagClass}`}>{fileType}</span>
                      <button
                        type="button"
                        className="remove_bookmark"
                        onClick={() => handleRemoveBookmark(b._id)}
                        title="Remove bookmark"
                      >
                        🔖
                      </button>
                    </div>
                    <h2>{note.title}</h2>
                    <p>{note.description || 'Course study note and lecture reference.'}</p>
                    <div className="bookmark_info">
                      <span>📚 {subjectName}</span>
                      <span>📥 {note.downloadCount || 0} downloads</span>
                    </div>
                    {note.fileUrl ? (
                      <a
                        href={CampusAPI.getDownloadUrl(note.fileUrl)}
                        className="view_btn"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Resource →
                      </a>
                    ) : (
                      <Link to="/notes" className="view_btn">
                        Open Resource →
                      </Link>
                    )}
                  </div>
                );
              }

              if (b.subject) {
                const subject = b.subject;
                return (
                  <div key={b._id} className="bookmark_card">
                    <div className="bookmark_top">
                      <span className="resource_tag important">SUBJECT</span>
                      <button
                        type="button"
                        className="remove_bookmark"
                        onClick={() => handleRemoveBookmark(b._id)}
                        title="Remove bookmark"
                      >
                        🔖
                      </button>
                    </div>
                    <h2>
                      {subject.name} ({subject.code})
                    </h2>
                    <p>{subject.description || 'Course syllabus and curriculum.'}</p>
                    <div className="bookmark_info">
                      <span>📚 Semester {subject.semester || 4}</span>
                      <span>🎓 {subject.department || 'Computer Science'}</span>
                    </div>
                    <Link
                      to={`/subject-details?id=${encodeURIComponent(subject._id)}`}
                      className="view_btn"
                    >
                      Open Subject →
                    </Link>
                  </div>
                );
              }

              return null;
            })
          )}
        </div>
      </section>
    </DashboardLayout>
  );
}

