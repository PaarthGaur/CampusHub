<<<<<<< HEAD
/**
 * CampusHub Notes Page Controller
 * Fetches real study materials and notes from the Express & MongoDB REST API (/api/v1/notes).
 * Role-Based Resource Management:
 *   - Admin / Faculty: Upload study materials with file attachment, delete own/any notes
 *   - Student / Guest: Read-only access & bookmarking (no upload controls)
 */

document.addEventListener("DOMContentLoaded", async () => {
    const notesList = document.getElementById("notesList");
    const notesCount = document.getElementById("notesCount");
    const searchInput = document.getElementById("notesSearchInput");
    const uploadNoteBtn = document.getElementById("uploadNoteBtn");

    const subjectCodeEl = document.getElementById("notesSubjectCode");
    const subjectTitleEl = document.getElementById("notesSubjectTitle");
    const subjectDescEl = document.getElementById("notesSubjectDesc");
    const teacherNameEl = document.getElementById("notesTeacherName");
    const teacherBlockEl = document.getElementById("notesTeacherBlock");

    // Modal elements
    const uploadNoteModal = document.getElementById("uploadNoteModal");
    const uploadNoteForm = document.getElementById("uploadNoteForm");
    const closeUploadNoteModalBtn = document.getElementById("closeUploadNoteModalBtn");
    const cancelUploadNoteModalBtn = document.getElementById("cancelUploadNoteModalBtn");
    const submitUploadNoteBtn = document.getElementById("submitUploadNoteBtn");
    const uploadNoteError = document.getElementById("uploadNoteError");

    const noteTitleInput = document.getElementById("noteTitleInput");
    const noteSubjectSelect = document.getElementById("noteSubjectSelect");
    const noteUnitInput = document.getElementById("noteUnitInput");
    const noteFileInput = document.getElementById("noteFileInput");
    const noteDescInput = document.getElementById("noteDescInput");
    const noteTagsInput = document.getElementById("noteTagsInput");
    const noteIsPublicInput = document.getElementById("noteIsPublicInput");

    const api = window.CampusAPI;
    const bookmarks = window.CampusBookmarks;

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // 1. Verify Authentication & Role from Backend
    let currentUser = null;
    let userRole = 'guest';

    if (api && api.getToken()) {
        try {
            const profileRes = await api.getProfile();
            if (profileRes?.data?.user) {
                currentUser = profileRes.data.user;
                userRole = String(currentUser.role || 'student').toLowerCase();
            }
        } catch {
            currentUser = api.getCurrentUser();
            userRole = currentUser?.role ? String(currentUser.role).toLowerCase() : 'guest';
        }
    } else if (api) {
        currentUser = api.getCurrentUser();
        userRole = currentUser?.role ? String(currentUser.role).toLowerCase() : 'guest';
    }

    const isAdmin = userRole === 'admin';
    const isFaculty = userRole === 'faculty';
    const canManage = isAdmin || isFaculty;

    // Show Upload Resource button only for Admin and authorized Faculty
    if (uploadNoteBtn) {
        if (canManage) {
            uploadNoteBtn.style.display = 'inline-flex';
        } else {
            uploadNoteBtn.style.display = 'none';
        }
    }

    const urlParams = new URLSearchParams(window.location.search);
    const subjectParam = urlParams.get("subject") || urlParams.get("id");
    let activeSubject = null;

    // 2. Resolve Subject Details if parameter is present
    if (subjectParam && api) {
        try {
            const subRes = await api.getSubject(subjectParam);
            activeSubject = subRes?.data?.subject;
            if (activeSubject) {
                document.title = `CampusHub | ${activeSubject.name} Notes`;
                if (subjectCodeEl) subjectCodeEl.textContent = activeSubject.code || "SUB";
                if (subjectTitleEl) subjectTitleEl.textContent = activeSubject.name;
                if (subjectDescEl) subjectDescEl.textContent = activeSubject.description || "Course syllabus and lecture materials.";
                if (teacherNameEl) teacherNameEl.textContent = activeSubject.department || "Faculty Department";
            }
        } catch (err) {
            console.warn("[Notes Subject Lookup Warning]:", err.message);
        }
    } else {
        if (teacherBlockEl) teacherBlockEl.style.display = "none";
    }

    let debounceTimer = null;

    // 3. Load & Render Notes
    async function loadNotes() {
        if (!notesList || !api) return;

        notesList.innerHTML = '<p style="padding: 30px 0; color: var(--muted, #64748B); text-align: center;">Loading study notes from database...</p>';

        const queryParams = { limit: 50 };
        if (activeSubject) {
            queryParams.subject = activeSubject._id;
        }

        const searchTerm = searchInput ? searchInput.value.trim() : "";
        if (searchTerm) {
            queryParams.search = searchTerm;
        }

        try {
            // Ensure bookmark cache is ready
            if (bookmarks && !bookmarks.cache.loaded) {
                await bookmarks.fetchUserBookmarks();
            }

            const res = await api.getNotes(queryParams);
            const notes = res?.data?.notes || [];

            if (notesCount) {
                notesCount.textContent = `${notes.length} Resource${notes.length === 1 ? '' : 's'}`;
            }

            if (notes.length === 0) {
                notesList.innerHTML = `
                    <div style="padding: 40px 20px; text-align: center; color: var(--muted, #64748B);">
                        <div style="font-size: 36px; margin-bottom: 8px;">📄</div>
                        <h3 style="color: var(--text, #172033); margin-bottom: 6px;">No study notes found</h3>
                        <p style="font-size: 14px;">There are no notes uploaded for this category yet.</p>
                    </div>
                `;
                return;
            }

            notesList.innerHTML = "";

            notes.forEach(note => {
                const isBookmarked = bookmarks ? bookmarks.isNoteBookmarked(note._id) : false;
                const fileType = (note.fileType || "PDF").toUpperCase();
                const authorName = note.author?.name || "Faculty / Student";
                const downloadUrl = note.fileUrl ? (typeof CampusAPI !== 'undefined' ? CampusAPI.getDownloadUrl(note.fileUrl) : note.fileUrl) : `notes.html?id=${note._id}`;

                // Can current user delete this note? (Admin or the author)
                const canDeleteThisNote = isAdmin || (currentUser && note.author && String(note.author._id || note.author) === String(currentUser._id));

                let iconSymbol = "📄";
                let iconClass = "pdf";
                if (fileType === "PPT" || fileType === "PPTX") {
                    iconSymbol = "📊";
                    iconClass = "ppt";
                } else if (fileType === "DOC" || fileType === "DOCX") {
                    iconSymbol = "📝";
                    iconClass = "doc";
                }

                const createdDate = note.createdAt ? new Date(note.createdAt).toLocaleDateString("en-US", { day: 'numeric', month: 'short', year: 'numeric' }) : "Recently";

                const article = document.createElement("article");
                article.className = "resource_card";

                article.innerHTML = `
                    <div class="file_icon ${iconClass}">
                        ${iconSymbol}
                    </div>

                    <div class="resource_details">
                        <h3>${escapeHtml(note.title)}</h3>
                        <p>Uploaded by ${escapeHtml(authorName)} ${note.subject ? `• 📚 ${escapeHtml(note.subject.name || note.subject.code || '')}` : ''}</p>

                        <div class="resource_meta">
                            <span>${escapeHtml(fileType)}</span>
                            <span>Unit ${note.unit || 1}</span>
                            <span>${createdDate}</span>
                            <span>📥 ${note.downloadCount || 0} Downloads</span>
                        </div>
                    </div>

                    <div class="resource_actions" style="display: flex; align-items: center; gap: 8px;">
                        <button 
                            class="bookmark_button ${isBookmarked ? 'active' : ''}" 
                            onclick="CampusBookmarks.toggleNote('${note._id}', this)"
                            title="${isBookmarked ? 'Remove bookmark' : 'Bookmark note'}">
                            ${isBookmarked ? '🔖' : '♡'}
                        </button>

                        <a href="${downloadUrl}" class="open_button" ${note.fileUrl ? 'target="_blank"' : ''}>
                            Download →
                        </a>

                        ${canDeleteThisNote ? `
                            <button type="button" class="delete_resource_btn" onclick="window.CampusHubNotes.deleteNote('${note._id}', '${escapeHtml(note.title)}')">
                                Delete
                            </button>
                        ` : ''}
                    </div>
                `;

                notesList.appendChild(article);
            });
        } catch (err) {
            console.error("[Notes Fetch Error]:", err);
            notesList.innerHTML = `<p style="padding: 30px 0; color: #dc2626; text-align: center;">Failed to load notes: ${escapeHtml(err.message)}</p>`;
            if (notesCount) notesCount.textContent = "0 Resources";
        }
    }

    // 4. Modal Handlers
    async function openUploadModal() {
        if (!uploadNoteModal) return;
        if (uploadNoteForm) uploadNoteForm.reset();
        if (uploadNoteError) {
            uploadNoteError.textContent = "";
            uploadNoteError.style.display = "none";
        }

        // Populate subjects in select
        if (noteSubjectSelect) {
            noteSubjectSelect.innerHTML = '<option value="">Loading subjects...</option>';
            try {
                const subRes = await api.getSubjects();
                const subjects = subRes?.data?.subjects || [];
                if (subjects.length === 0) {
                    noteSubjectSelect.innerHTML = '<option value="">No subjects found. Please add a subject first.</option>';
                } else {
                    noteSubjectSelect.innerHTML = '<option value="">Select a subject...</option>';
                    subjects.forEach(sub => {
                        const opt = document.createElement("option");
                        opt.value = sub._id;
                        opt.textContent = `${sub.code} - ${sub.name} (Sem ${sub.semester || 1})`;
                        if (activeSubject && String(sub._id) === String(activeSubject._id)) {
                            opt.selected = true;
                        }
                        noteSubjectSelect.appendChild(opt);
                    });
                }
            } catch (err) {
                noteSubjectSelect.innerHTML = '<option value="">Failed to load subjects</option>';
            }
        }

        uploadNoteModal.style.display = "flex";
        if (noteTitleInput) noteTitleInput.focus();
    }

    function closeUploadModal() {
        if (!uploadNoteModal) return;
        uploadNoteModal.style.display = "none";
        if (uploadNoteError) {
            uploadNoteError.textContent = "";
            uploadNoteError.style.display = "none";
        }
    }

    if (uploadNoteBtn) {
        uploadNoteBtn.addEventListener("click", openUploadModal);
    }
    if (closeUploadNoteModalBtn) {
        closeUploadNoteModalBtn.addEventListener("click", closeUploadModal);
    }
    if (cancelUploadNoteModalBtn) {
        cancelUploadNoteModalBtn.addEventListener("click", closeUploadModal);
    }
    if (uploadNoteModal) {
        uploadNoteModal.addEventListener("click", function (e) {
            if (e.target === uploadNoteModal) {
                closeUploadModal();
            }
        });
    }

    // 5. Upload Form Submission
    if (uploadNoteForm) {
        uploadNoteForm.addEventListener("submit", async function (e) {
            e.preventDefault();
            if (!canManage) {
                alert("Unauthorized: Only Admin and Faculty accounts can upload study materials.");
                return;
            }

            const subjectId = noteSubjectSelect.value;
            if (!subjectId) {
                if (uploadNoteError) {
                    uploadNoteError.textContent = "Please select a valid subject.";
                    uploadNoteError.style.display = "block";
                }
                return;
            }

            const file = noteFileInput.files[0];
            if (!file) {
                if (uploadNoteError) {
                    uploadNoteError.textContent = "Please choose a file to upload.";
                    uploadNoteError.style.display = "block";
                }
                return;
            }

            const formData = new FormData();
            formData.append("title", noteTitleInput.value.trim());
            formData.append("subject", subjectId);
            formData.append("unit", noteUnitInput.value);
            formData.append("description", noteDescInput.value.trim());
            formData.append("tags", noteTagsInput.value.trim());
            formData.append("isPublic", noteIsPublicInput.checked ? "true" : "false");
            formData.append("file", file);

            if (submitUploadNoteBtn) {
                submitUploadNoteBtn.disabled = true;
                submitUploadNoteBtn.textContent = "Uploading Document...";
            }
            if (uploadNoteError) {
                uploadNoteError.textContent = "";
                uploadNoteError.style.display = "none";
            }

            try {
                await api.uploadNoteWithFile(formData);
                closeUploadModal();
                await loadNotes();
            } catch (err) {
                console.error("[Note Upload Error]:", err);
                if (uploadNoteError) {
                    uploadNoteError.textContent = err.message || "Failed to upload note.";
                    uploadNoteError.style.display = "block";
                } else {
                    alert(err.message || "Failed to upload note.");
                }
            } finally {
                if (submitUploadNoteBtn) {
                    submitUploadNoteBtn.disabled = false;
                    submitUploadNoteBtn.textContent = "Upload Document";
                }
            }
        });
    }

    // 6. Delete Note
    async function deleteNote(noteId, title) {
        if (!confirm(`Are you sure you want to delete "${title}"?`)) {
            return;
        }

        try {
            await api.deleteNote(noteId);
            await loadNotes();
        } catch (err) {
            console.error("[Note Delete Error]:", err);
            alert(`Failed to delete note: ${err.message}`);
        }
    }

    window.CampusHubNotes = {
        openUploadModal,
        deleteNote,
        reload: loadNotes
    };

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(loadNotes, 300);
        });
    }

    // Initial load
    loadNotes();
=======
document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const selectedSubjectId = params.get('subject');

    // DOM Elements
    const searchInput = document.getElementById('globalSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const subjectFilter = document.getElementById('subjectFilter');
    const unitFilter = document.getElementById('unitFilter');
    const sortFilter = document.getElementById('sortFilter');
    const tabButtons = document.querySelectorAll('.visibility_tabs .tab_pill');
    const notesGrid = document.getElementById('notesGrid');
    const loadingState = document.getElementById('notesLoadingState');
    const emptyState = document.getElementById('notesEmptyState');
    const countPill = document.getElementById('totalNotesCountPill');

    const backToSubjectsBtn = document.getElementById('backToSubjectsBtn');
    const bannerSubjectCode = document.getElementById('bannerSubjectCode');
    const bannerTitle = document.getElementById('bannerTitle');
    const bannerDesc = document.getElementById('bannerDescription');
    const bannerTeacherItem = document.getElementById('bannerTeacherItem');
    const bannerTeacher = document.getElementById('bannerTeacher');
    const bannerSemesterItem = document.getElementById('bannerSemesterItem');
    const bannerSemester = document.getElementById('bannerSemester');
    const bannerIcon = document.getElementById('bannerIcon');

    const activeFiltersBar = document.getElementById('activeFiltersBar');
    const activeChips = document.getElementById('activeChips');
    const clearAllFiltersBtn = document.getElementById('clearAllFiltersBtn');

    // Modal Elements
    const noteModalOverlay = document.getElementById('noteModalOverlay');
    const noteForm = document.getElementById('noteForm');
    const modalTitle = document.getElementById('modalTitle');
    const editNoteIdInput = document.getElementById('editNoteId');
    const noteTitleInput = document.getElementById('noteTitleInput');
    const titleCharCounter = document.getElementById('titleCharCounter');
    const noteSubjectSelect = document.getElementById('noteSubjectSelect');
    const noteUnitSelect = document.getElementById('noteUnitSelect');
    const noteContentInput = document.getElementById('noteContentInput');
    const noteTagsInput = document.getElementById('noteTagsInput');
    const noteFileInput = document.getElementById('noteFileInput');
    const fileDropzone = document.getElementById('fileDropzone');
    const dropzonePrompt = document.getElementById('dropzonePrompt');
    const fileSelectedPreview = document.getElementById('fileSelectedPreview');
    const previewName = document.getElementById('previewName');
    const previewSize = document.getElementById('previewSize');
    const previewIcon = document.getElementById('previewIcon');
    const removeFileBtn = document.getElementById('removeFileBtn');
    const editFileNotice = document.getElementById('editFileNotice');
    const attachmentGroup = document.getElementById('attachmentGroup');
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    const saveBtnText = document.getElementById('saveBtnText');
    const openCreateModalBtn = document.getElementById('openCreateModalBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelModalBtn = document.getElementById('cancelModalBtn');

    // Delete Modal Elements
    const deleteModalOverlay = document.getElementById('deleteModalOverlay');
    const deleteTargetNoteTitle = document.getElementById('deleteTargetNoteTitle');
    const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    let allNotes = [];
    let allSubjects = [];
    let currentVisibility = 'all';
    let currentSubject = selectedSubjectId || 'all';
    let currentUnit = 'all';
    let currentSort = 'newest';
    let currentSearch = '';
    let targetDeleteNote = null;
    let selectedUploadFile = null;

    // 1. Load Subject Details if ?subject=<id> is present
    async function loadSubjectBanner() {
        if (!selectedSubjectId) return;

        try {
            const res = await CampusAPI.getSubject(selectedSubjectId);
            const sub = res?.data?.subject;
            if (sub) {
                if (backToSubjectsBtn) {
                    backToSubjectsBtn.hidden = false;
                    backToSubjectsBtn.href = `subject-details.html?id=${encodeURIComponent(sub._id || selectedSubjectId)}`;
                }
                if (bannerSubjectCode) {
                    bannerSubjectCode.textContent = sub.code || 'COURSE';
                    bannerSubjectCode.hidden = false;
                }
                if (bannerTitle) bannerTitle.textContent = sub.name || 'Subject Notes';
                if (bannerDesc) bannerDesc.textContent = sub.description || 'Comprehensive lecture notes and study material.';
                if (bannerTeacher && sub.teacher) {
                    bannerTeacher.textContent = sub.teacher;
                    bannerTeacherItem.hidden = false;
                }
                if (bannerSemester && sub.semester) {
                    bannerSemester.textContent = `Semester ${sub.semester}`;
                    bannerSemesterItem.hidden = false;
                }
                if (bannerIcon && sub.icon) bannerIcon.textContent = sub.icon;
                document.title = `CampusHub | ${sub.name || 'Notes'}`;
            }
        } catch (err) {
            console.warn('Could not load subject header info:', err.message);
        }
    }

    // 2. Load Subjects for filter & modal dropdowns
    async function loadSubjects() {
        try {
            const res = await CampusAPI.getSubjects();
            allSubjects = res?.data?.subjects || [];

            // Populate filter
            subjectFilter.innerHTML = '<option value="all">All Subjects</option>';
            // Populate modal select
            noteSubjectSelect.innerHTML = '<option value="" disabled selected>Select course subject...</option>';

            allSubjects.forEach(s => {
                const optFilter = new Option(`${s.name} (${s.code})`, s._id);
                subjectFilter.append(optFilter);

                const optModal = new Option(`${s.name} (${s.code})`, s._id);
                noteSubjectSelect.append(optModal);
            });

            if (selectedSubjectId) {
                subjectFilter.value = selectedSubjectId;
                currentSubject = selectedSubjectId;
                noteSubjectSelect.value = selectedSubjectId;
            }
        } catch (err) {
            console.error('Failed to load subjects:', err.message);
        }
    }

    // 3. Load Notes from API
    async function loadNotes() {
        loadingState.hidden = false;
        notesGrid.hidden = true;
        emptyState.hidden = true;

        try {
            const queryParams = { limit: 100 };
            if (selectedSubjectId) {
                queryParams.subject = selectedSubjectId;
            }

            const res = await CampusAPI.getNotes(queryParams);
            allNotes = res?.data?.notes || [];
            renderNotes();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
            notesGrid.innerHTML = `<p style="padding:40px;color:var(--danger);text-align:center;">Failed to load notes: ${err.message}</p>`;
            notesGrid.hidden = false;
        } finally {
            loadingState.hidden = true;
        }
    }

    // 4. Filter and Render Notes
    function renderNotes() {
        const currentUser = CampusAPI.getCurrentUser();
        const currentUserId = String(currentUser?.id || currentUser?._id || '');

        let filtered = allNotes.filter(note => {
            // Search Query
            if (currentSearch) {
                const term = currentSearch.toLowerCase();
                const matchTitle = (note.title || '').toLowerCase().includes(term);
                const matchDesc = (note.description || '').toLowerCase().includes(term);
                const matchAuthor = (note.author?.name || '').toLowerCase().includes(term);
                const matchSubject = (note.subject?.name || '' + ' ' + (note.subject?.code || '')).toLowerCase().includes(term);
                const matchTags = Array.isArray(note.tags) && note.tags.some(t => (t || '').toLowerCase().includes(term));
                if (!matchTitle && !matchDesc && !matchAuthor && !matchSubject && !matchTags) return false;
            }

            // Visibility tab
            if (currentVisibility === 'community' && !note.isPublic) return false;
            if (currentVisibility === 'mine') {
                const authorId = String(note.author?._id || note.author || '');
                if (authorId !== currentUserId) return false;
            }

            // Subject Filter
            if (currentSubject !== 'all') {
                const noteSubId = String(note.subject?._id || note.subject || '');
                if (noteSubId !== currentSubject) return false;
            }

            // Unit Filter
            if (currentUnit !== 'all') {
                if (Number(note.unit) !== Number(currentUnit)) return false;
            }

            return true;
        });

        // Sorting
        filtered.sort((a, b) => {
            if (currentSort === 'likes') {
                const aLikes = Array.isArray(a.likes) ? a.likes.length : 0;
                const bLikes = Array.isArray(b.likes) ? b.likes.length : 0;
                return bLikes - aLikes;
            } else if (currentSort === 'az') {
                return (a.title || '').localeCompare(b.title || '');
            } else if (currentSort === 'za') {
                return (b.title || '').localeCompare(a.title || '');
            } else {
                // newest
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            }
        });

        // Update Counter
        if (countPill) {
            countPill.textContent = `${filtered.length} Note${filtered.length === 1 ? '' : 's'}`;
        }

        // Render Active Filter Chips
        renderActiveFilters();

        // Render Grid
        notesGrid.replaceChildren();

        if (filtered.length === 0) {
            notesGrid.hidden = true;
            emptyState.hidden = false;
        } else {
            notesGrid.hidden = false;
            emptyState.hidden = true;

            filtered.forEach(note => {
                const card = CampusUI.note(note, loadNotes, {
                    onEdit: openEditModal,
                    onDelete: openDeleteModal
                });
                notesGrid.appendChild(card);
            });
        }
    }

    function renderActiveFilters() {
        activeChips.replaceChildren();
        let hasActive = false;

        if (currentSearch) {
            hasActive = true;
            const chip = document.createElement('span');
            chip.className = 'active_chip';
            chip.textContent = `Search: "${currentSearch}"`;
            activeChips.appendChild(chip);
        }

        if (currentVisibility !== 'all') {
            hasActive = true;
            const chip = document.createElement('span');
            chip.className = 'active_chip';
            chip.textContent = currentVisibility === 'community' ? 'Community Notes' : 'My Notes';
            activeChips.appendChild(chip);
        }

        if (currentSubject !== 'all') {
            hasActive = true;
            const subObj = allSubjects.find(s => s._id === currentSubject);
            const chip = document.createElement('span');
            chip.className = 'active_chip';
            chip.textContent = subObj ? subObj.code : 'Subject Filter';
            activeChips.appendChild(chip);
        }

        if (currentUnit !== 'all') {
            hasActive = true;
            const chip = document.createElement('span');
            chip.className = 'active_chip';
            chip.textContent = `Unit ${currentUnit}`;
            activeChips.appendChild(chip);
        }

        activeFiltersBar.hidden = !hasActive;
    }

    function resetFilters() {
        currentSearch = '';
        if (searchInput) searchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.hidden = true;

        currentVisibility = 'all';
        tabButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === 'all'));

        currentSubject = selectedSubjectId || 'all';
        subjectFilter.value = currentSubject;

        currentUnit = 'all';
        unitFilter.value = 'all';

        currentSort = 'newest';
        sortFilter.value = 'newest';

        renderNotes();
    }

    // 5. Create & Edit Modal Operations
    function openCreateModal() {
        editNoteIdInput.value = '';
        modalTitle.textContent = 'Create Study Note';
        saveBtnText.textContent = 'Save Note';
        noteForm.reset();
        selectedUploadFile = null;
        updateFilePreviewUI();
        titleCharCounter.textContent = '0/150';

        if (selectedSubjectId) {
            noteSubjectSelect.value = selectedSubjectId;
        }

        attachmentGroup.hidden = false;
        editFileNotice.hidden = true;
        noteModalOverlay.hidden = false;
        noteTitleInput.focus();
    }

    function openEditModal(note) {
        editNoteIdInput.value = note._id;
        modalTitle.textContent = 'Edit Study Note';
        saveBtnText.textContent = 'Update Note';

        noteTitleInput.value = note.title || '';
        titleCharCounter.textContent = `${(note.title || '').length}/150`;

        const subId = note.subject?._id || note.subject || '';
        noteSubjectSelect.value = subId;
        noteUnitSelect.value = String(note.unit || '1');

        const radios = document.getElementsByName('noteVisibility');
        for (const radio of radios) {
            radio.checked = (radio.value === 'true' && note.isPublic) || (radio.value === 'false' && !note.isPublic);
        }

        noteContentInput.value = note.description || '';
        noteTagsInput.value = Array.isArray(note.tags) ? note.tags.join(', ') : '';

        // If file already attached, show notice that file cannot be replaced in-place
        selectedUploadFile = null;
        updateFilePreviewUI();
        if (note.fileName) {
            editFileNotice.hidden = false;
            editFileNotice.textContent = `Attached file: ${note.fileName} (${CampusUI.formatBytes(note.fileSize)}). Attachments cannot be replaced during edit.`;
            fileDropzone.hidden = true;
        } else {
            editFileNotice.hidden = true;
            fileDropzone.hidden = false;
        }

        noteModalOverlay.hidden = false;
        noteTitleInput.focus();
    }

    function closeNoteModal() {
        noteModalOverlay.hidden = true;
        noteForm.reset();
        selectedUploadFile = null;
        updateFilePreviewUI();
    }

    function handleFileSelection(file) {
        if (!file) return;
        const maxSizeBytes = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSizeBytes) {
            CampusUI.toast('File exceeds the 10MB limit.', 'error');
            return;
        }

        selectedUploadFile = file;
        updateFilePreviewUI();
    }

    function updateFilePreviewUI() {
        if (selectedUploadFile) {
            dropzonePrompt.hidden = true;
            fileSelectedPreview.hidden = false;
            previewName.textContent = selectedUploadFile.name;
            previewSize.textContent = CampusUI.formatBytes(selectedUploadFile.size);
            const meta = CampusUI.getFileTypeMeta(selectedUploadFile.name);
            previewIcon.textContent = meta.icon;
        } else {
            dropzonePrompt.hidden = false;
            fileSelectedPreview.hidden = true;
            noteFileInput.value = '';
        }
    }

    // Modal Form Submit
    noteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const editId = editNoteIdInput.value;
        const isEditing = Boolean(editId);

        const titleVal = noteTitleInput.value.trim();
        const subjectVal = noteSubjectSelect.value;
        const unitVal = Number(noteUnitSelect.value) || 1;
        const descVal = noteContentInput.value.trim();
        const tagsVal = noteTagsInput.value
            .split(',')
            .map(t => t.trim())
            .filter(Boolean);

        const visibilityRadios = document.getElementsByName('noteVisibility');
        let isPublicVal = false;
        for (const radio of visibilityRadios) {
            if (radio.checked) isPublicVal = radio.value === 'true';
        }

        saveNoteBtn.disabled = true;
        saveBtnText.textContent = isEditing ? 'Updating...' : 'Saving...';

        try {
            if (isEditing) {
                // Update note via PATCH /api/v1/notes/:id
                const payload = {
                    title: titleVal,
                    description: descVal,
                    unit: unitVal,
                    tags: tagsVal,
                    isPublic: isPublicVal
                };
                await CampusAPI.request(`/notes/${editId}`, {
                    method: 'PATCH',
                    body: JSON.stringify(payload)
                });
                CampusUI.toast('Note updated successfully!', 'success');
            } else {
                // Create note via POST /api/v1/notes or /api/v1/notes/with-file
                const payload = {
                    title: titleVal,
                    description: descVal,
                    subject: subjectVal,
                    unit: unitVal,
                    tags: JSON.stringify(tagsVal),
                    isPublic: isPublicVal
                };

                if (selectedUploadFile) {
                    const formData = new FormData();
                    for (const [key, val] of Object.entries(payload)) {
                        formData.append(key, val);
                    }
                    formData.append('file', selectedUploadFile);
                    await CampusAPI.uploadNoteWithFile(formData);
                } else {
                    payload.tags = tagsVal;
                    await CampusAPI.createNote(payload);
                }
                CampusUI.toast('Note created successfully!', 'success');
            }

            closeNoteModal();
            await loadNotes();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            saveNoteBtn.disabled = false;
            saveBtnText.textContent = isEditing ? 'Update Note' : 'Save Note';
        }
    });

    // 6. Delete Note Operations
    function openDeleteModal(note) {
        targetDeleteNote = note;
        deleteTargetNoteTitle.textContent = `"${note.title}"`;
        deleteModalOverlay.hidden = false;
    }

    function closeDeleteModal() {
        deleteModalOverlay.hidden = true;
        targetDeleteNote = null;
    }

    confirmDeleteBtn.addEventListener('click', async () => {
        if (!targetDeleteNote) return;
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = 'Deleting...';

        try {
            await CampusAPI.request(`/notes/${targetDeleteNote._id}`, { method: 'DELETE' });
            CampusUI.toast('Note deleted successfully.', 'success');
            closeDeleteModal();
            await loadNotes();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Delete Note';
        }
    });

    // 7. Event Listeners Setup
    // Search input with debounce
    let searchDebounceTimer;
    searchInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        clearSearchBtn.hidden = val.length === 0;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            currentSearch = val;
            renderNotes();
        }, 200);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.hidden = true;
        currentSearch = '';
        renderNotes();
    });

    // Visibility tabs
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentVisibility = btn.dataset.tab;
            renderNotes();
        });
    });

    // Subject dropdown
    subjectFilter.addEventListener('change', (e) => {
        currentSubject = e.target.value;
        renderNotes();
    });

    // Unit dropdown
    unitFilter.addEventListener('change', (e) => {
        currentUnit = e.target.value;
        renderNotes();
    });

    // Sort dropdown
    sortFilter.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderNotes();
    });

    // Character counter
    noteTitleInput.addEventListener('input', (e) => {
        titleCharCounter.textContent = `${e.target.value.length}/150`;
    });

    // Drag and drop for attachment
    fileDropzone.addEventListener('click', () => noteFileInput.click());
    fileDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileDropzone.classList.add('dragover');
    });
    fileDropzone.addEventListener('dragleave', () => {
        fileDropzone.classList.remove('dragover');
    });
    fileDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        fileDropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFileSelection(e.dataTransfer.files[0]);
        }
    });
    noteFileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFileSelection(e.target.files[0]);
        }
    });
    removeFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedUploadFile = null;
        updateFilePreviewUI();
    });

    // Buttons
    openCreateModalBtn.addEventListener('click', openCreateModal);
    closeModalBtn.addEventListener('click', closeNoteModal);
    cancelModalBtn.addEventListener('click', closeNoteModal);
    closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    clearAllFiltersBtn.addEventListener('click', resetFilters);
    document.getElementById('emptyClearBtn')?.addEventListener('click', resetFilters);
    document.getElementById('emptyCreateBtn')?.addEventListener('click', openCreateModal);

    // Close modal on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!noteModalOverlay.hidden) closeNoteModal();
            if (!deleteModalOverlay.hidden) closeDeleteModal();
        }
    });

    // Initial Execution
    await loadSubjectBanner();
    await loadSubjects();
    await loadNotes();
>>>>>>> f4c2c71 (Leaderboard page)
});
