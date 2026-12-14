import SubjectCard from './SubjectCard';

const CARD_COLORS = ['blue', 'teal', 'yellow', 'purple', 'red', 'green'];

// Props Drilling middle layer (Level 2):
// Passes props from SubjectsPage down to each SubjectCard
export default function SubjectList({
  subjects,
  canManage,
  isAdmin,
  onEdit,
  onDelete
}) {
  if (subjects.length === 0) {
    return (
      <p className="subjects-status-msg">
        No subjects found in the curriculum database.
      </p>
    );
  }

  return (
    <div className="subjects-grid">
      {subjects.map((subject, index) => (
        <SubjectCard
          key={subject._id}
          subject={subject}
          colorClass={CARD_COLORS[index % CARD_COLORS.length]}
          canManage={canManage}
          isAdmin={isAdmin}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
