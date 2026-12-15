// Shared DOM helpers. User content is always rendered as text.
window.CampusUI = {
  element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) el.textContent = text;
    if (className) el.className = className;
    return el;
  },

  toast(message, type = 'info') {
    let container = document.getElementById('campushub-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'campushub-toast-container';
      container.className = 'ch-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `ch-toast ch-toast-${type}`;
    const iconSpan = document.createElement('span');
    iconSpan.className = 'ch-toast-icon';
    iconSpan.textContent = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
    const textSpan = document.createElement('span');
    textSpan.className = 'ch-toast-text';
    textSpan.textContent = message;
    toast.append(iconSpan, textSpan);
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('ch-toast-fade');
      setTimeout(() => toast.remove(), 350);
    }, 3200);
  },

  async download(fileName) {
    try {
      const res = await fetch('/api/v1/resources/download/' + encodeURIComponent(fileName), {
        headers: { Authorization: 'Bearer ' + CampusAPI.getToken() }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Download failed.');
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.toast(`Downloading ${fileName}...`, 'success');
    } catch (err) {
      this.toast(err.message, 'error');
    }
  },

  async button(parent, label, action, className = 'open_button') {
    const button = this.element('button', label, className);
    button.type = 'button';
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        await action();
      } catch (err) {
        CampusUI.toast(err.message, 'error');
      } finally {
        button.disabled = false;
      }
    });
    parent.append(button);
    return button;
  },

  getFileTypeMeta(fileName, fileType) {
    const ext = (fileName ? fileName.split('.').pop() : (fileType || 'note')).toLowerCase();
    switch (ext) {
      case 'pdf':
        return { label: 'PDF', icon: '📄', colorClass: 'badge-pdf' };
      case 'ppt':
      case 'pptx':
        return { label: 'PPT', icon: '📊', colorClass: 'badge-ppt' };
      case 'doc':
      case 'docx':
        return { label: 'DOC', icon: '📝', colorClass: 'badge-doc' };
      case 'png':
      case 'jpg':
      case 'jpeg':
        return { label: 'IMG', icon: '🖼️', colorClass: 'badge-img' };
      case 'txt':
        return { label: 'TXT', icon: '📃', colorClass: 'badge-txt' };
      default:
        return { label: 'NOTE', icon: '📋', colorClass: 'badge-note' };
    }
  },

  formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  },

  formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  note(note, refresh, callbacks = {}) {
    const card = this.element('article', undefined, 'resource_card ch-note-card');
    const currentUser = CampusAPI.getCurrentUser();
    const currentUserId = String(currentUser?.id || currentUser?._id || '');
    const isOwner = String(note.author?._id || note.author || '') === currentUserId;

    // Header bar inside card
    const cardHeader = this.element('div', undefined, 'ch-card-header');
    const headerLeft = this.element('div', undefined, 'ch-badge-group');

    const fileMeta = this.getFileTypeMeta(note.fileName, note.fileType);
    const typeBadge = this.element('span', fileMeta.icon + ' ' + fileMeta.label, 'ch-badge ' + fileMeta.colorClass);
    headerLeft.append(typeBadge);

    if (note.subject?.code) {
      const subBadge = this.element('span', note.subject.code, 'ch-badge ch-badge-subject');
      headerLeft.append(subBadge);
    }

    if (note.unit) {
      const unitBadge = this.element('span', 'Unit ' + note.unit, 'ch-badge ch-badge-unit');
      headerLeft.append(unitBadge);
    }

    const headerRight = this.element('div', undefined, 'ch-header-actions');
    const visibilityBadge = this.element('span', note.isPublic ? '🌐 Public' : '🔒 Private', 'ch-badge ' + (note.isPublic ? 'ch-badge-public' : 'ch-badge-private'));
    headerRight.append(visibilityBadge);

    // Bookmark action
    const bookmarkBtn = this.element('button', '🔖', 'ch-icon-btn ch-bookmark-btn');
    bookmarkBtn.type = 'button';
    bookmarkBtn.title = 'Bookmark note';
    bookmarkBtn.setAttribute('aria-label', 'Bookmark note');
    bookmarkBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        const result = await CampusAPI.toggleBookmark(note._id);
        const bookmarked = result.bookmarked;
        bookmarkBtn.classList.toggle('active', bookmarked);
        CampusUI.toast(bookmarked ? 'Bookmark saved.' : 'Bookmark removed.', 'success');
      } catch (err) {
        CampusUI.toast(err.message, 'error');
      }
    });
    headerRight.append(bookmarkBtn);

    cardHeader.append(headerLeft, headerRight);

    // Body: Title & Description
    const cardBody = this.element('div', undefined, 'ch-card-body');
    const title = this.element('h3', note.title, 'ch-note-title');
    cardBody.append(title);

    if (note.description) {
      const desc = this.element('p', note.description, 'ch-note-desc');
      cardBody.append(desc);
    }

    // Tags
    if (Array.isArray(note.tags) && note.tags.length > 0) {
      const tagRow = this.element('div', undefined, 'ch-tags-row');
      note.tags.forEach(tag => {
        if (tag && tag.trim()) {
          const tagPill = this.element('span', '#' + tag.trim(), 'ch-tag');
          tagRow.append(tagPill);
        }
      });
      cardBody.append(tagRow);
    }

    // Attachment Pill
    if (note.fileName) {
      const attachPill = this.element('div', undefined, 'ch-attachment-pill');
      const attachIcon = this.element('span', '📎', 'ch-attach-icon');
      const attachName = this.element('span', note.fileName, 'ch-attach-name');
      const attachSize = this.element('span', this.formatBytes(note.fileSize), 'ch-attach-size');
      attachPill.append(attachIcon, attachName, attachSize);
      attachPill.title = 'Download attached document';
      attachPill.addEventListener('click', () => this.download(note.fileName));
      cardBody.append(attachPill);
    }

    // Author & Date Meta Row
    const metaRow = this.element('div', undefined, 'ch-author-meta');
    const authorAvatar = this.element('div', (note.author?.name ? note.author.name.charAt(0).toUpperCase() : 'U'), 'ch-author-avatar');
    const authorDetails = this.element('div', undefined, 'ch-author-info');
    const authorNameSpan = this.element('span', (note.author?.name || 'Student') + (isOwner ? ' (You)' : ''), 'ch-author-name');
    const dateSpan = this.element('span', this.formatDate(note.createdAt), 'ch-note-date');
    authorDetails.append(authorNameSpan, dateSpan);
    metaRow.append(authorAvatar, authorDetails);

    // Footer actions
    const cardFooter = this.element('div', undefined, 'ch-card-footer');
    
    // Likes button
    const likesCount = Array.isArray(note.likes) ? note.likes.length : 0;
    const isLiked = Array.isArray(note.likes) && note.likes.some(id => String(id?._id || id) === currentUserId);
    const likeBtn = this.element('button', undefined, 'ch-action-btn ch-like-btn' + (isLiked ? ' active' : ''));
    likeBtn.type = 'button';
    likeBtn.innerHTML = `<span>❤️</span> <strong class="like-count">${likesCount}</strong>`;
    likeBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        const res = await CampusAPI.toggleLike(note._id);
        const countEl = likeBtn.querySelector('.like-count');
        if (res.data) {
          likeBtn.classList.toggle('active', res.data.liked);
          if (countEl) countEl.textContent = res.data.totalLikes;
        }
      } catch (err) {
        CampusUI.toast(err.message, 'error');
      }
    });

    const footerLeft = this.element('div', undefined, 'ch-footer-left');
    footerLeft.append(likeBtn);

    const footerRight = this.element('div', undefined, 'ch-footer-right');

    if (note.fileName) {
      const dlBtn = this.element('button', '⬇ Download', 'ch-btn ch-btn-sm ch-btn-download');
      dlBtn.type = 'button';
      dlBtn.addEventListener('click', () => this.download(note.fileName));
      footerRight.append(dlBtn);
    }

    if (isOwner) {
      const editBtn = this.element('button', '✎ Edit', 'ch-btn ch-btn-sm ch-btn-secondary');
      editBtn.type = 'button';
      editBtn.addEventListener('click', async () => {
        if (callbacks.onEdit) {
          callbacks.onEdit(note);
        } else {
          const title = prompt('Title', note.title);
          if (title === null) return;
          const description = prompt('Note content', note.description);
          if (description === null) return;
          await CampusAPI.request('/notes/' + note._id, {
            method: 'PATCH',
            body: JSON.stringify({ title, description })
          });
          if (refresh) await refresh();
        }
      });

      const delBtn = this.element('button', '🗑 Delete', 'ch-btn ch-btn-sm ch-btn-danger');
      delBtn.type = 'button';
      delBtn.addEventListener('click', async () => {
        if (callbacks.onDelete) {
          callbacks.onDelete(note);
        } else {
          if (!confirm('Delete this note?')) return;
          await CampusAPI.request('/notes/' + note._id, { method: 'DELETE' });
          if (refresh) await refresh();
        }
      });

      footerRight.append(editBtn, delBtn);
    }

    cardFooter.append(footerLeft, footerRight);
    card.append(cardHeader, cardBody, metaRow, cardFooter);

    return card;
  },

  async editor(parent, refresh) {
    const form = this.element('form', undefined, 'ch-legacy-editor');
    form.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;margin:20px 0;padding:16px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;';
    const title = this.element('input');
    title.placeholder = 'Note title';
    title.required = true;
    title.minLength = 3;
    title.maxLength = 150;
    title.setAttribute('aria-label', 'Note title');

    const content = this.element('textarea');
    content.placeholder = 'Note content';
    content.setAttribute('aria-label', 'Note content');

    const subject = this.element('select');
    subject.required = true;
    subject.setAttribute('aria-label', 'Subject');

    const privacy = this.element('select');
    privacy.setAttribute('aria-label', 'Visibility');
    privacy.append(new Option('Private', 'false'), new Option('Public study material', 'true'));

    const file = this.element('input');
    file.type = 'file';
    file.accept = '.pdf,.png,.jpg,.jpeg,.txt,.doc,.docx,.ppt,.pptx';
    file.setAttribute('aria-label', 'Optional attachment');

    const submit = this.element('button', 'Save note', 'primary_btn');
    submit.type = 'submit';

    const status = this.element('p');
    status.setAttribute('role', 'status');

    form.append(title, content, subject, privacy, file, submit, status);
    parent.prepend(form);

    try {
      const result = await CampusAPI.getSubjects();
      for (const item of result.data.subjects) subject.append(new Option(item.name, item._id));
      if (!subject.options.length) {
        status.textContent = 'No subjects available. Ask an administrator to add subjects.';
        submit.disabled = true;
      }
    } catch (err) {
      status.textContent = err.message;
      submit.disabled = true;
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      status.textContent = 'Saving…';
      try {
        const data = {
          title: title.value.trim(),
          description: content.value,
          subject: subject.value,
          isPublic: privacy.value === 'true'
        };
        if (file.files.length) {
          const body = new FormData();
          for (const [key, value] of Object.entries(data)) body.append(key, value);
          body.append('file', file.files[0]);
          await CampusAPI.uploadNoteWithFile(body);
        } else {
          await CampusAPI.createNote(data);
        }
        form.reset();
        status.textContent = 'Saved.';
        if (refresh) await refresh();
      } catch (err) {
        status.textContent = err.message;
      } finally {
        submit.disabled = false;
      }
    });
  }
};
