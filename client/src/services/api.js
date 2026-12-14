const API_BASE = '/api/v1';

export const CampusAPI = {
  getToken() {
    return localStorage.getItem('token');
  },

  setSession(token, user) {
    if (token) localStorage.setItem('token', token);
    if (user) localStorage.setItem('user', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getSavedUser() {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = { ...(options.headers || {}) };

    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.message || `Request failed (${response.status})`);
    }
    return data;
  },

  // Auth
  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res?.token) this.setSession(res.token, res.data?.user);
    return res;
  },

  async signup(userData) {
    const res = await this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    if (res?.token) this.setSession(res.token, res.data?.user);
    return res;
  },

  getProfile() {
    return this.request('/auth/me');
  },

  updateProfile(payload) {
    return this.request('/auth/updateMe', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  updatePassword(payload) {
    return this.request('/auth/updatePassword', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  // Subjects
  getSubjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/subjects${query ? `?${query}` : ''}`);
  },

  getSubject(id) {
    return this.request(`/subjects/${encodeURIComponent(id)}`);
  },

  createSubject(payload) {
    return this.request('/subjects', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateSubject(id, payload) {
    return this.request(`/subjects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },

  deleteSubject(id) {
    return this.request(`/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // Notes
  getNotes(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/notes${query ? `?${query}` : ''}`);
  },

  uploadNoteWithFile(formData) {
    return this.request('/notes/with-file', {
      method: 'POST',
      body: formData
    });
  },

  deleteNote(id) {
    return this.request(`/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // Bookmarks
  getBookmarks() {
    return this.request('/bookmarks');
  },

  toggleBookmark(noteId, subjectId) {
    const payload = {};
    if (noteId) payload.noteId = noteId;
    if (subjectId) payload.subjectId = subjectId;
    return this.request('/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  deleteBookmark(bookmarkId) {
    return this.request(`/bookmarks/${encodeURIComponent(bookmarkId)}`, {
      method: 'DELETE'
    });
  },

  getDownloadUrl(fileUrl) {
    if (!fileUrl) return '#';
    if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
      return fileUrl;
    }
    const path = fileUrl.startsWith('/api/v1/')
      ? fileUrl.replace('/api/v1', '')
      : `/resources/download/${fileUrl}`;
    const token = this.getToken();
    const url = `${API_BASE}${path}`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  }
};
