import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';

export default function NotesPage() {
  const { user, isLoggedIn, canManage, isAdmin } = useContext(AuthContext);

  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Upload modal form state (Admin & Faculty)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [unit, setUnit] = useState('1');
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  async function loadNotesAndBookmarks() {
    setLoading(true);
    setError('');

    try {
      const notesRes = await CampusAPI.getNotes({ limit: 50 });
      setNotes(notesRes?.data?.notes || []);

      if (isLoggedIn) {
        const bmRes = await CampusAPI.getBookmarks();
        const list = bmRes?.data?.bookmarks || [];
        const ids = list
          .map((b) => (b.note?._id ? String(b.note._id) : b.note ? String(b.note) : null))
          .filter(Boolean);
        setBookmarkedIds(ids);
      } else {
        setBookmarkedIds([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load study notes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotesAndBookmarks();
  }, [isLoggedIn]);

  async function openUploadModal() {
    setTitle('');
    setSubjectId('');
    setUnit('1');
    setFile(null);
    setDescription('');
    setTags('');
    setIsPublic(true);
    setUploadError('');
    setShowUploadModal(true);

    try {
      const subRes = await CampusAPI.getSubjects();
      setSubjects(subRes?.data?.subjects || []);
    } catch {
      setSubjects([]);
    }
  }

  // React Form Submit using SyntheticBaseEvent
  async function handleUploadSubmit(e) {
    e.preventDefault();
    if (!canManage) return;

    if (!subjectId) {
      setUploadError('Please select a valid subject.');
      return;
    }

    if (!file) {
      setUploadError('Please choose a file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('subject', subjectId);
    formData.append('unit', unit);
    formData.append('description', description.trim());
    formData.append('tags', tags.trim());
    formData.append('isPublic', isPublic ? 'true' : 'false');
    formData.append('file', file);

    setUploading(true);
    setUploadError('');

    try {
      await CampusAPI.uploadNoteWithFile(formData);
      setShowUploadModal(false);
      await loadNotesAndBookmarks();
    } catch (err) {
      setUploadError(err.message || 'Failed to upload note.');
    } finally {
      setUploading(false);
    }
  }

  async function handleToggleBookmark(noteId) {
    if (!isLoggedIn) {
      alert('You must be logged in to save bookmarks.');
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

  async function handleDeleteNote(noteId, noteTitle) {
    if (!window.confirm(`Are you sure you want to delete "${noteTitle}"?`)) {
      return;
    }

    try {
      await CampusAPI.deleteNote(noteId);
      await loadNotesAndBookmarks();
    } catch (err) {
      alert(err.message || 'Failed to delete note.');
    }
  }

  // Typing in search box updates searchTerm state -> React Virtual DOM updates only matching cards
  const filteredNotes = notes.filter((note) =>
    `${note.title} ${note.description || ''} ${note.subject?.name || ''} ${note.subject?.code || ''}`
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase())
  );

  return (
    <DashboardLayout
      activePage="notes"
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search resources, notes..."
    >
      <section className="subject_page">
        <Link to="/subjects" className="back_button">
          ← Back to Subjects
        </Link>

        <section className="subject_header">
          <div className="subject_header_content">
            <span className="subject_code">ALL</span>
            <h1>Study Notes &amp; Learning Materials</h1>
            <p className="subject_description">
              Access official faculty lecture slides, revision notes and student
              study materials from MongoDB.
            </p>
          </div>
          <div className="subject_icon">📄</div>
        </section>

        <section className="resource_section">
          <div className="section_header">
            <div>
              <span className="section_label">COURSE NOTES</span>
              <h2>Study Materials</h2>
              <p>Verified notes and learning resources from your curriculum.</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span className="resource_count">
                {filteredNotes.length} Resource{filteredNotes.length === 1 ? '' : 's'}
              </span>

              {canManage && (
                <button
                  type="button"
                  className="action_primary_btn"
                  onClick={openUploadModal}
                >
                  <span>+</span> Upload Resource
                </button>
              )}
            </div>
          </div>

          <div className="resource_list">
            {loading ? (
              <p style={{ padding: '30px 0', color: 'var(--muted, #64748B)', textAlign: 'center' }}>
                Loading study notes from database...
              </p>
            ) : error ? (
              <p style={{ padding: '30px 0', color: '#dc2626', textAlign: 'center' }}>
                {error}
              </p>
            ) : filteredNotes.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--muted, #64748B)' }}>
                <div style={{ fontSize: '36px', marginBottom: '8px' }}>📄</div>
                <h3 style={{ color: 'var(--text, #172033)', marginBottom: '6px' }}>
                  No study notes found
                </h3>
                <p style={{ fontSize: '14px' }}>
                  There are no notes matching your filter yet.
                </p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isBookmarked = bookmarkedIds.includes(String(note._id));
                const fileType = (note.fileType || 'PDF').toUpperCase();
                const authorName = note.author?.name || 'Faculty / Student';
                const currentUserId = user?.id || user?._id;
                const noteAuthorId = note.author?._id || note.author;
                const canDelete =
                  isAdmin ||
                  (currentUserId && noteAuthorId && String(currentUserId) === String(noteAuthorId));

                let iconSymbol = '📄';
                let iconClass = 'pdf';
                if (fileType === 'PPT' || fileType === 'PPTX') {
                  iconSymbol = '📊';
                  iconClass = 'ppt';
                } else if (fileType === 'DOC' || fileType === 'DOCX') {
                  iconSymbol = '📝';
                  iconClass = 'doc';
                }

                const createdDate = note.createdAt
                  ? new Date(note.createdAt).toLocaleDateString('en-US', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })
                  : 'Recently';

                return (
                  <article key={note._id} className="resource_card">
                    <div className={`file_icon ${iconClass}`}>{iconSymbol}</div>

                    <div className="resource_details">
                      <h3>{note.title}</h3>
                      <p>
                        Uploaded by {authorName}{' '}
                        {note.subject ? `• 📚 ${note.subject.name || note.subject.code || ''}` : ''}
                      </p>

                      <div className="resource_meta">
                        <span>{fileType}</span>
                        <span>Unit {note.unit || 1}</span>
                        <span>{createdDate}</span>
                        <span>📥 {note.downloadCount || 0} Downloads</span>
                      </div>
                    </div>

                    <div className="resource_actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        className={`bookmark_button ${isBookmarked ? 'active' : ''}`}
                        onClick={() => handleToggleBookmark(note._id)}
                        title={isBookmarked ? 'Remove bookmark' : 'Bookmark note'}
                      >
                        {isBookmarked ? '🔖' : '♡'}
                      </button>

                      {note.fileUrl ? (
                        <a
                          href={CampusAPI.getDownloadUrl(note.fileUrl)}
                          className="open_button"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download →
                        </a>
                      ) : (
                        <span className="open_button">No File</span>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          className="delete_resource_btn"
                          onClick={() => handleDeleteNote(note._id, note.title)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </section>

      {/* Conditional Rendering of Upload Modal */}
      {showUploadModal && (
        <div className="modal_overlay" role="dialog" aria-modal="true">
          <div className="modal_container">
            <div className="modal_header">
              <h2>Upload Study Material</h2>
              <button
                type="button"
                className="modal_close_btn"
                onClick={() => setShowUploadModal(false)}
              >
                &times;
              </button>
            </div>

            <form className="modal_form" onSubmit={handleUploadSubmit}>
              <div className="form_group">
                <label htmlFor="noteTitleInput">Resource Title *</label>
                <input
                  type="text"
                  id="noteTitleInput"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Unit 1 Lecture Slides & Formulas"
                  required
                  minLength={3}
                  maxLength={150}
                />
              </div>

              <div className="form_row">
                <div className="form_group">
                  <label htmlFor="noteSubjectSelect">Subject *</label>
                  <select
                    id="noteSubjectSelect"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    required
                  >
                    <option value="">Select a subject...</option>
                    {subjects.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.code} - {sub.name} (Sem {sub.semester || 1})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form_group">
                  <label htmlFor="noteUnitInput">Unit Number *</label>
                  <select
                    id="noteUnitInput"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    required
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((u) => (
                      <option key={u} value={String(u)}>
                        Unit {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form_group">
                <label htmlFor="noteFileInput">Select Document File *</label>
                <input
                  type="file"
                  id="noteFileInput"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
              </div>

              <div className="form_group">
                <label htmlFor="noteDescInput">Description</label>
                <textarea
                  id="noteDescInput"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary of topics covered in this resource."
                />
              </div>

              <div className="form_group">
                <label htmlFor="noteTagsInput">Tags (comma-separated)</label>
                <input
                  type="text"
                  id="noteTagsInput"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. lecture-notes, exam-prep"
                />
              </div>

              <div className="form_group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="noteIsPublicInput"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  style={{ width: 'auto', cursor: 'pointer' }}
                />
                <label htmlFor="noteIsPublicInput" style={{ cursor: 'pointer', margin: 0, fontWeight: 'normal', fontSize: '13px' }}>
                  Make publicly visible to all students
                </label>
              </div>

              {uploadError && (
                <div className="modal_error" style={{ display: 'block' }}>
                  {uploadError}
                </div>
              )}

              <div className="modal_actions">
                <button
                  type="button"
                  className="btn_secondary"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn_primary" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

