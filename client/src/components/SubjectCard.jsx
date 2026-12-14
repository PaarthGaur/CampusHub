import { Link } from 'react-router-dom';

// Props Drilling target (Level 3):
// Receives subject data and action callbacks drilled from SubjectsPage -> SubjectList -> SubjectCard
export default function SubjectCard({
  subject,
  colorClass,
  canManage,
  isAdmin,
  onEdit,
  onDelete
}) {
  const iconText = (subject.code || subject.name || 'SU').substring(0, 2).toUpperCase();

  return (
    <div className="subjects-card">
      {/* Fragment returns icon, info, and actions cleanly */}
      <>
        <div className={`subjects-card-icon subjects-card-icon--${colorClass}`}>
          {iconText}
        </div>

        <div className="subjects-card-info">
          <h2 className="subjects-card-title">{subject.name}</h2>
          <p className="subjects-card-desc">
            {subject.description || 'Course syllabus and study resources.'}
          </p>
          <div className="subjects-card-stats">
            <span className="subjects-card-stat">📚 {subject.code}</span>
            <span className="subjects-card-stat">
              🎓 Semester {subject.semester || 1} • {subject.credits || 4} Credits
            </span>
            <span className="subjects-card-stat">
              🏛️ {subject.department || 'Computer Science'}
            </span>
          </div>
        </div>

        {/* Conditional Rendering based on user role */}
        {canManage ? (
          <div className="subjects-card-actions">
            <Link
              to={`/subject-details?id=${encodeURIComponent(subject._id)}`}
              className="subjects-card-open"
            >
              Open →
            </Link>
            <button
              type="button"
              className="subjects-action-btn subjects-action-btn--edit"
              onClick={() => onEdit(subject)}
            >
              Edit
            </button>
            {isAdmin && (
              <button
                type="button"
                className="subjects-action-btn subjects-action-btn--delete"
                onClick={() => onDelete(subject._id, subject.name)}
              >
                Delete
              </button>
            )}
          </div>
        ) : (
          <Link
            to={`/subject-details?id=${encodeURIComponent(subject._id)}`}
            className="subjects-card-open"
          >
            Open →
          </Link>
        )}
      </>
    </div>
  );
}
