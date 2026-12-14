import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CampusAPI } from '../services/api';
import DashboardLayout from '../components/DashboardLayout';

export default function SettingsPage() {
  const { user, isLoggedIn, updateLocalUser } = useContext(AuthContext);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [university, setUniversity] = useState('');
  const [semester, setSemester] = useState('Semester 4');
  const [profileMsg, setProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || user.fullname || '');
    setUsername(user.username || (user.email ? user.email.split('@')[0] : ''));
    setEmail(user.email || '');
    setAge(user.age != null ? String(user.age) : '');
    setUniversity(user.university || '');
    const semNum = user.semester
      ? parseInt(String(user.semester).replace(/\D/g, ''), 10) || 4
      : 4;
    setSemester(`Semester ${semNum}`);
  }, [user]);

  // React Form Submit with SyntheticBaseEvent
  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMsg('');

    if (!name.trim() || !email.trim()) {
      setProfileMsg('Please fill in at least your name and email.');
      return;
    }

    const parsedSemester = parseInt(String(semester).replace(/\D/g, ''), 10) || 4;
    const payload = {
      name: name.trim(),
      email: email.trim(),
      university: university.trim(),
      age: age ? parseInt(age, 10) : null,
      semester: parsedSemester
    };
    if (username.trim()) {
      payload.username = username.trim();
    }

    setSavingProfile(true);
    try {
      const res = await CampusAPI.updateProfile(payload);
      const updated = res?.data?.user || { ...user, ...payload };
      updateLocalUser(updated);
      setProfileMsg('Profile updated successfully!');
    } catch (err) {
      setProfileMsg(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPasswordMsg('');

    if (!currentPassword || !newPassword) {
      setPasswordMsg('Please enter current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await CampusAPI.updatePassword({
        currentPassword,
        password: newPassword
      });
      if (res?.token) {
        CampusAPI.setSession(res.token, res.data?.user || user);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg('Password updated successfully!');
    } catch (err) {
      setPasswordMsg(err.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <DashboardLayout activePage="settings">
      <section className="settings_content">
        <div className="page_heading">
          <div>
            <p className="section_label">ACCOUNT</p>
            <h1>Settings</h1>
            <p>Manage your profile, account and preferences.</p>
          </div>
        </div>

        {!isLoggedIn ? (
          <section className="settings_card">
            <p style={{ marginBottom: '12px' }}>
              Please log in to manage your CampusHub account settings.
            </p>
            <Link to="/login" className="primary_btn">
              Go to Login →
            </Link>
          </section>
        ) : (
          <>
            {/* PROFILE INFORMATION FORM */}
            <form className="settings_card" onSubmit={handleSaveProfile}>
              <div className="card_heading">
                <div className="heading_icon blue">👤</div>
                <div>
                  <h2>Profile Information</h2>
                  <p>Update your personal and academic information.</p>
                </div>
              </div>

              <div className="form_grid">
                <div className="input_group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="username">Username</label>
                  <input
                    type="text"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="email">Email</label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="age">Age</label>
                  <input
                    type="number"
                    id="age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    min={13}
                    max={100}
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="university">University</label>
                  <input
                    type="text"
                    id="university"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="Enter your university"
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="semester">Current Semester</label>
                  <select
                    id="semester"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={`Semester ${s}`}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="card_footer">
                <p className="save_message">
                  {profileMsg || 'Keep your information up to date.'}
                </p>
                <button type="submit" className="primary_btn" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>

            {/* CHANGE PASSWORD FORM */}
            <form className="settings_card" onSubmit={handleChangePassword}>
              <div className="card_heading">
                <div className="heading_icon teal">🔐</div>
                <div>
                  <h2>Change Password</h2>
                  <p>Keep your account secure with a strong password.</p>
                </div>
              </div>

              <div className="password_form">
                <div className="input_group">
                  <label htmlFor="current_password">Current Password</label>
                  <input
                    type="password"
                    id="current_password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="new_password">New Password</label>
                  <input
                    type="password"
                    id="new_password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                  />
                </div>

                <div className="input_group">
                  <label htmlFor="confirm_password">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirm_password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <div className="card_footer">
                <p className="password_hint">
                  {passwordMsg || 'Use at least 6 characters.'}
                </p>
                <button type="submit" className="primary_btn" disabled={savingPassword}>
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}

