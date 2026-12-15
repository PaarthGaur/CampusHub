/**
 * CampusHub Frontend API Client
 * Seamlessly interfaces the frontend HTML pages with the Express.js & MongoDB REST API.
<<<<<<< HEAD
 * Includes automatic JWT header injection.
=======
 * Uses same-origin API requests and JWT authorization.
>>>>>>> f4c2c71 (Leaderboard page)
 */

const API_BASE =
  typeof window !== 'undefined' &&
  window.location &&
  (window.location.protocol === 'file:' ||
    (window.location.hostname &&
      ['localhost', '127.0.0.1'].includes(window.location.hostname) &&
      window.location.port &&
      window.location.port !== '5000'))
    ? 'http://127.0.0.1:5000/api/v1'
    : '/api/v1';

const CampusAPI = {
  // Token & Session Storage
  getToken() {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem('campushub_jwt_token') || localStorage.getItem('token');
  },

  setSession(token, user) {
    if (typeof localStorage === 'undefined') return;
    if (token) {
      localStorage.setItem('campushub_jwt_token', token);
      localStorage.setItem('token', token);
    }
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('isLoggedIn', 'true');
    }
  },

  clearSession() {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem('campushub_jwt_token');
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('user');
<<<<<<< HEAD
=======
    localStorage.removeItem('campusHub_bookmarks');
>>>>>>> f4c2c71 (Leaderboard page)
    localStorage.removeItem('isLoggedIn');
  },

  getCurrentUser() {
    if (typeof localStorage === 'undefined') return null;
    try {
      return JSON.parse(localStorage.getItem('currentUser') || localStorage.getItem('user'));
    } catch {
      return null;
    }
  },

  // Base HTTP Request Helper
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const token = this.getToken();

    const headers = {
      ...(options.headers || {})
    };

    // If body is not FormData, default to application/json
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    if (options.body && !isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(endpoint === '/assistant' ? 45000 : 15000), ...options, headers });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 401 && this.getToken()) { this.clearSession(); location.assign('login.html'); }
        throw new Error(data?.message || `Request failed with status ${response.status}`);
      }

      if (data === null && response.status !== 204) throw new Error('The server returned an invalid response.');
      return data;
    } catch (err) {
      console.warn(`[CampusAPI Warning] Endpoint '${endpoint}':`, err.message);
      throw err;
    }
  },

  // Auth & Profile Endpoints (Topic 57)
  async signup(userData) {
    const res = await this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    if (!res?.token || !res.data?.user) throw new Error('Invalid authentication response.');
    if (res?.token) {
      this.setSession(res.token, res.data?.user);
    }
    return res;
  },

  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (!res?.token || !res.data?.user) throw new Error('Invalid authentication response.');
    if (res?.token) {
      this.setSession(res.token, res.data?.user);
    }
    return res;
  },

  async getProfile() {
    try {
      const res = await this.request('/auth/me', { method: 'GET' });
      if (res?.data?.user) {
        const token = this.getToken();
        this.setSession(token, res.data.user);
      }
      return res;
    } catch (err) {
      return null;
    }
  },

  // Role & Authorization Helpers (Strictly driven by verified backend user state)
  getUserRole() {
    const user = this.getCurrentUser();
    return user?.role ? String(user.role).toLowerCase() : 'guest';
  },

  isAdmin() {
    return this.getUserRole() === 'admin';
  },

  isFaculty() {
    return this.getUserRole() === 'faculty';
  },

  canManageSubjects() {
    const role = this.getUserRole();
    return role === 'admin' || role === 'faculty';
  },

  canManageResources() {
    const role = this.getUserRole();
    return role === 'admin' || role === 'faculty';
  },

  // Subjects Endpoints (Topic 55 & 56)
  async getSubjects(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/subjects${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint, { method: 'GET' });
  },

  async getSubject(identifier) {
    return this.request(`/subjects/${encodeURIComponent(identifier)}`, { method: 'GET' });
  },

  async createSubject(subjectData) {
    return this.request('/subjects', {
      method: 'POST',
      body: JSON.stringify(subjectData)
    });
  },

  async updateSubject(id, subjectData) {
    return this.request(`/subjects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(subjectData)
    });
  },

  async deleteSubject(id) {
    return this.request(`/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // Notes Endpoints (Topic 55, 56 & 58)
  async getNotes(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/notes${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint, { method: 'GET' });
  },

  async getNote(id) {
    return this.request(`/notes/${encodeURIComponent(id)}`, { method: 'GET' });
  },

  async createNote(noteData) {
    return this.request('/notes', {
      method: 'POST',
      body: JSON.stringify(noteData)
    });
  },

  // Multer File Upload Endpoint (Topic 58)
  async uploadNoteWithFile(formData) {
    return this.request('/notes/with-file', {
      method: 'POST',
      body: formData // Automatically sets multipart/form-data boundary
    });
  },

  async updateNote(id, noteData) {
    return this.request(`/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(noteData)
    });
  },

  async deleteNote(id) {
    return this.request(`/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async toggleLike(noteId) {
    return this.request(`/notes/${noteId}/like`, { method: 'POST' });
  },

  // Bookmarks Endpoints
  async getBookmarks() {
    return this.request('/bookmarks', { method: 'GET' });
  },

  async toggleBookmark(noteId, subjectId) {
    const payload = {};
    if (noteId) payload.noteId = noteId;
    if (subjectId) payload.subjectId = subjectId;

    return this.request('/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

<<<<<<< HEAD
  async deleteBookmark(bookmarkId) {
    return this.request(`/bookmarks/${encodeURIComponent(bookmarkId)}`, {
=======
  // Discussions Endpoints
  async getDiscussions(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = `/discussions${queryString ? `?${queryString}` : ''}`;
    return this.request(endpoint, { method: 'GET' });
  },

  async getDiscussion(id) {
    return this.request(`/discussions/${encodeURIComponent(id)}`, { method: 'GET' });
  },

  async createDiscussion(data) {
    return this.request('/discussions', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  async updateDiscussion(id, data) {
    return this.request(`/discussions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteDiscussion(id) {
    return this.request(`/discussions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async voteDiscussion(id, value = 1) {
    return this.request(`/discussions/${encodeURIComponent(id)}/vote`, {
      method: 'POST',
      body: JSON.stringify({ value })
    });
  },

  async toggleDiscussionBookmark(id) {
    return this.request(`/discussions/${encodeURIComponent(id)}/bookmark`, {
      method: 'POST'
    });
  },

  async getSavedDiscussions() {
    return this.request('/discussions/saved', { method: 'GET' });
  },

  async reportDiscussion(id, reason, details = '') {
    return this.request(`/discussions/${encodeURIComponent(id)}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason, details })
    });
  },

  async createReply(discussionId, content, parentReply = null) {
    return this.request(`/discussions/${encodeURIComponent(discussionId)}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content, parentReply })
    });
  },

  async updateReply(discussionId, replyId, content) {
    return this.request(`/discussions/${encodeURIComponent(discussionId)}/replies/${encodeURIComponent(replyId)}`, {
      method: 'PUT',
      body: JSON.stringify({ content })
    });
  },

  async deleteReply(discussionId, replyId) {
    return this.request(`/discussions/${encodeURIComponent(discussionId)}/replies/${encodeURIComponent(replyId)}`, {
>>>>>>> f4c2c71 (Leaderboard page)
      method: 'DELETE'
    });
  },

<<<<<<< HEAD
  // Download URL Builder (Course Topic 52 & 57)
  getDownloadUrl(fileUrlOrName) {
    if (!fileUrlOrName) return '#';
    let path = fileUrlOrName;
    if (path.startsWith('http://') || path.startsWith('https://')) {
      const token = this.getToken();
      if (token && !path.includes('token=')) {
        const sep = path.includes('?') ? '&' : '?';
        return `${path}${sep}token=${encodeURIComponent(token)}`;
      }
      return path;
    }
    if (!path.startsWith('/')) {
      path = `/resources/download/${path}`;
    } else if (path.startsWith('/api/v1/')) {
      path = path.replace('/api/v1', '');
    }
    let url = `${API_BASE}${path}`;
    const token = this.getToken();
    if (token && !url.includes('token=')) {
      const sep = url.includes('?') ? '&' : '?';
      url = `${url}${sep}token=${encodeURIComponent(token)}`;
    }
    return url;
=======
  async voteReply(discussionId, replyId) {
    return this.request(`/discussions/${encodeURIComponent(discussionId)}/replies/${encodeURIComponent(replyId)}/vote`, {
      method: 'POST'
    });
  },

  async getCommunityStats() {
    return this.request('/discussions/meta/stats', { method: 'GET' });
  },

  // Leaderboard, Public Profile & XP Endpoints
  async getLeaderboard(params = {}) {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') clean[k] = v;
    });
    const queryString = new URLSearchParams(clean).toString();
    return this.request(`/leaderboard${queryString ? `?${queryString}` : ''}`, { method: 'GET' });
  },

  async getMyLeaderboardStats(params = {}) {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') clean[k] = v;
    });
    const queryString = new URLSearchParams(clean).toString();
    return this.request(`/leaderboard/me${queryString ? `?${queryString}` : ''}`, { method: 'GET' });
  },

  async getLeaderboardTop(params = {}) {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') clean[k] = v;
    });
    const queryString = new URLSearchParams(clean).toString();
    return this.request(`/leaderboard/top${queryString ? `?${queryString}` : ''}`, { method: 'GET' });
  },

  async getLeaderboardOverviewStats() {
    return this.request('/leaderboard/stats', { method: 'GET' });
  },

  async getMyAchievements() {
    return this.request('/leaderboard/achievements', { method: 'GET' });
  },

  async getStudentProfile(userId) {
    return this.request(`/users/${encodeURIComponent(userId)}/profile`, { method: 'GET' });
  },

  async awardXP(payload) {
    return this.request('/xp/award', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
>>>>>>> f4c2c71 (Leaderboard page)
  }
};

if (typeof window !== 'undefined') {
  window.CampusAPI = CampusAPI;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CampusAPI;
}

// Remove passwords left by the previous offline signup implementation.
for (const key of ['user','currentUser']) {
 try {const stored=JSON.parse(localStorage.getItem(key));if(stored?.password){delete stored.password;localStorage.setItem(key,JSON.stringify(stored));}}catch{}
}
