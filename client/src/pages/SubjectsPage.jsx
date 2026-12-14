import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import SubjectList from '../components/SubjectList';

export default function SubjectsPage() {
  const { user, canManage, isAdmin } = useContext(AuthContext);

  const [subjects, setSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & Form state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [semester, setSemester] = useState('4');
  const [credits, setCredits] = useState('4');
  const [department, setDepartment] = useState('Computer Science & AI');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const userSemester = user?.semester
    ? parseInt(String(user.semester).replace(/\D/g, ''), 10)
    : null;

  async function loadSubjects() {
    setLoading(true);
    setError('');

    try {
      let list = [];
      if (userSemester) {
        const semRes = await CampusAPI.getSubjects({ semester: userSemester });
        list = semRes?.data?.subjects || [];
      }
      if (list.length === 0) {
        const allRes = await CampusAPI.getSubjects();
        list = allRes?.data?.subjects || [];
      }
      setSubjects(list);
    } catch (err) {
      setError(err.message || 'Failed to load subjects.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, [userSemester]);

  function openAddModal() {
    setEditingId('');
    setCode('');
    setName('');
    setSemester(String(userSemester || 4));
    setCredits('4');
    setDepartment('Computer Science & AI');
    setDescription('');
    setTags('');
    setFormError('');
    setShowModal(true);
  }

  function openEditModal(subject) {
    setEditingId(subject._id);
    setCode(subject.code || '');
    setName(subject.name || '');
    setSemester(String(subject.semester || 4));
    setCredits(String(subject.credits || 4));
    setDepartment(subject.department || 'Computer Science & AI');
    setDescription(subject.description || '');
    setTags(Array.isArray(subject.tags) ? subject.tags.join(', ') : '');
    setFormError('');
    setShowModal(true);
  }

  // React Form Submit using SyntheticBaseEvent
  async function handleSaveSubject(e) {
    e.preventDefault();
    if (!canManage) return;

    setSaving(true);
    setFormError('');

    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      semester: parseInt(semester, 10),
      credits: parseInt(credits, 10),
      department: department.trim(),
      description: description.trim(),
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    };

    try {
      if (editingId) {
        await CampusAPI.updateSubject(editingId, payload);
      } else {
        await CampusAPI.createSubject(payload);
      }
      setShowModal(false);
      await loadSubjects();
    } catch (err) {
      setFormError(err.message || 'Failed to save subject.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSubject(subjectId, subjectName) {
    if (!isAdmin) return;
    const ok = window.confirm(
      `Are you sure you want to delete "${subjectName}"?`
    );
    if (!ok) return;

    try {
      await CampusAPI.deleteSubject(subjectId);
      await loadSubjects();
    } catch (err) {
      alert(err.message || 'Failed to delete subject.');
    }
  }

  const filteredSubjects = subjects.filter((s) =>
    `${s.name} ${s.code} ${s.department || ''}`
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase())
  );

  return (
    <DashboardLayout
      activePage="subjects"
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Search subjects by name or code..."
    >
      <section className="subjects-page">
        <div className="subjects-page-header">
          <div>
            <p className="subjects-page-label">YOUR SEMESTER</p>
            <h1 className="subjects-page-title">My Subjects</h1>
            <p className="subjects-page-subtitle">
              Access notes, resources and practice material for your current
              semester subjects.
            </p>
          </div>

          <div className="subjects-page-controls">
            <div className="subjects-semester-badge">
              {userSemester ? `Semester ${userSemester}` : 'All Semesters'}
            </div>

            {canManage && (
              <button
                type="button"
                className="action_primary_btn"
                onClick={openAddModal}
              >
                <span>+</span> Add Subject
              </button>
            )}
          </div>
        </div>

        {/* Conditional Rendering for Loading / Error / Props Drilling List */}
        {loading ? (
          <p className="subjects-status-msg">
            Loading subjects from database...
          </p>
        ) : error ? (
          <p className="subjects-status-msg subjects-status-msg--error">{error}</p>
        ) : (
          /* Props Drilling Level 1 -> Level 2 (SubjectList) -> Level 3 (SubjectCard) */
          <SubjectList
            subjects={filteredSubjects}
            canManage={canManage}
            isAdmin={isAdmin}
            onEdit={openEditModal}
            onDelete={handleDeleteSubject}
          />
        )}
      </section>

      {/* Conditional Rendering of Add/Edit Subject Modal */}
      {showModal && (
        <div className="modal_overlay" role="dialog" aria-modal="true">
          <div className="modal_container">
            <div className="modal_header">
              <h2>{editingId ? `Edit Subject: ${code}` : 'Add New Subject'}</h2>
              <button
                type="button"
                className="modal_close_btn"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>

            <form className="modal_form" onSubmit={handleSaveSubject}>
              <div className="form_group">
                <label htmlFor="subCodeInput">Subject Code *</label>
                <input
                  type="text"
                  id="subCodeInput"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. CS501, 24CAI0303"
                  required
                  maxLength={15}
                />
              </div>

              <div className="form_group">
                <label htmlFor="subNameInput">Subject Name *</label>
                <input
                  type="text"
                  id="subNameInput"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Database Management Systems"
                  required
                  minLength={3}
                  maxLength={120}
                />
              </div>

              <div className="form_row">
                <div className="form_group">
                  <label htmlFor="subSemesterInput">Semester *</label>
                  <select
                    id="subSemesterInput"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    required
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={String(s)}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form_group">
                  <label htmlFor="subCreditsInput">Credits *</label>
                  <select
                    id="subCreditsInput"
                    value={credits}
                    onChange={(e) => setCredits(e.target.value)}
                    required
                  >
                    {[1, 2, 3, 4, 5, 6].map((c) => (
                      <option key={c} value={String(c)}>
                        {c} {c === 1 ? 'Credit' : 'Credits'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form_group">
                <label htmlFor="subDeptInput">Department *</label>
                <input
                  type="text"
                  id="subDeptInput"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  maxLength={120}
                />
              </div>

              <div className="form_group">
                <label htmlFor="subDescInput">Description</label>
                <textarea
                  id="subDescInput"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Overview of the curriculum, topics, and syllabus."
                />
              </div>

              <div className="form_group">
                <label htmlFor="subTagsInput">Tags (comma-separated)</label>
                <input
                  type="text"
                  id="subTagsInput"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. databases, sql, backend"
                />
              </div>

              {formError && (
                <div className="modal_error" style={{ display: 'block' }}>
                  {formError}
                </div>
              )}

              <div className="modal_actions">
                <button
                  type="button"
                  className="btn_secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn_primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

