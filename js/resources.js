document.addEventListener('DOMContentLoaded', async () => {
    // DOM Elements
    const searchInput = document.getElementById('globalSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const typeFilter = document.getElementById('typeFilter');
    const sortFilter = document.getElementById('sortFilter');
    const clearFiltersBtn = document.getElementById('clearFilters');
    const resourceGrid = document.getElementById('resourceGrid');
    const resourceCount = document.getElementById('resourceCount');
    const emptyState = document.getElementById('emptyState');
    const emptyUploadBtn = document.getElementById('emptyUploadBtn');
    const loadingState = document.getElementById('resourcesLoadingState');

    // Upload Panel Elements
    const toggleUploadBtn = document.getElementById('toggleUploadBtn');
    const toggleUploadText = document.getElementById('toggleUploadText');
    const toggleUploadIcon = document.getElementById('toggleUploadIcon');
    const uploadPanel = document.getElementById('uploadPanel');
    const closeUploadPanelBtn = document.getElementById('closeUploadPanelBtn');
    const cancelUploadBtn = document.getElementById('cancelUploadBtn');
    const uploadForm = document.getElementById('resourceUploadForm');
    const fileInput = document.getElementById('resourceFileInput');
    const dropzone = document.getElementById('resourceDropzone');
    const dropzoneBody = document.getElementById('dropzoneBody');
    const selectedFileCard = document.getElementById('selectedFileCard');
    const selectedFileName = document.getElementById('selectedFileName');
    const selectedFileSize = document.getElementById('selectedFileSize');
    const filePreviewIcon = document.getElementById('filePreviewIcon');
    const removeSelectedFileBtn = document.getElementById('removeSelectedFileBtn');
    const submitUploadBtn = document.getElementById('submitUploadBtn');
    const uploadBtnText = document.getElementById('uploadBtnText');

    let allResources = [];
    let selectedFile = null;

    // Helper: Determine File Category
    function getFileCategory(item) {
        const ext = (item.originalName || item.fileName || '').split('.').pop().toLowerCase();
        const mime = (item.mimetype || '').toLowerCase();

        if (ext === 'pdf' || mime.includes('pdf')) return 'pdf';
        if (['ppt', 'pptx'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) return 'ppt';
        if (['doc', 'docx'].includes(ext) || mime.includes('word') || mime.includes('document')) return 'doc';
        if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) || mime.startsWith('image/')) return 'img';
        if (['txt', 'md', 'rtf'].includes(ext) || mime.includes('plain')) return 'txt';
        return 'other';
    }

    // Helper: Create Modern Resource Card
    function createResourceCard(item) {
        const card = document.createElement('article');
        card.className = 'resource_card ch-resource-card';

        const category = getFileCategory(item);
        const meta = CampusUI.getFileTypeMeta(item.originalName || item.fileName);

        // Top Row: Type Badge + File Size
        const cardTop = document.createElement('div');
        cardTop.className = 'card_top';

        const typeBadge = document.createElement('span');
        typeBadge.className = `type_badge type_${category}`;
        typeBadge.textContent = meta.label;

        const sizePill = document.createElement('span');
        sizePill.className = 'size_pill';
        sizePill.textContent = CampusUI.formatBytes(item.fileSize);

        cardTop.append(typeBadge, sizePill);

        // Card Body: Large Icon + Title + Upload Date
        const cardBody = document.createElement('div');
        cardBody.className = 'card_body';

        const iconBox = document.createElement('div');
        iconBox.className = 'file_icon_box';
        iconBox.textContent = meta.icon;

        const fileInfo = document.createElement('div');
        fileInfo.className = 'file_info';

        const title = document.createElement('h3');
        title.className = 'file_title';
        title.textContent = item.originalName || item.fileName;
        title.title = item.originalName || item.fileName;

        const uploadDate = document.createElement('span');
        uploadDate.className = 'file_date';
        uploadDate.textContent = `Uploaded ${CampusUI.formatDate(item.createdAt)}`;

        fileInfo.append(title, uploadDate);
        cardBody.append(iconBox, fileInfo);

        // Card Actions: Download + Copy Link
        const cardActions = document.createElement('div');
        cardActions.className = 'card_actions';

        const downloadBtn = document.createElement('button');
        downloadBtn.type = 'button';
        downloadBtn.className = 'btn_download';
        downloadBtn.innerHTML = '<span>📥</span> Download';
        downloadBtn.addEventListener('click', () => CampusUI.download(item.fileName));

        const copyLinkBtn = document.createElement('button');
        copyLinkBtn.type = 'button';
        copyLinkBtn.className = 'btn_copy_link';
        copyLinkBtn.innerHTML = '<span>🔗</span> Copy Link';
        copyLinkBtn.title = 'Copy direct download link';
        copyLinkBtn.addEventListener('click', async () => {
            const url = `${window.location.origin}/api/v1/resources/download/${encodeURIComponent(item.fileName)}`;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(url);
                } else {
                    const temp = document.createElement('textarea');
                    temp.value = url;
                    document.body.appendChild(temp);
                    temp.select();
                    document.execCommand('copy');
                    temp.remove();
                }
                CampusUI.toast('Download link copied to clipboard!', 'success');
            } catch {
                CampusUI.toast('Could not copy link to clipboard.', 'error');
            }
        });

        cardActions.append(downloadBtn, copyLinkBtn);
        card.append(cardTop, cardBody, cardActions);

        return card;
    }

    // 1. Render Resources with Filtering & Sorting
    function render() {
        const searchTerm = (searchInput?.value || '').trim().toLowerCase();
        const selectedType = typeFilter.value;
        const selectedSort = sortFilter.value;

        let filtered = allResources.filter(item => {
            // Search Query
            if (searchTerm) {
                const name = (item.originalName || item.fileName || '').toLowerCase();
                if (!name.includes(searchTerm)) return false;
            }

            // Category Type Filter
            if (selectedType !== 'All') {
                const cat = getFileCategory(item);
                if (cat !== selectedType) return false;
            }

            return true;
        });

        // Sorting
        filtered.sort((a, b) => {
            if (selectedSort === 'az') {
                return (a.originalName || a.fileName).localeCompare(b.originalName || b.fileName);
            } else if (selectedSort === 'za') {
                return (b.originalName || b.fileName).localeCompare(a.originalName || a.fileName);
            } else if (selectedSort === 'oldest') {
                return new Date(a.createdAt) - new Date(b.createdAt);
            } else if (selectedSort === 'size_desc') {
                return (b.fileSize || 0) - (a.fileSize || 0);
            } else if (selectedSort === 'size_asc') {
                return (a.fileSize || 0) - (b.fileSize || 0);
            } else {
                // newest
                return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });

        // Update Count
        if (resourceCount) {
            resourceCount.textContent = `${filtered.length} Resource${filtered.length === 1 ? '' : 's'}`;
        }

        // Show/hide Clear Filters button
        const hasFiltersActive = searchTerm.length > 0 || selectedType !== 'All';
        if (clearFiltersBtn) {
            clearFiltersBtn.hidden = !hasFiltersActive;
        }

        // Render Grid
        resourceGrid.replaceChildren();

        if (filtered.length === 0) {
            resourceGrid.hidden = true;
            emptyState.hidden = false;
        } else {
            resourceGrid.hidden = false;
            emptyState.hidden = true;
            filtered.forEach(item => {
                const card = createResourceCard(item);
                resourceGrid.appendChild(card);
            });
        }
    }

    // 2. Load Resources from Server
    async function loadResources() {
        loadingState.hidden = false;
        resourceGrid.hidden = true;
        emptyState.hidden = true;

        try {
            const result = await CampusAPI.request('/resources');
            allResources = result?.data?.resources || [];
            render();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
            resourceGrid.innerHTML = `<p style="padding:40px;color:var(--danger);text-align:center;">Failed to load resources: ${err.message}</p>`;
            resourceGrid.hidden = false;
        } finally {
            loadingState.hidden = true;
        }
    }

    // 3. Upload Panel Operations
    function toggleUploadPanel(show) {
        const isHidden = uploadPanel.hidden;
        const willShow = show !== undefined ? show : isHidden;

        uploadPanel.hidden = !willShow;
        toggleUploadText.textContent = willShow ? 'Close Upload' : 'Upload Resource';
        toggleUploadIcon.textContent = willShow ? '✕' : '➕';

        if (willShow) {
            uploadPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    function setFile(file) {
        if (!file) return;
        const maxSizeBytes = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSizeBytes) {
            CampusUI.toast('File exceeds the 10MB limit.', 'error');
            return;
        }

        selectedFile = file;
        dropzoneBody.hidden = true;
        selectedFileCard.hidden = false;
        selectedFileName.textContent = file.name;
        selectedFileSize.textContent = CampusUI.formatBytes(file.size);
        const meta = CampusUI.getFileTypeMeta(file.name);
        filePreviewIcon.textContent = meta.icon;
        submitUploadBtn.disabled = false;
    }

    function clearSelectedFile() {
        selectedFile = null;
        fileInput.value = '';
        dropzoneBody.hidden = false;
        selectedFileCard.hidden = true;
        submitUploadBtn.disabled = true;
    }

    // Dropzone Events
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            setFile(e.dataTransfer.files[0]);
        }
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            setFile(e.target.files[0]);
        }
    });
    removeSelectedFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearSelectedFile();
    });

    // Form Submit
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        submitUploadBtn.disabled = true;
        uploadBtnText.textContent = 'Uploading...';

        try {
            const formData = new FormData();
            formData.append('file', selectedFile);

            await CampusAPI.request('/resources/upload', {
                method: 'POST',
                body: formData
            });

            CampusUI.toast('Resource uploaded successfully!', 'success');
            clearSelectedFile();
            toggleUploadPanel(false);
            await loadResources();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            submitUploadBtn.disabled = false;
            uploadBtnText.textContent = 'Upload File';
        }
    });

    // 4. Event Listeners Setup
    // Search input with debounce
    let searchDebounceTimer;
    searchInput?.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        if (clearSearchBtn) clearSearchBtn.hidden = val.length === 0;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            render();
        }, 200);
    });

    clearSearchBtn?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        clearSearchBtn.hidden = true;
        render();
    });

    typeFilter.addEventListener('change', render);
    sortFilter.addEventListener('change', render);

    clearFiltersBtn?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (clearSearchBtn) clearSearchBtn.hidden = true;
        typeFilter.value = 'All';
        sortFilter.value = 'newest';
        render();
    });

    toggleUploadBtn.addEventListener('click', () => toggleUploadPanel());
    closeUploadPanelBtn.addEventListener('click', () => toggleUploadPanel(false));
    cancelUploadBtn.addEventListener('click', () => {
        clearSelectedFile();
        toggleUploadPanel(false);
    });
    emptyUploadBtn?.addEventListener('click', () => toggleUploadPanel(true));

    // Initial Execution
    await loadResources();
});
