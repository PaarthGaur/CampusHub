import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function Topbar({ searchValue = '', onSearchChange, searchPlaceholder = 'Search subjects, notes, resources...' }) {
  const { user, isLoggedIn } = useContext(AuthContext);

  const displayName = user?.name || user?.fullname || 'Guest Student';
  const displayUsername = user?.username
    ? `@${String(user.username).replace(/^@/, '')}`
    : isLoggedIn && user?.email
      ? `@${user.email.split('@')[0]}`
      : '@guest';
  const avatarLetter = (displayName.charAt(0) || 'G').toUpperCase();

  return (
    <header className="topbar">
      <div className="search-box">
        <span>⌕</span>
        <input
          type="text"
          value={searchValue}
          onChange={onSearchChange ? (e) => onSearchChange(e.target.value) : undefined}
          placeholder={searchPlaceholder}
          readOnly={!onSearchChange}
        />
      </div>

      <div className="topbar_right">
        <button className="notification" type="button" aria-label="Notifications">
          🔔
        </button>

        <div className="profile">
          <div className="profile_avatar">{avatarLetter}</div>
          <div>
            <strong>{displayName}</strong>
            <p>{displayUsername}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

