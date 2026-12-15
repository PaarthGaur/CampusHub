<<<<<<< HEAD
/**
 * CampusHub Bookmark Controller
 * Real-time integration with backend MongoDB API (/api/v1/bookmarks).
 * Strictly user-authenticated, prevents mock data fallbacks.
 */

const CampusBookmarks = {
    cache: {
        noteIds: new Set(),
        subjectIds: new Set(),
        list: [],
        loaded: false
    },

    async fetchUserBookmarks() {
        const api = window.CampusAPI;
        if (!api || !api.getToken()) {
            this.cache.noteIds.clear();
            this.cache.subjectIds.clear();
            this.cache.list = [];
            this.cache.loaded = true;
            return [];
        }

        try {
            const res = await api.getBookmarks();
            const list = res?.data?.bookmarks || [];
            this.cache.list = list;
            this.cache.noteIds.clear();
            this.cache.subjectIds.clear();

            list.forEach(b => {
                if (b.note && b.note._id) {
                    this.cache.noteIds.add(String(b.note._id));
                } else if (b.note && typeof b.note === 'string') {
                    this.cache.noteIds.add(String(b.note));
                }

                if (b.subject && b.subject._id) {
                    this.cache.subjectIds.add(String(b.subject._id));
                } else if (b.subject && typeof b.subject === 'string') {
                    this.cache.subjectIds.add(String(b.subject));
                }
            });

            this.cache.loaded = true;
            return list;
        } catch (err) {
            console.warn('[CampusBookmarks Warning] Failed to fetch bookmarks:', err.message);
            this.cache.loaded = true;
            return [];
        }
    },

    isNoteBookmarked(noteId) {
        if (!noteId) return false;
        return this.cache.noteIds.has(String(noteId));
    },

    isSubjectBookmarked(subjectId) {
        if (!subjectId) return false;
        return this.cache.subjectIds.has(String(subjectId));
    },

    async toggleNote(noteId, buttonEl) {
        const api = window.CampusAPI;
        if (!api || !api.getToken()) {
            if (confirm("You must be logged in to save bookmarks. Would you like to log in now?")) {
                window.location.href = "login.html";
            }
            return;
        }

        if (buttonEl) buttonEl.disabled = true;

        try {
            const res = await api.toggleBookmark(noteId, null);
            const isBookmarked = res?.bookmarked ?? false;

            if (isBookmarked) {
                this.cache.noteIds.add(String(noteId));
            } else {
                this.cache.noteIds.delete(String(noteId));
            }

            if (buttonEl) {
                buttonEl.classList.toggle('active', isBookmarked);
                buttonEl.textContent = isBookmarked ? '🔖' : '♡';
                buttonEl.title = isBookmarked ? 'Remove bookmark' : 'Bookmark this note';
            }

            window.dispatchEvent(new CustomEvent('campushub:bookmark-changed', {
                detail: { type: 'note', id: noteId, bookmarked: isBookmarked }
            }));
        } catch (err) {
            alert(err.message || 'Failed to update bookmark.');
        } finally {
            if (buttonEl) buttonEl.disabled = false;
        }
    },

    async toggleSubject(subjectId, buttonEl) {
        const api = window.CampusAPI;
        if (!api || !api.getToken()) {
            if (confirm("You must be logged in to save bookmarks. Would you like to log in now?")) {
                window.location.href = "login.html";
            }
            return;
        }

        if (buttonEl) buttonEl.disabled = true;

        try {
            const res = await api.toggleBookmark(null, subjectId);
            const isBookmarked = res?.bookmarked ?? false;

            if (isBookmarked) {
                this.cache.subjectIds.add(String(subjectId));
            } else {
                this.cache.subjectIds.delete(String(subjectId));
            }

            if (buttonEl) {
                buttonEl.classList.toggle('active', isBookmarked);
                buttonEl.textContent = isBookmarked ? '🔖' : '♡';
            }

            window.dispatchEvent(new CustomEvent('campushub:bookmark-changed', {
                detail: { type: 'subject', id: subjectId, bookmarked: isBookmarked }
            }));
        } catch (err) {
            alert(err.message || 'Failed to update bookmark.');
        } finally {
            if (buttonEl) buttonEl.disabled = false;
        }
    },

    async remove(bookmarkId) {
        const api = window.CampusAPI;
        if (!api || !api.getToken()) return;

        try {
            await api.deleteBookmark(bookmarkId);
            await this.renderBookmarksPage();
            window.dispatchEvent(new CustomEvent('campushub:bookmark-changed', {
                detail: { type: 'removed', id: bookmarkId }
            }));
        } catch (err) {
            alert(err.message || 'Failed to remove bookmark.');
        }
    },

    async renderBookmarksPage() {
        const grid = document.querySelector('.bookmark_grid');
        const countDisplay = document.querySelector('.bookmark_count');
        if (!grid) return;

        const api = window.CampusAPI;
        if (!api || !api.getToken()) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; color: var(--muted, #64748B);">
                    <p style="font-size: 16px; margin-bottom: 12px;">You are currently browsing as a guest.</p>
                    <a href="login.html" style="display: inline-block; padding: 8px 18px; background: var(--primary, #2563EB); color: white; border-radius: 6px; font-weight: 600; text-decoration: none;">
                        Log in to view your bookmarks →
                    </a>
                </div>
            `;
            if (countDisplay) countDisplay.textContent = '🔖 0 Saved';
            return;
        }

        grid.innerHTML = '<p style="grid-column: 1 / -1; color: var(--muted); padding: 20px 0;">Loading your saved bookmarks...</p>';

        try {
            const bookmarks = await this.fetchUserBookmarks();
            grid.innerHTML = "";

            if (!bookmarks || bookmarks.length === 0) {
                grid.innerHTML = `
                    <div style="grid-column: 1 / -1; padding: 40px 20px; text-align: center; color: var(--muted, #64748B);">
                        <div style="font-size: 32px; margin-bottom: 8px;">🔖</div>
                        <h3 style="margin-bottom: 6px; color: var(--text, #172033);">No bookmarks saved yet</h3>
                        <p style="font-size: 14px; margin-bottom: 16px;">Browse your semester subjects and notes to save materials for quick access.</p>
                        <a href="subjects.html" style="color: var(--primary, #2563EB); font-weight: 600; text-decoration: none;">Explore Subjects →</a>
                    </div>
                `;
                if (countDisplay) countDisplay.textContent = '🔖 0 Saved';
                return;
            }

            if (countDisplay) {
                countDisplay.textContent = `🔖 ${bookmarks.length} Saved`;
            }

            bookmarks.forEach(b => {
                if (b.note) {
                    const note = b.note;
                    const subjectName = note.subject?.name || note.subject?.code || "Subject Resource";
                    const fileType = (note.fileType || "NOTES").toUpperCase();
                    const downloadUrl = note.fileUrl ? (typeof CampusAPI !== 'undefined' ? CampusAPI.getDownloadUrl(note.fileUrl) : note.fileUrl) : `notes.html?id=${note._id}`;

                    let tagClass = "notes";
                    if (fileType === "PDF") tagClass = "pyq";
                    if (fileType === "PPT" || fileType === "PPTX") tagClass = "revision";

                    const card = document.createElement("div");
                    card.className = "bookmark_card";
                    card.innerHTML = `
                        <div class="bookmark_top">
                            <span class="resource_tag ${tagClass}">${fileType}</span>
                            <button class="remove_bookmark" onclick="CampusBookmarks.remove('${b._id}')" title="Remove bookmark">🔖</button>
                        </div>
                        <h2>${escapeHtml(note.title)}</h2>
                        <p>${escapeHtml(note.description || "Course study note and lecture reference.")}</p>
                        <div class="bookmark_info">
                            <span>📚 ${escapeHtml(subjectName)}</span>
                            <span>📥 ${note.downloadCount || 0} downloads</span>
                        </div>
                        <a href="${downloadUrl}" class="view_btn" ${note.fileUrl ? 'target="_blank"' : ''}>Open Resource →</a>
                    `;
                    grid.appendChild(card);
                } else if (b.subject) {
                    const subject = b.subject;
                    const card = document.createElement("div");
                    card.className = "bookmark_card";
                    card.innerHTML = `
                        <div class="bookmark_top">
                            <span class="resource_tag important">SUBJECT</span>
                            <button class="remove_bookmark" onclick="CampusBookmarks.remove('${b._id}')" title="Remove bookmark">🔖</button>
                        </div>
                        <h2>${escapeHtml(subject.name)} (${escapeHtml(subject.code)})</h2>
                        <p>${escapeHtml(subject.description || "Course syllabus and curriculum.")}</p>
                        <div class="bookmark_info">
                            <span>📚 Semester ${subject.semester || 4}</span>
                            <span>🎓 ${escapeHtml(subject.department || "Computer Science")}</span>
                        </div>
                        <a href="subject-details.html?id=${subject._id}" class="view_btn">Open Subject →</a>
                    `;
                    grid.appendChild(card);
                }
            });
        } catch (err) {
            grid.innerHTML = `<p style="grid-column: 1 / -1; color: #dc2626; padding: 20px 0;">Failed to load bookmarks: ${err.message}</p>`;
            if (countDisplay) countDisplay.textContent = '🔖 Error';
        }
    }
};

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Global hook for inline handlers
window.CampusBookmarks = CampusBookmarks;
window.toggleBookmark = function(noteId, subjectId) {
    if (noteId) {
        CampusBookmarks.toggleNote(noteId, null);
    } else if (subjectId) {
        CampusBookmarks.toggleSubject(subjectId, null);
    }
};

document.addEventListener("DOMContentLoaded", () => {
    // If on bookmarks page, render bookmarks
    if (document.querySelector('.bookmark_grid')) {
        CampusBookmarks.renderBookmarksPage();
    } else {
        // Pre-fetch cache so resource cards render correct bookmark state
        CampusBookmarks.fetchUserBookmarks();
    }
});
=======
async function toggleBookmark(identifier) {
  try {
    const result = await CampusAPI.getSubject(identifier);
    const response = await CampusAPI.toggleBookmark(null, result.data.subject._id);
    CampusUI.toast(response.bookmarked ? 'Subject bookmarked.' : 'Bookmark removed.', 'success');
  } catch (err) {
    CampusUI.toast(err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('.bookmark_grid');
  if (!grid) return;

  const count = document.querySelector('.bookmark_count');
  const searchInput = document.getElementById('bookmarkSearchInput');
  let allBookmarks = [];

  function renderEmptyState(isSearch) {
    grid.replaceChildren();
    const empty = CampusUI.element('div', undefined, 'bookmark_empty_state');

    const icon = CampusUI.element('div', isSearch ? '🔍' : '🔖', 'bookmark_empty_icon');
    const heading = CampusUI.element('h2', isSearch ? 'No matching bookmarks' : 'No bookmarks yet');
    const text = CampusUI.element(
      'p',
      isSearch
        ? 'Try a different keyword to find your saved resources.'
        : 'Save useful study resources to access them quickly later.'
    );

    empty.append(icon, heading, text);

    if (!isSearch) {
      const exploreLink = CampusUI.element('a', 'Explore Resources →', 'explore_btn');
      exploreLink.href = 'notes.html';
      empty.append(exploreLink);
    }

    grid.append(empty);
  }

  function renderBookmarks(list) {
    grid.replaceChildren();
    const total = allBookmarks.length;
    if (count) {
      count.textContent = `🔖 ${total} Saved`;
    }

    if (!list.length) {
      renderEmptyState(Boolean(searchInput && searchInput.value.trim()));
      return;
    }

    for (const item of list) {
      const note = item.note;
      const subject = item.subject;
      const target = note || subject;
      const isNote = Boolean(note);

      const card = CampusUI.element('article', undefined, 'bookmark_card');

      // Top Badges
      const top = CampusUI.element('div', undefined, 'bookmark_card_top');
      const badges = CampusUI.element('div', undefined, 'bookmark_badges');

      if (isNote) {
        const meta = CampusUI.getFileTypeMeta(note.fileName, note.fileType);
        const typeBadge = CampusUI.element('span', `${meta.icon} ${meta.label}`, `bookmark_type_badge ${meta.colorClass}`);
        badges.append(typeBadge);

        if (note.subject?.code || note.subject?.name) {
          const subBadge = CampusUI.element('span', note.subject.code || note.subject.name, 'bookmark_subject_badge');
          badges.append(subBadge);
        }
      } else if (subject) {
        const typeBadge = CampusUI.element('span', '📚 SUBJECT', 'bookmark_type_badge badge-subject');
        badges.append(typeBadge);
        if (subject.code) {
          badges.append(CampusUI.element('span', subject.code, 'bookmark_subject_badge'));
        }
      }

      top.append(badges);
      card.append(top);

      // Title & Description
      const titleText = target?.title || target?.name || 'Saved Resource';
      card.append(CampusUI.element('h2', titleText, 'bookmark_title'));

      const descText = isNote
        ? note.description
        : subject?.department
          ? `Course materials and notes for ${subject.department}.`
          : '';
      if (descText) {
        card.append(CampusUI.element('p', descText, 'bookmark_desc'));
      }

      // File Info Pill
      if (isNote && note.fileName) {
        const filePill = CampusUI.element('div', undefined, 'bookmark_file_pill');
        filePill.append(
          CampusUI.element('span', '📎'),
          CampusUI.element('span', note.fileName, 'bookmark_file_name'),
          CampusUI.element('span', CampusUI.formatBytes(note.fileSize), 'bookmark_file_size')
        );
        card.append(filePill);
      }

      // Uploader & Saved Date Meta
      const metaRow = CampusUI.element('div', undefined, 'bookmark_meta');
      const uploaderText = isNote
        ? `👤 ${note.author?.name || 'Student'}`
        : `🏛️ ${subject?.department || 'CampusHub'}`;
      const savedDateText = item.createdAt ? `Saved ${CampusUI.formatDate(item.createdAt)}` : '';
      metaRow.append(
        CampusUI.element('span', uploaderText),
        CampusUI.element('span', savedDateText)
      );
      card.append(metaRow);

      // Actions: Open / View + Remove Bookmark
      const actions = CampusUI.element('div', undefined, 'bookmark_actions');

      if (target) {
        const openLink = CampusUI.element('a', isNote ? 'Open Resource →' : 'View Subject →', 'bookmark_open_btn');
        openLink.href = isNote
          ? 'notes.html?subject=' + encodeURIComponent(note.subject?._id || '')
          : 'subject-details.html?id=' + encodeURIComponent(subject._id);
        actions.append(openLink);
      }

      const removeBtn = CampusUI.element('button', '🗑 Remove', 'bookmark_remove_btn');
      removeBtn.type = 'button';
      removeBtn.addEventListener('click', async () => {
        if (removeBtn.disabled) return;
        removeBtn.disabled = true;
        removeBtn.textContent = 'Removing...';
        try {
          await CampusAPI.request('/bookmarks/' + item._id, { method: 'DELETE' });
          allBookmarks = allBookmarks.filter((b) => String(b._id) !== String(item._id));
          applyFilter();
          CampusUI.toast('Bookmark removed.', 'success');
        } catch (err) {
          CampusUI.toast(err.message || 'Could not remove bookmark.', 'error');
          removeBtn.disabled = false;
          removeBtn.textContent = '🗑 Remove';
        }
      });
      actions.append(removeBtn);

      card.append(actions);
      grid.append(card);
    }
  }

  function applyFilter() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    if (!q) {
      renderBookmarks(allBookmarks);
      return;
    }
    const filtered = allBookmarks.filter((item) => {
      const target = item.note || item.subject;
      const title = (target?.title || target?.name || '').toLowerCase();
      const sub = (item.note?.subject?.name || item.note?.subject?.code || item.subject?.department || '').toLowerCase();
      const file = (item.note?.fileName || '').toLowerCase();
      const author = (item.note?.author?.name || '').toLowerCase();
      return title.includes(q) || sub.includes(q) || file.includes(q) || author.includes(q);
    });
    renderBookmarks(filtered);
  }

  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
  }

  async function load() {
    grid.textContent = 'Loading bookmarks…';
    try {
      const response = await CampusAPI.getBookmarks();
      allBookmarks = response?.data?.bookmarks || [];
      applyFilter();
    } catch (err) {
      grid.textContent = err.message || 'Failed to load bookmarks.';
    }
  }

  load();
});
>>>>>>> f4c2c71 (Leaderboard page)
