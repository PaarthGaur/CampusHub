// A shared readiness promise lets settings use the verified profile without a second request.
CampusAPI.sessionReady = new Promise(resolve => {
 document.addEventListener('DOMContentLoaded', async () => {
  if (!CampusAPI.getToken()) { resolve(null); location.replace('login.html'); return; }
  document.querySelectorAll('.nav-link.logout, #logout_btn').forEach(link => link.addEventListener('click', event => {
   event.preventDefault(); CampusAPI.clearSession(); location.assign('login.html');
  }));
  try {
   const result = await CampusAPI.getProfile();
   CampusAPI.setSession(null, result.data.user);
   resolve(result.data.user);
  } catch (error) {
   resolve(CampusAPI.getCurrentUser());
   if (CampusAPI.getToken()) {
    const message = document.createElement('p'); message.setAttribute('role', 'alert'); message.textContent = error.message;
    document.querySelector('main')?.prepend(message);
   }
  }
 });
});
window.addEventListener('pageshow', () => { if (!CampusAPI.getToken()) location.replace('login.html'); });
