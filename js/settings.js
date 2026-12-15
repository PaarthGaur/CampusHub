<<<<<<< HEAD
/**
 * CampusHub Settings Handler
 * Manages profile updates, password changes, logout, and account clearing.
 */
document.addEventListener("DOMContentLoaded", async function () {
    const campusApi = typeof CampusAPI !== 'undefined' ? CampusAPI : (typeof window !== 'undefined' ? window.CampusAPI : null);

    const rawUser = typeof localStorage !== 'undefined' ? (localStorage.getItem("user") || localStorage.getItem("currentUser")) : null;
    let user = {};
=======
// Profile fields are populated after the session has been checked, avoiding stale cache values.
document.addEventListener('DOMContentLoaded', async () => {
 const user = await CampusAPI.sessionReady || CampusAPI.getCurrentUser() || {};
 const input = id => document.getElementById(id);
 input('name').value = user.name || '';
 input('email').value = user.email || '';
 input('username').value = user.username || (user.email?.split('@')[0] || '').replace(/[^a-zA-Z0-9_-]/g, '_');
 input('university').value = user.university || '';
 input('age').value = user.age ?? '';
 input('semester').value = 'Semester ' + (user.semester || 4);
 if (user.department && ![...input('course').options].some(option => option.value === user.department)) {
  input('course').append(new Option(user.department, user.department));
 }
 input('course').value = user.department || 'Other';
 for (const id of ['name', 'email', 'username', 'university', 'age']) input(id).disabled = false;
 for (const id of ['name', 'email', 'username']) input(id).required = true;
 input('name').minLength = 2; input('name').maxLength = 60;
 input('username').maxLength = 40; input('university').maxLength = 150;
 if (input('profileName')) input('profileName').textContent = user.name || 'Student';
 if (input('profileUsername')) input('profileUsername').textContent = '@' + input('username').value;
>>>>>>> f4c2c71 (Leaderboard page)

 // Preferences alone cannot deliver email/push notifications; keep that limitation visible.
 document.querySelectorAll('input[type="checkbox"]').forEach(element => {
  element.disabled = true; element.checked = false; element.title = 'Notification delivery is not configured.';
 });
 const notice = document.createElement('p');
 notice.textContent = 'Notification delivery is not configured. These controls are unavailable.';
 document.querySelector('input[type="checkbox"]')?.closest('section')?.append(notice);
 const status = document.createElement('p'); status.setAttribute('role', 'status');
 input('SaveChanges').parentElement.append(status);

<<<<<<< HEAD
    // PRE-POPULATE INITIAL FORM FIELDS
    const nameInput = document.getElementById("name");
    const usernameInput = document.getElementById("username");
    const emailInput = document.getElementById("email");
    const universityInput = document.getElementById("university");
    const ageInput = document.getElementById("age");
    const semesterSelect = document.getElementById("semester");

    const profileName = document.getElementById("profileName");
    const profileUsername = document.getElementById("profileUsername");
    const profileAvatar = document.getElementById("profileAvatar");

    function applyUserToForm(userData) {
        if (!userData) return;
        user = { ...user, ...userData };

        const displayName = user.fullname || user.name || "Student";
        const displayUsername = user.username || (user.email ? user.email.split('@')[0] : "student");
        const displaySemester = user.semester ? (typeof user.semester === 'number' ? `Semester ${user.semester}` : user.semester) : "Semester 4";

        if (nameInput) { nameInput.value = displayName; nameInput.disabled = false; }
        if (usernameInput) { usernameInput.value = displayUsername; usernameInput.disabled = false; }
        if (emailInput) { emailInput.value = user.email || ""; emailInput.disabled = false; }
        if (universityInput) { universityInput.value = user.university || ""; universityInput.disabled = false; }
        if (ageInput) { ageInput.value = user.age != null ? String(user.age) : ""; ageInput.disabled = false; }
        if (semesterSelect) { semesterSelect.value = displaySemester; semesterSelect.disabled = false; }

        if (profileName) profileName.textContent = displayName;
        if (profileUsername) profileUsername.textContent = "@" + displayUsername.replace(/^@/, '');
        if (profileAvatar) profileAvatar.textContent = (displayName.charAt(0) || "S").toUpperCase();
    }

    applyUserToForm(user);

    // Load active profile from backend session if available
    if (campusApi) {
        try {
            const sessionPromise = campusApi.sessionReady || (campusApi.getProfile ? campusApi.getProfile() : null);
            if (sessionPromise) {
                const profileRes = await sessionPromise;
                const profile = profileRes?.data?.user || profileRes?.user || profileRes;
                if (profile && typeof profile === 'object') {
                    applyUserToForm(profile);
                }
            }
        } catch {
            // Retain local cached values if session fetch fails
        }
    }

    // 1. SAVE PROFILE CHANGES
    const saveButton = document.getElementById("SaveChanges");
    if (saveButton) {
        async function handleSave() {
            const newName = nameInput?.value ? nameInput.value.trim() : (user.name || "");
            const newUsername = usernameInput?.value ? usernameInput.value.trim() : (user.username || "");
            const newEmail = emailInput?.value ? emailInput.value.trim() : (user.email || "");
            const newUniversity = universityInput?.value ? universityInput.value.trim() : "";
            const newAge = ageInput?.value ? parseInt(ageInput.value, 10) : null;
            const rawSemester = semesterSelect?.value || user.semester || 4;
            const parsedSemester = parseInt(String(rawSemester).replace(/\D/g, ''), 10) || 4;

            if (!newName || !newEmail) {
                alert("Please fill in at least your name and email.");
                return;
            }

            saveButton.disabled = true;

            const payload = {
                name: newName,
                username: newUsername,
                email: newEmail,
                university: newUniversity,
                age: newAge,
                semester: parsedSemester
            };

            try {
                if (campusApi) {
                    const updateRes = await campusApi.request('/auth/updateMe', {
                        method: 'PATCH',
                        body: JSON.stringify(payload)
                    });

                    const updatedUser = updateRes?.data?.user || { ...user, ...payload };
                    if (campusApi.setSession) {
                        campusApi.setSession(campusApi.getToken ? campusApi.getToken() : null, updatedUser);
                    }
                    user = updatedUser;
                } else if (typeof localStorage !== 'undefined') {
                    user = { ...user, ...payload };
                    localStorage.setItem("user", JSON.stringify(user));
                    localStorage.setItem("currentUser", JSON.stringify(user));
                }

                applyUserToForm(user);
                if (typeof window !== 'undefined' && window.location && window.location.href) {
                    window.location.href = "dashboard.html";
                }
            } catch (err) {
                alert(err.message || "Failed to update profile.");
            } finally {
                saveButton.disabled = false;
            }
        }

        saveButton.addEventListener("click", handleSave);
        saveButton.click = handleSave; // Support programmatic invocation in tests
    }

    // 2. CHANGE PASSWORD
    const updatePassword = document.getElementById("updatePassword");
    if (updatePassword) {
        updatePassword.addEventListener("click", async function () {
            const currentPassword = document.getElementById("current_password")?.value || "";
            const newPassword = document.getElementById("new_password")?.value || "";
            const confirmPassword = document.getElementById("confirm_password")?.value || "";

            if (!currentPassword || !newPassword) {
                alert("Please enter current and new password.");
                return;
            }

            if (newPassword.length < 6) {
                alert("Password must be at least 6 characters.");
                return;
            }

            if (newPassword !== confirmPassword) {
                alert("New passwords do not match.");
                return;
            }

            if (campusApi) {
                try {
                    await campusApi.request('/auth/updateMyPassword', {
                        method: 'PATCH',
                        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
                    });
                    alert("Password updated successfully!");
                } catch (err) {
                    alert(err.message || "Failed to update password.");
                }
            }
        });
    }
});
=======
 async function action(button, operation) {
  if (button.disabled) return;
  button.disabled = true;
  try { await operation(); }
  catch (error) { status.textContent = error.message; alert(error.message); }
  finally { button.disabled = false; }
 }
 input('SaveChanges').addEventListener('click', event => action(event.currentTarget, async () => {
  for (const id of ['name', 'username', 'email', 'university', 'age']) {
   if (!input(id).reportValidity()) return;
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(input('username').value.trim())) {
   throw new Error('Username may contain letters, numbers, underscores and hyphens.');
  }
  status.textContent = 'Saving profile…';
  const result = await CampusAPI.request('/auth/updateMe', {
   method: 'PATCH',
   body: JSON.stringify({
    name: input('name').value.trim(),
    username: input('username').value.trim(),
    email: input('email').value.trim(),
    university: input('university').value.trim(),
    age: input('age').value === '' ? null : Number(input('age').value),
    department: input('course').value,
    semester: Number(input('semester').value.replace(/\D/g, ''))
   })
  });
  CampusAPI.setSession(null, result.data.user);
  input('email').value = result.data.user.email;
  input('profileName').textContent = result.data.user.name;
  input('profileUsername').textContent = '@' + result.data.user.username;
  input('profileAvatar').textContent = result.data.user.name.charAt(0).toUpperCase();
  status.textContent = 'Profile saved. Use your updated email the next time you log in.';
 }));
 input('updatePassword').addEventListener('click', event => action(event.currentTarget, async () => {
  if (input('new_password').value !== input('confirm_password').value) throw new Error('Passwords do not match.');
  const result = await CampusAPI.request('/auth/updatePassword', {
   method: 'PATCH',
   body: JSON.stringify({ currentPassword: input('current_password').value, password: input('new_password').value })
  });
  CampusAPI.setSession(result.token, result.data.user);
  for (const id of ['current_password', 'new_password', 'confirm_password']) input(id).value = '';
  alert('Password updated.');
 }));
 input('delete_btn').disabled = true;
 input('delete_btn').title = 'Account deletion is not supported. Contact your administrator.';
});
>>>>>>> f4c2c71 (Leaderboard page)
