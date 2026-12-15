document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const initialDiscussionId = params.get('id');
    const initialSubject = params.get('subject');
    const initialCategory = params.get('category');

    // DOM Elements - Main
    const searchInput = document.getElementById('globalSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const feedTitle = document.getElementById('feedTitle');
    const feedSubtitle = document.getElementById('feedSubtitle');
    const allCountPill = document.getElementById('allCountPill');
    const discussionsContainer = document.getElementById('discussionsContainer');
    const feedLoadingState = document.getElementById('feedLoadingState');
    const emptyState = document.getElementById('emptyState');
    const emptyStartBtn = document.getElementById('emptyStartBtn');
    const loadMoreWrapper = document.getElementById('loadMoreWrapper');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const semesterFilterSelect = document.getElementById('semesterFilterSelect');
    const sortButtons = document.querySelectorAll('.sort_btn');
    const feedNavItems = document.querySelectorAll('.feed_nav_item');
    const categoryPills = document.querySelectorAll('.category_pill');
    const subjectNavList = document.getElementById('subjectNavList');
    const tagsCloud = document.getElementById('tagsCloud');
    const activeFiltersRow = document.getElementById('activeFiltersRow');
    const filterChipsContainer = document.getElementById('filterChipsContainer');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');

    // DOM Elements - Insights
    const statTotalDiscussions = document.getElementById('statTotalDiscussions');
    const statTotalReplies = document.getElementById('statTotalReplies');
    const trendingList = document.getElementById('trendingList');
    const contributorsList = document.getElementById('contributorsList');

    // DOM Elements - Create/Edit Modal
    const discussionModalOverlay = document.getElementById('discussionModalOverlay');
    const discussionModalTitle = document.getElementById('discussionModalTitle');
    const discussionForm = document.getElementById('discussionForm');
    const editDiscussionId = document.getElementById('editDiscussionId');
    const discussionTitleInput = document.getElementById('discussionTitleInput');
    const titleCharCounter = document.getElementById('titleCharCounter');
    const discussionCategorySelect = document.getElementById('discussionCategorySelect');
    const discussionSubjectSelect = document.getElementById('discussionSubjectSelect');
    const discussionSemesterSelect = document.getElementById('discussionSemesterSelect');
    const discussionContentInput = document.getElementById('discussionContentInput');
    const discussionTagsInput = document.getElementById('discussionTagsInput');
    const tagsPreviewRow = document.getElementById('tagsPreviewRow');
    const submitDiscussionBtn = document.getElementById('submitDiscussionBtn');
    const submitDiscussionBtnText = document.getElementById('submitDiscussionBtnText');
    const openCreateModalBtn = document.getElementById('openCreateModalBtn');
    const closeDiscussionModalBtn = document.getElementById('closeDiscussionModalBtn');
    const cancelDiscussionModalBtn = document.getElementById('cancelDiscussionModalBtn');

    // DOM Elements - Detail Modal
    const detailModalOverlay = document.getElementById('detailModalOverlay');
    const closeDetailModalBtn = document.getElementById('closeDetailModalBtn');
    const detailAuthorAvatar = document.getElementById('detailAuthorAvatar');
    const detailAuthorName = document.getElementById('detailAuthorName');
    const detailAuthorDept = document.getElementById('detailAuthorDept');
    const detailCategoryBadge = document.getElementById('detailCategoryBadge');
    const detailSubjectBadge = document.getElementById('detailSubjectBadge');
    const detailTimestamp = document.getElementById('detailTimestamp');
    const detailTitle = document.getElementById('detailTitle');
    const detailContentText = document.getElementById('detailContentText');
    const detailTagsRow = document.getElementById('detailTagsRow');
    const detailUpvoteBtn = document.getElementById('detailUpvoteBtn');
    const detailVoteCount = document.getElementById('detailVoteCount');
    const detailDownvoteBtn = document.getElementById('detailDownvoteBtn');
    const detailViewsCount = document.getElementById('detailViewsCount');
    const detailReplyCount = document.getElementById('detailReplyCount');
    const detailBookmarkBtn = document.getElementById('detailBookmarkBtn');
    const detailBookmarkText = document.getElementById('detailBookmarkText');
    const detailShareBtn = document.getElementById('detailShareBtn');
    const detailReportBtn = document.getElementById('detailReportBtn');
    const detailAuthorControls = document.getElementById('detailAuthorControls');
    const detailEditBtn = document.getElementById('detailEditBtn');
    const detailDeleteBtn = document.getElementById('detailDeleteBtn');

    // Replies in Detail Modal
    const repliesCountHeader = document.getElementById('repliesCountHeader');
    const replyForm = document.getElementById('replyForm');
    const replyCurrentUserAvatar = document.getElementById('replyCurrentUserAvatar');
    const replyContentInput = document.getElementById('replyContentInput');
    const submitReplyBtn = document.getElementById('submitReplyBtn');
    const repliesList = document.getElementById('repliesList');

    // Report Modal
    const reportModalOverlay = document.getElementById('reportModalOverlay');
    const closeReportModalBtn = document.getElementById('closeReportModalBtn');
    const cancelReportBtn = document.getElementById('cancelReportBtn');
    const reportForm = document.getElementById('reportForm');

    // Delete Modal
    const deleteModalOverlay = document.getElementById('deleteModalOverlay');
    const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const deleteModalMessage = document.getElementById('deleteModalMessage');

    // State Variables
    let currentFeedFilter = 'all';
    let currentCategory = initialCategory || 'All';
    let currentSubject = initialSubject || 'all';
    let currentSemester = 'all';
    let currentSort = 'newest';
    let currentSearch = '';
    let currentTag = '';
    let currentPage = 1;
    let totalPages = 1;

    let allSubjects = [];
    let loadedDiscussions = [];
    let activeDetailDiscussion = null;
    let targetDelete = null; // { type: 'discussion' | 'reply', id, replyId }
    let targetReportId = null;

    // Helper: Format Time Ago
    function timeAgo(dateString) {
        if (!dateString) return '';
        const now = new Date();
        const past = new Date(dateString);
        const seconds = Math.floor((now - past) / 1000);

        if (seconds < 60) return 'Just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        if (days < 30) return `${days}d ago`;
        const months = Math.floor(days / 30);
        if (months < 12) return `${months}mo ago`;
        return `${Math.floor(months / 12)}y ago`;
    }

    // Helper: Category Class Map
    function getCategoryClass(category) {
        switch (category) {
            case 'Academic Doubts': return 'cat_academic';
            case 'Programming Help': return 'cat_programming';
            case 'Assignment Help': return 'cat_assignment';
            case 'Exam Preparation': return 'cat_exam';
            case 'Project Discussion': return 'cat_project';
            case 'Career Guidance': return 'cat_career';
            default: return 'cat_general';
        }
    }

    // Helper: Check Current User
    function getCurrentUserId() {
        const user = CampusAPI.getCurrentUser();
        return String(user?.id || user?._id || '');
    }

    // 1. Load Subjects
    async function loadSubjects() {
        try {
            const res = await CampusAPI.getSubjects();
            allSubjects = res?.data?.subjects || [];

            // Populate subject chips in left column
            subjectNavList.replaceChildren();
            const allChip = document.createElement('span');
            allChip.className = 'subject_chip' + (currentSubject === 'all' ? ' active' : '');
            allChip.textContent = 'All Subjects';
            allChip.dataset.subject = 'all';
            allChip.addEventListener('click', () => {
                document.querySelectorAll('.subject_chip').forEach(c => c.classList.remove('active'));
                allChip.classList.add('active');
                currentSubject = 'all';
                currentPage = 1;
                loadDiscussions();
            });
            subjectNavList.appendChild(allChip);

            allSubjects.forEach(s => {
                const chip = document.createElement('span');
                chip.className = 'subject_chip' + (currentSubject === s._id ? ' active' : '');
                chip.textContent = s.code;
                chip.title = s.name;
                chip.dataset.subject = s._id;
                chip.addEventListener('click', () => {
                    document.querySelectorAll('.subject_chip').forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    currentSubject = s._id;
                    currentPage = 1;
                    loadDiscussions();
                });
                subjectNavList.appendChild(chip);

                // Populate modal select
                const opt = new Option(`${s.name} (${s.code})`, s._id);
                discussionSubjectSelect.append(opt);
            });
        } catch (err) {
            console.error('Failed to load subjects:', err.message);
        }
    }

    // 2. Load Community Stats & Insights
    async function loadCommunityInsights() {
        try {
            const res = await CampusAPI.getCommunityStats();
            const stats = res?.data;
            if (!stats) return;

            if (statTotalDiscussions) statTotalDiscussions.textContent = stats.totalDiscussions || 0;
            if (statTotalReplies) statTotalReplies.textContent = stats.totalReplies || 0;

            // Render Trending Discussions Widget
            if (trendingList) {
                trendingList.replaceChildren();
                if (!stats.trendingDiscussions || stats.trendingDiscussions.length === 0) {
                    trendingList.innerHTML = '<p class="muted_placeholder">No trending discussions yet.</p>';
                } else {
                    stats.trendingDiscussions.forEach(td => {
                        const item = document.createElement('div');
                        item.className = 'trending_item';
                        item.innerHTML = `
                            <span class="trending_item_title">${escapeText(td.title)}</span>
                            <div class="trending_item_meta">
                                <span>▲ ${Array.isArray(td.upvotes) ? td.upvotes.length : 0}</span>
                                <span>💬 ${td.replyCount || 0}</span>
                                <span>${timeAgo(td.createdAt)}</span>
                            </div>
                        `;
                        item.addEventListener('click', () => openDetailModal(td._id));
                        trendingList.appendChild(item);
                    });
                }
            }

            // Render Top Contributors Widget
            if (contributorsList) {
                contributorsList.replaceChildren();
                if (!stats.topContributors || stats.topContributors.length === 0) {
                    contributorsList.innerHTML = '<p class="muted_placeholder">No contributor data yet.</p>';
                } else {
                    stats.topContributors.forEach(c => {
                        const item = document.createElement('div');
                        item.className = 'contributor_item';
                        const initial = c.name ? c.name.charAt(0).toUpperCase() : 'U';
                        item.innerHTML = `
                            <div class="contrib_avatar">${initial}</div>
                            <div class="contrib_info">
                                <div class="contrib_name">${escapeText(c.name)}</div>
                                <div class="contrib_dept">${escapeText(c.department || 'Student')}</div>
                            </div>
                            <span class="contrib_score">${c.count} posts</span>
                        `;
                        contributorsList.appendChild(item);
                    });
                }
            }

            // Render Dynamic Tags Cloud
            if (tagsCloud && Array.isArray(stats.topTags) && stats.topTags.length > 0) {
                tagsCloud.replaceChildren();
                stats.topTags.forEach(t => {
                    const chip = document.createElement('span');
                    chip.className = 'tag_chip' + (currentTag === t.name ? ' active' : '');
                    chip.textContent = `#${t.name}`;
                    chip.addEventListener('click', () => {
                        if (currentTag === t.name) {
                            currentTag = '';
                            chip.classList.remove('active');
                        } else {
                            document.querySelectorAll('.tag_chip').forEach(tc => tc.classList.remove('active'));
                            currentTag = t.name;
                            chip.classList.add('active');
                        }
                        currentPage = 1;
                        loadDiscussions();
                    });
                    tagsCloud.appendChild(chip);
                });
            }
        } catch (err) {
            console.warn('Could not load community insights:', err.message);
        }
    }

    // 3. Load Discussions
    async function loadDiscussions(append = false) {
        if (!append) {
            feedLoadingState.hidden = false;
            discussionsContainer.hidden = true;
            emptyState.hidden = true;
            loadMoreWrapper.hidden = true;
        }

        try {
            const queryParams = {
                page: currentPage,
                limit: 10,
                sort: currentSort
            };

            if (currentFeedFilter !== 'all') queryParams.filter = currentFeedFilter;
            if (currentCategory !== 'All') queryParams.category = currentCategory;
            if (currentSubject !== 'all') queryParams.subject = currentSubject;
            if (currentSemester !== 'all') queryParams.semester = currentSemester;
            if (currentSearch) queryParams.search = currentSearch;
            if (currentTag) queryParams.tag = currentTag;

            const res = await CampusAPI.getDiscussions(queryParams);
            const discussions = res?.data?.discussions || [];
            totalPages = res?.totalPages || 1;

            if (append) {
                loadedDiscussions = loadedDiscussions.concat(discussions);
            } else {
                loadedDiscussions = discussions;
            }

            if (allCountPill && currentFeedFilter === 'all' && currentCategory === 'All') {
                allCountPill.textContent = res?.total || 0;
            }

            updateFeedHeaderTitle();
            renderActiveFiltersBar();
            renderDiscussionsGrid(append ? discussions : loadedDiscussions, append);

            // Manage Load More button
            loadMoreWrapper.hidden = currentPage >= totalPages || loadedDiscussions.length === 0;
        } catch (err) {
            CampusUI.toast(err.message, 'error');
            if (!append) {
                discussionsContainer.innerHTML = `<p style="padding:40px;color:var(--danger);text-align:center;">Failed to load discussions: ${escapeText(err.message)}</p>`;
                discussionsContainer.hidden = false;
            }
        } finally {
            feedLoadingState.hidden = true;
        }
    }

    function updateFeedHeaderTitle() {
        if (currentFeedFilter === 'my') {
            feedTitle.textContent = 'My Discussions';
            feedSubtitle.textContent = 'Questions and discussions created by you.';
        } else if (currentFeedFilter === 'saved') {
            feedTitle.textContent = 'Saved Discussions';
            feedSubtitle.textContent = 'Discussions bookmarked for quick revision and reference.';
        } else if (currentFeedFilter === 'unanswered') {
            feedTitle.textContent = 'Unanswered Questions';
            feedSubtitle.textContent = 'Help your peers by answering these unresolved academic questions.';
        } else if (currentCategory !== 'All') {
            feedTitle.textContent = currentCategory;
            feedSubtitle.textContent = `Browse topics and queries under ${currentCategory}.`;
        } else if (currentSubject !== 'all') {
            const sub = allSubjects.find(s => s._id === currentSubject);
            feedTitle.textContent = sub ? `${sub.name} (${sub.code})` : 'Subject Discussions';
            feedSubtitle.textContent = 'Subject-specific queries and collaborative study threads.';
        } else {
            feedTitle.textContent = 'All Discussions';
            feedSubtitle.textContent = 'Explore questions, academic solutions, and insights shared by students and instructors.';
        }
    }

    function renderActiveFiltersBar() {
        filterChipsContainer.replaceChildren();
        let hasActive = false;

        if (currentSearch) {
            hasActive = true;
            addFilterChip(`Search: "${currentSearch}"`, () => {
                currentSearch = '';
                searchInput.value = '';
                clearSearchBtn.hidden = true;
                currentPage = 1;
                loadDiscussions();
            });
        }

        if (currentFeedFilter !== 'all') {
            hasActive = true;
            addFilterChip(`Feed: ${currentFeedFilter}`, () => {
                currentFeedFilter = 'all';
                feedNavItems.forEach(item => item.classList.toggle('active', item.dataset.filter === 'all'));
                currentPage = 1;
                loadDiscussions();
            });
        }

        if (currentCategory !== 'All') {
            hasActive = true;
            addFilterChip(`Category: ${currentCategory}`, () => {
                currentCategory = 'All';
                categoryPills.forEach(p => p.classList.toggle('active', p.dataset.category === 'All'));
                currentPage = 1;
                loadDiscussions();
            });
        }

        if (currentSubject !== 'all') {
            hasActive = true;
            const sub = allSubjects.find(s => s._id === currentSubject);
            addFilterChip(`Subject: ${sub ? sub.code : 'Subject'}`, () => {
                currentSubject = 'all';
                document.querySelectorAll('.subject_chip').forEach(c => c.classList.toggle('active', c.dataset.subject === 'all'));
                currentPage = 1;
                loadDiscussions();
            });
        }

        if (currentSemester !== 'all') {
            hasActive = true;
            addFilterChip(`Sem ${currentSemester}`, () => {
                currentSemester = 'all';
                semesterFilterSelect.value = 'all';
                currentPage = 1;
                loadDiscussions();
            });
        }

        if (currentTag) {
            hasActive = true;
            addFilterChip(`#${currentTag}`, () => {
                currentTag = '';
                document.querySelectorAll('.tag_chip').forEach(c => c.classList.remove('active'));
                currentPage = 1;
                loadDiscussions();
            });
        }

        activeFiltersRow.hidden = !hasActive;
    }

    function addFilterChip(label, onRemove) {
        const chip = document.createElement('span');
        chip.className = 'active_filter_tag';
        chip.innerHTML = `${escapeText(label)} <span style="cursor:pointer;margin-left:4px;font-weight:bold;">×</span>`;
        chip.querySelector('span').addEventListener('click', onRemove);
        filterChipsContainer.appendChild(chip);
    }

    // 4. Render Discussions Feed
    function renderDiscussionsGrid(discussions, append) {
        if (!append) {
            discussionsContainer.replaceChildren();
        }

        if (loadedDiscussions.length === 0) {
            discussionsContainer.hidden = true;
            emptyState.hidden = false;
            return;
        }

        discussionsContainer.hidden = false;
        emptyState.hidden = true;

        discussions.forEach(d => {
            const card = createDiscussionCard(d);
            discussionsContainer.appendChild(card);
        });
    }

    // Helper: Create Discussion Card DOM
    function createDiscussionCard(discussion) {
        const card = document.createElement('article');
        card.className = 'discussion_card' + (discussion.isPinned ? ' pinned' : '');
        card.id = `discussion-card-${discussion._id}`;

        const currentUserId = getCurrentUserId();
        const isAuthor = String(discussion.author?._id || discussion.author || '') === currentUserId;
        const isUpvoted = Array.isArray(discussion.upvotes) && discussion.upvotes.some(id => String(id) === currentUserId);
        const isBookmarked = Array.isArray(discussion.bookmarkedBy) && discussion.bookmarkedBy.some(id => String(id) === currentUserId);
        const voteCount = (discussion.upvotes?.length || 0) - (discussion.downvotes?.length || 0);

        // Header Row: Author & Badges
        const headerRow = document.createElement('div');
        headerRow.className = 'card_author_row';

        const authorInfo = document.createElement('div');
        authorInfo.className = 'author_info_block';

        const avatar = document.createElement('div');
        avatar.className = 'author_avatar';
        avatar.textContent = discussion.author?.name ? discussion.author.name.charAt(0).toUpperCase() : 'U';

        const metaText = document.createElement('div');
        metaText.className = 'author_meta_text';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'author_meta_name';
        nameSpan.textContent = discussion.author?.name || 'Anonymous Student';
        if (isAuthor) nameSpan.textContent += ' (You)';

        const subSpan = document.createElement('div');
        subSpan.className = 'author_meta_sub';
        const dept = discussion.author?.department || 'Student';
        const sem = discussion.semester || discussion.author?.semester;
        subSpan.textContent = `${dept}${sem ? ` · Sem ${sem}` : ''} • ${timeAgo(discussion.createdAt)}`;

        metaText.append(nameSpan, subSpan);
        authorInfo.append(avatar, metaText);

        const badgesGroup = document.createElement('div');
        badgesGroup.className = 'card_badges_group';

        const catBadge = document.createElement('span');
        catBadge.className = `category_badge ${getCategoryClass(discussion.category)}`;
        catBadge.textContent = discussion.category || 'General';
        badgesGroup.appendChild(catBadge);

        if (discussion.subject?.code) {
            const subBadge = document.createElement('span');
            subBadge.className = 'subject_badge';
            subBadge.textContent = discussion.subject.code;
            badgesGroup.appendChild(subBadge);
        }

        headerRow.append(authorInfo, badgesGroup);

        // Title
        const titleEl = document.createElement('h2');
        titleEl.className = 'card_title';
        titleEl.textContent = discussion.title;
        titleEl.addEventListener('click', () => openDetailModal(discussion._id));

        // Content Preview
        const contentPreview = document.createElement('p');
        contentPreview.className = 'card_content_preview';
        contentPreview.textContent = discussion.content;

        // Tags
        const tagsRow = document.createElement('div');
        tagsRow.className = 'card_tags_row';
        if (Array.isArray(discussion.tags) && discussion.tags.length > 0) {
            discussion.tags.forEach(tag => {
                const tagEl = document.createElement('span');
                tagEl.className = 'card_tag';
                tagEl.textContent = `#${tag}`;
                tagEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    currentTag = tag;
                    currentPage = 1;
                    loadDiscussions();
                });
                tagsRow.appendChild(tagEl);
            });
        }

        // Footer Bar: Actions & Stats
        const footerBar = document.createElement('div');
        footerBar.className = 'card_footer_bar';

        const footerLeft = document.createElement('div');
        footerLeft.className = 'footer_left_actions';

        // Upvote Pill
        const voteGroup = document.createElement('div');
        voteGroup.className = 'vote_pill_group';

        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'btn_vote upvote' + (isUpvoted ? ' active' : '');
        upBtn.innerHTML = '▲ <span class="vote_label">Upvote</span>';
        upBtn.title = 'Upvote discussion';

        const countDisplay = document.createElement('span');
        countDisplay.className = 'vote_count_display';
        countDisplay.textContent = voteCount;

        upBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!CampusAPI.getToken()) {
                CampusUI.toast('Please log in to vote on discussions.', 'error');
                return;
            }
            try {
                const res = await CampusAPI.voteDiscussion(discussion._id, 1);
                upBtn.classList.toggle('active', res.data.upvoted);
                countDisplay.textContent = res.data.voteCount;
            } catch (err) {
                CampusUI.toast(err.message, 'error');
            }
        });

        voteGroup.append(upBtn, countDisplay);

        // Reply Counter
        const replyBtn = document.createElement('button');
        replyBtn.type = 'button';
        replyBtn.className = 'btn_card_reply';
        replyBtn.innerHTML = `💬 <span>${discussion.replyCount || 0} Replies</span>`;
        replyBtn.addEventListener('click', () => openDetailModal(discussion._id));

        footerLeft.append(voteGroup, replyBtn);

        // Footer Right Actions: Bookmark, Share, More
        const footerRight = document.createElement('div');
        footerRight.className = 'footer_right_actions';

        // Bookmark
        const bmkBtn = document.createElement('button');
        bmkBtn.type = 'button';
        bmkBtn.className = 'btn_card_icon bookmark' + (isBookmarked ? ' active' : '');
        bmkBtn.innerHTML = '🔖';
        bmkBtn.title = isBookmarked ? 'Remove bookmark' : 'Bookmark discussion';
        bmkBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!CampusAPI.getToken()) {
                CampusUI.toast('Please log in to save discussions.', 'error');
                return;
            }
            try {
                const res = await CampusAPI.toggleDiscussionBookmark(discussion._id);
                bmkBtn.classList.toggle('active', res.bookmarked);
                CampusUI.toast(res.message, 'success');
            } catch (err) {
                CampusUI.toast(err.message, 'error');
            }
        });

        // Share
        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'btn_card_icon';
        shareBtn.innerHTML = '🔗';
        shareBtn.title = 'Copy discussion link';
        shareBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const shareUrl = `${window.location.origin}/discussions.html?id=${encodeURIComponent(discussion._id)}`;
            copyToClipboard(shareUrl, 'Discussion link copied to clipboard!');
        });

        // Dropdown Menu for More Options
        const dropdownWrap = document.createElement('div');
        dropdownWrap.className = 'dropdown_wrapper';

        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'btn_card_icon';
        moreBtn.innerHTML = '⋯';
        moreBtn.title = 'More options';

        const menu = document.createElement('div');
        menu.className = 'dropdown_menu';
        menu.hidden = true;

        if (isAuthor) {
            const editOpt = document.createElement('button');
            editOpt.type = 'button';
            editOpt.className = 'dropdown_item';
            editOpt.innerHTML = '✏️ Edit';
            editOpt.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.hidden = true;
                openEditModal(discussion);
            });

            const delOpt = document.createElement('button');
            delOpt.type = 'button';
            delOpt.className = 'dropdown_item danger';
            delOpt.innerHTML = '🗑️ Delete';
            delOpt.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.hidden = true;
                openDeleteModal({ type: 'discussion', id: discussion._id, title: discussion.title });
            });

            menu.append(editOpt, delOpt);
        } else {
            const reportOpt = document.createElement('button');
            reportOpt.type = 'button';
            reportOpt.className = 'dropdown_item danger';
            reportOpt.innerHTML = '🚩 Report';
            reportOpt.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.hidden = true;
                openReportModal(discussion._id);
            });
            menu.append(reportOpt);
        }

        moreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            // Close other open menus
            document.querySelectorAll('.dropdown_menu').forEach(m => {
                if (m !== menu) m.hidden = true;
            });
            menu.hidden = !menu.hidden;
        });

        dropdownWrap.append(moreBtn, menu);
        footerRight.append(bmkBtn, shareBtn, dropdownWrap);

        footerBar.append(footerLeft, footerRight);

        card.append(headerRow, titleEl, contentPreview, tagsRow, footerBar);
        return card;
    }

    // 5. Discussion Detail & Comment View Modal
    async function openDetailModal(discussionId) {
        try {
            const res = await CampusAPI.getDiscussion(discussionId);
            activeDetailDiscussion = res?.data?.discussion;
            const replies = res?.data?.replies || [];

            if (!activeDetailDiscussion) {
                CampusUI.toast('Discussion not found.', 'error');
                return;
            }

            const currentUserId = getCurrentUserId();
            const isAuthor = String(activeDetailDiscussion.author?._id || activeDetailDiscussion.author || '') === currentUserId;
            const isUpvoted = Array.isArray(activeDetailDiscussion.upvotes) && activeDetailDiscussion.upvotes.some(id => String(id) === currentUserId);
            const isDownvoted = Array.isArray(activeDetailDiscussion.downvotes) && activeDetailDiscussion.downvotes.some(id => String(id) === currentUserId);
            const isBookmarked = Array.isArray(activeDetailDiscussion.bookmarkedBy) && activeDetailDiscussion.bookmarkedBy.some(id => String(id) === currentUserId);
            const voteCount = (activeDetailDiscussion.upvotes?.length || 0) - (activeDetailDiscussion.downvotes?.length || 0);

            // Populate Main Details
            detailAuthorAvatar.textContent = activeDetailDiscussion.author?.name ? activeDetailDiscussion.author.name.charAt(0).toUpperCase() : 'U';
            detailAuthorName.textContent = activeDetailDiscussion.author?.name || 'Student';
            const dept = activeDetailDiscussion.author?.department || 'Student';
            const sem = activeDetailDiscussion.semester || activeDetailDiscussion.author?.semester;
            detailAuthorDept.textContent = `${dept}${sem ? ` · Semester ${sem}` : ''}`;

            detailCategoryBadge.textContent = activeDetailDiscussion.category;
            detailCategoryBadge.className = `category_badge ${getCategoryClass(activeDetailDiscussion.category)}`;

            if (activeDetailDiscussion.subject?.code) {
                detailSubjectBadge.textContent = activeDetailDiscussion.subject.code;
                detailSubjectBadge.hidden = false;
            } else {
                detailSubjectBadge.hidden = true;
            }

            detailTimestamp.textContent = timeAgo(activeDetailDiscussion.createdAt);
            detailTitle.textContent = activeDetailDiscussion.title;
            detailContentText.textContent = activeDetailDiscussion.content;

            // Tags
            detailTagsRow.replaceChildren();
            if (Array.isArray(activeDetailDiscussion.tags)) {
                activeDetailDiscussion.tags.forEach(t => {
                    const tagEl = document.createElement('span');
                    tagEl.className = 'card_tag';
                    tagEl.textContent = `#${t}`;
                    detailTagsRow.appendChild(tagEl);
                });
            }

            // Stats & Vote Controls
            detailVoteCount.textContent = voteCount;
            detailUpvoteBtn.classList.toggle('active', isUpvoted);
            detailDownvoteBtn.classList.toggle('active', isDownvoted);
            detailViewsCount.textContent = activeDetailDiscussion.views || 1;
            detailReplyCount.textContent = activeDetailDiscussion.replyCount || replies.length;
            repliesCountHeader.textContent = replies.length;

            // Bookmark Button
            detailBookmarkBtn.classList.toggle('active', isBookmarked);
            detailBookmarkText.textContent = isBookmarked ? 'Bookmarked' : 'Bookmark';

            // Author Controls
            detailAuthorControls.hidden = !isAuthor;

            // User avatar in reply box
            const currentUser = CampusAPI.getCurrentUser();
            replyCurrentUserAvatar.textContent = currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U';

            // Populate Replies
            renderRepliesList(replies, activeDetailDiscussion._id);

            // Open Modal
            detailModalOverlay.hidden = false;
            document.body.style.overflow = 'hidden';
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        }
    }

    function closeDetailModal() {
        detailModalOverlay.hidden = true;
        document.body.style.overflow = '';
        activeDetailDiscussion = null;
        replyContentInput.value = '';
    }

    function renderRepliesList(replies, discussionId) {
        repliesList.replaceChildren();

        if (replies.length === 0) {
            repliesList.innerHTML = '<p style="padding:20px;text-align:center;color:var(--secondary-text);font-size:13px;">No replies yet. Be the first to share your perspective or solution!</p>';
            return;
        }

        const currentUserId = getCurrentUserId();

        replies.forEach(reply => {
            const replyCard = document.createElement('div');
            replyCard.className = 'reply_card';
            replyCard.id = `reply-${reply._id}`;

            const isAuthor = String(reply.author?._id || reply.author || '') === currentUserId;
            const isUpvoted = Array.isArray(reply.upvotes) && reply.upvotes.some(id => String(id) === currentUserId);
            const upvotesCount = reply.upvotes?.length || 0;

            // Author Row
            const authorRow = document.createElement('div');
            authorRow.className = 'reply_author_row';

            const authorGroup = document.createElement('div');
            authorGroup.className = 'author_info_block';

            const rAvatar = document.createElement('div');
            rAvatar.className = 'author_avatar';
            rAvatar.style.width = '30px';
            rAvatar.style.height = '30px';
            rAvatar.style.fontSize = '12px';
            rAvatar.textContent = reply.author?.name ? reply.author.name.charAt(0).toUpperCase() : 'U';

            const rMeta = document.createElement('div');
            rMeta.className = 'author_meta_text';

            const rName = document.createElement('span');
            rName.className = 'author_meta_name';
            rName.textContent = reply.author?.name || 'Student';
            if (isAuthor) rName.textContent += ' (You)';

            const rSub = document.createElement('div');
            rSub.className = 'author_meta_sub';
            rSub.textContent = `${reply.author?.department || 'Student'} • ${timeAgo(reply.createdAt)}`;

            rMeta.append(rName, rSub);
            authorGroup.append(rAvatar, rMeta);
            authorRow.appendChild(authorGroup);

            // Content
            const contentEl = document.createElement('div');
            contentEl.className = 'reply_content_text';
            contentEl.textContent = reply.content;

            // Footer
            const footerRow = document.createElement('div');
            footerRow.className = 'reply_footer_row';

            const upvoteBtn = document.createElement('button');
            upvoteBtn.type = 'button';
            upvoteBtn.className = 'btn_reply_upvote' + (isUpvoted ? ' active' : '');
            upvoteBtn.innerHTML = `▲ <span>${upvotesCount}</span> Helpful`;
            upvoteBtn.addEventListener('click', async () => {
                if (!CampusAPI.getToken()) {
                    CampusUI.toast('Please log in to vote on replies.', 'error');
                    return;
                }
                try {
                    const res = await CampusAPI.voteReply(discussionId, reply._id);
                    upvoteBtn.classList.toggle('active', res.data.upvoted);
                    upvoteBtn.querySelector('span').textContent = res.data.upvoteCount;
                } catch (err) {
                    CampusUI.toast(err.message, 'error');
                }
            });

            footerRow.appendChild(upvoteBtn);

            if (isAuthor) {
                const actionsRow = document.createElement('div');
                actionsRow.style.display = 'flex';
                actionsRow.style.gap = '8px';

                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'btn_ctrl';
                editBtn.textContent = 'Edit';
                editBtn.addEventListener('click', () => {
                    const newContent = prompt('Edit your reply:', reply.content);
                    if (newContent !== null && newContent.trim().length >= 2) {
                        CampusAPI.updateReply(discussionId, reply._id, newContent.trim())
                            .then(() => openDetailModal(discussionId))
                            .catch(err => CampusUI.toast(err.message, 'error'));
                    }
                });

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn_ctrl delete';
                delBtn.textContent = 'Delete';
                delBtn.addEventListener('click', () => {
                    openDeleteModal({
                        type: 'reply',
                        id: discussionId,
                        replyId: reply._id
                    });
                });

                actionsRow.append(editBtn, delBtn);
                footerRow.appendChild(actionsRow);
            }

            replyCard.append(authorRow, contentEl, footerRow);
            repliesList.appendChild(replyCard);
        });
    }

    // Submit Reply
    replyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!activeDetailDiscussion) return;

        const content = replyContentInput.value.trim();
        if (content.length < 2) {
            CampusUI.toast('Reply must be at least 2 characters long.', 'error');
            return;
        }

        submitReplyBtn.disabled = true;
        submitReplyBtn.textContent = 'Posting...';

        try {
            await CampusAPI.createReply(activeDetailDiscussion._id, content);
            CampusUI.toast('Reply published successfully!', 'success');
            replyContentInput.value = '';
            // Refresh detail modal
            await openDetailModal(activeDetailDiscussion._id);
            // Also refresh background feed card reply counter
            loadDiscussions();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            submitReplyBtn.disabled = false;
            submitReplyBtn.textContent = 'Post Reply';
        }
    });

    // Detail Upvote & Downvote
    detailUpvoteBtn.addEventListener('click', async () => {
        if (!activeDetailDiscussion) return;
        if (!CampusAPI.getToken()) {
            CampusUI.toast('Please log in to vote.', 'error');
            return;
        }
        try {
            const res = await CampusAPI.voteDiscussion(activeDetailDiscussion._id, 1);
            detailUpvoteBtn.classList.toggle('active', res.data.upvoted);
            detailDownvoteBtn.classList.toggle('active', res.data.downvoted);
            detailVoteCount.textContent = res.data.voteCount;
            // Update feed card if present
            const card = document.getElementById(`discussion-card-${activeDetailDiscussion._id}`);
            if (card) {
                card.querySelector('.btn_vote.upvote').classList.toggle('active', res.data.upvoted);
                card.querySelector('.vote_count_display').textContent = res.data.voteCount;
            }
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        }
    });

    detailDownvoteBtn.addEventListener('click', async () => {
        if (!activeDetailDiscussion) return;
        if (!CampusAPI.getToken()) {
            CampusUI.toast('Please log in to vote.', 'error');
            return;
        }
        try {
            const res = await CampusAPI.voteDiscussion(activeDetailDiscussion._id, -1);
            detailUpvoteBtn.classList.toggle('active', res.data.upvoted);
            detailDownvoteBtn.classList.toggle('active', res.data.downvoted);
            detailVoteCount.textContent = res.data.voteCount;
            const card = document.getElementById(`discussion-card-${activeDetailDiscussion._id}`);
            if (card) {
                card.querySelector('.btn_vote.upvote').classList.toggle('active', res.data.upvoted);
                card.querySelector('.vote_count_display').textContent = res.data.voteCount;
            }
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        }
    });

    // Detail Bookmark
    detailBookmarkBtn.addEventListener('click', async () => {
        if (!activeDetailDiscussion) return;
        if (!CampusAPI.getToken()) {
            CampusUI.toast('Please log in to bookmark.', 'error');
            return;
        }
        try {
            const res = await CampusAPI.toggleDiscussionBookmark(activeDetailDiscussion._id);
            detailBookmarkBtn.classList.toggle('active', res.bookmarked);
            detailBookmarkText.textContent = res.bookmarked ? 'Bookmarked' : 'Bookmark';
            CampusUI.toast(res.message, 'success');
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        }
    });

    // Detail Share
    detailShareBtn.addEventListener('click', () => {
        if (!activeDetailDiscussion) return;
        const shareUrl = `${window.location.origin}/discussions.html?id=${encodeURIComponent(activeDetailDiscussion._id)}`;
        copyToClipboard(shareUrl, 'Discussion link copied to clipboard!');
    });

    // Detail Report
    detailReportBtn.addEventListener('click', () => {
        if (!activeDetailDiscussion) return;
        openReportModal(activeDetailDiscussion._id);
    });

    // Detail Edit & Delete Buttons
    detailEditBtn.addEventListener('click', () => {
        if (!activeDetailDiscussion) return;
        const d = activeDetailDiscussion;
        closeDetailModal();
        openEditModal(d);
    });

    detailDeleteBtn.addEventListener('click', () => {
        if (!activeDetailDiscussion) return;
        const d = activeDetailDiscussion;
        closeDetailModal();
        openDeleteModal({ type: 'discussion', id: d._id, title: d.title });
    });

    // 6. Create / Edit Discussion Modal
    function openCreateModal() {
        if (!CampusAPI.getToken()) {
            CampusUI.toast('Please log in to start a discussion.', 'error');
            return;
        }
        editDiscussionId.value = '';
        discussionModalTitle.textContent = 'Start a Discussion';
        submitDiscussionBtnText.textContent = 'Publish Discussion';
        discussionForm.reset();
        tagsPreviewRow.replaceChildren();
        titleCharCounter.textContent = '0/200';

        if (currentCategory !== 'All') {
            discussionCategorySelect.value = currentCategory;
        }
        if (currentSubject !== 'all') {
            discussionSubjectSelect.value = currentSubject;
        }

        discussionModalOverlay.hidden = false;
        discussionTitleInput.focus();
    }

    function openEditModal(discussion) {
        editDiscussionId.value = discussion._id;
        discussionModalTitle.textContent = 'Edit Discussion';
        submitDiscussionBtnText.textContent = 'Save Changes';

        discussionTitleInput.value = discussion.title || '';
        titleCharCounter.textContent = `${(discussion.title || '').length}/200`;
        discussionCategorySelect.value = discussion.category || 'General Discussion';
        discussionSubjectSelect.value = discussion.subject?._id || discussion.subject || 'none';
        discussionSemesterSelect.value = String(discussion.semester || '4');
        discussionContentInput.value = discussion.content || '';
        discussionTagsInput.value = Array.isArray(discussion.tags) ? discussion.tags.join(', ') : '';
        renderTagsPreview();

        discussionModalOverlay.hidden = false;
        discussionTitleInput.focus();
    }

    function closeDiscussionModal() {
        discussionModalOverlay.hidden = true;
        discussionForm.reset();
    }

    function renderTagsPreview() {
        tagsPreviewRow.replaceChildren();
        const raw = discussionTagsInput.value;
        const tags = raw.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
        tags.forEach(t => {
            const pill = document.createElement('span');
            pill.className = 'card_tag';
            pill.textContent = `#${t}`;
            tagsPreviewRow.appendChild(pill);
        });
    }

    discussionTagsInput.addEventListener('input', renderTagsPreview);
    discussionTitleInput.addEventListener('input', (e) => {
        titleCharCounter.textContent = `${e.target.value.length}/200`;
    });

    discussionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isEditing = Boolean(editDiscussionId.value);
        const titleVal = discussionTitleInput.value.trim();
        const contentVal = discussionContentInput.value.trim();
        const categoryVal = discussionCategorySelect.value;
        const subjectVal = discussionSubjectSelect.value;
        const semesterVal = Number(discussionSemesterSelect.value) || 4;
        const tagsVal = discussionTagsInput.value
            .split(',')
            .map(t => t.trim().replace(/^#/, ''))
            .filter(Boolean);

        submitDiscussionBtn.disabled = true;
        submitDiscussionBtnText.textContent = isEditing ? 'Saving...' : 'Publishing...';

        try {
            const payload = {
                title: titleVal,
                content: contentVal,
                category: categoryVal,
                subject: subjectVal === 'none' ? null : subjectVal,
                semester: semesterVal,
                tags: tagsVal
            };

            if (isEditing) {
                await CampusAPI.updateDiscussion(editDiscussionId.value, payload);
                CampusUI.toast('Discussion updated successfully!', 'success');
            } else {
                await CampusAPI.createDiscussion(payload);
                CampusUI.toast('Discussion published to community!', 'success');
            }

            closeDiscussionModal();
            currentPage = 1;
            await loadDiscussions();
            await loadCommunityInsights();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            submitDiscussionBtn.disabled = false;
            submitDiscussionBtnText.textContent = isEditing ? 'Save Changes' : 'Publish Discussion';
        }
    });

    // 7. Report Modal
    function openReportModal(discussionId) {
        if (!CampusAPI.getToken()) {
            CampusUI.toast('Please log in to report content.', 'error');
            return;
        }
        targetReportId = discussionId;
        reportForm.reset();
        reportModalOverlay.hidden = false;
    }

    function closeReportModal() {
        reportModalOverlay.hidden = true;
        targetReportId = null;
    }

    reportForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!targetReportId) return;

        const reasonRadio = document.querySelector('input[name="reportReason"]:checked');
        const reason = reasonRadio ? reasonRadio.value : 'Other';
        const details = document.getElementById('reportDetailsInput').value.trim();

        const submitBtn = document.getElementById('submitReportBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        try {
            const res = await CampusAPI.reportDiscussion(targetReportId, reason, details);
            CampusUI.toast(res.message || 'Report submitted.', 'success');
            closeReportModal();
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Report';
        }
    });

    // 8. Delete Confirmation Modal
    function openDeleteModal(data) {
        targetDelete = data;
        if (data.type === 'discussion') {
            deleteModalMessage.textContent = `Are you sure you want to permanently delete "${data.title || 'this discussion'}"? All answers and replies will also be deleted.`;
        } else {
            deleteModalMessage.textContent = 'Are you sure you want to delete this reply?';
        }
        deleteModalOverlay.hidden = false;
    }

    function closeDeleteModal() {
        deleteModalOverlay.hidden = true;
        targetDelete = null;
    }

    confirmDeleteBtn.addEventListener('click', async () => {
        if (!targetDelete) return;
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = 'Deleting...';

        try {
            if (targetDelete.type === 'discussion') {
                await CampusAPI.deleteDiscussion(targetDelete.id);
                CampusUI.toast('Discussion deleted.', 'success');
                closeDeleteModal();
                currentPage = 1;
                await loadDiscussions();
                await loadCommunityInsights();
            } else if (targetDelete.type === 'reply') {
                await CampusAPI.deleteReply(targetDelete.id, targetDelete.replyId);
                CampusUI.toast('Reply deleted.', 'success');
                closeDeleteModal();
                if (activeDetailDiscussion) {
                    await openDetailModal(activeDetailDiscussion._id);
                }
                loadDiscussions();
            }
        } catch (err) {
            CampusUI.toast(err.message, 'error');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Delete';
        }
    });

    // 9. Search & Filter Event Listeners
    let searchDebounceTimer;
    searchInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        clearSearchBtn.hidden = val.length === 0;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            currentSearch = val;
            currentPage = 1;
            loadDiscussions();
        }, 250);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.hidden = true;
        currentSearch = '';
        currentPage = 1;
        loadDiscussions();
    });

    // Feed Navigation Items (All, Trending, My, Saved, Unanswered)
    feedNavItems.forEach(item => {
        item.addEventListener('click', () => {
            feedNavItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            currentFeedFilter = item.dataset.filter;
            currentPage = 1;
            loadDiscussions();
        });
    });

    // Category Navigation Pills
    categoryPills.forEach(pill => {
        pill.addEventListener('click', () => {
            categoryPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentCategory = pill.dataset.category;
            currentPage = 1;
            loadDiscussions();
        });
    });

    // Sort buttons
    sortButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            sortButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSort = btn.dataset.sort;
            currentPage = 1;
            loadDiscussions();
        });
    });

    // Semester Filter
    semesterFilterSelect.addEventListener('change', (e) => {
        currentSemester = e.target.value;
        currentPage = 1;
        loadDiscussions();
    });

    // Reset Filters
    function resetAllFilters() {
        currentSearch = '';
        searchInput.value = '';
        clearSearchBtn.hidden = true;

        currentFeedFilter = 'all';
        feedNavItems.forEach(i => i.classList.toggle('active', i.dataset.filter === 'all'));

        currentCategory = 'All';
        categoryPills.forEach(p => p.classList.toggle('active', p.dataset.category === 'All'));

        currentSubject = 'all';
        document.querySelectorAll('.subject_chip').forEach(c => c.classList.toggle('active', c.dataset.subject === 'all'));

        currentSemester = 'all';
        semesterFilterSelect.value = 'all';

        currentTag = '';
        document.querySelectorAll('.tag_chip').forEach(c => c.classList.remove('active'));

        currentSort = 'newest';
        sortButtons.forEach(b => b.classList.toggle('active', b.dataset.sort === 'newest'));

        currentPage = 1;
        loadDiscussions();
    }

    resetFiltersBtn.addEventListener('click', resetAllFilters);

    // Load More
    loadMoreBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            loadDiscussions(true);
        }
    });

    // Modal Opening & Closing Buttons
    openCreateModalBtn.addEventListener('click', openCreateModal);
    emptyStartBtn.addEventListener('click', openCreateModal);
    closeDiscussionModalBtn.addEventListener('click', closeDiscussionModal);
    cancelDiscussionModalBtn.addEventListener('click', closeDiscussionModal);
    closeDetailModalBtn.addEventListener('click', closeDetailModal);
    closeReportModalBtn.addEventListener('click', closeReportModal);
    cancelReportBtn.addEventListener('click', closeReportModal);
    closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);

    // Close on Escape or click outside
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!detailModalOverlay.hidden) closeDetailModal();
            if (!discussionModalOverlay.hidden) closeDiscussionModal();
            if (!reportModalOverlay.hidden) closeReportModal();
            if (!deleteModalOverlay.hidden) closeDeleteModal();
            document.querySelectorAll('.dropdown_menu').forEach(m => m.hidden = true);
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.dropdown_wrapper')) {
            document.querySelectorAll('.dropdown_menu').forEach(m => m.hidden = true);
        }
    });

    // Helper: Copy to Clipboard
    async function copyToClipboard(text, successMsg) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const temp = document.createElement('textarea');
                temp.value = text;
                document.body.appendChild(temp);
                temp.select();
                document.execCommand('copy');
                temp.remove();
            }
            CampusUI.toast(successMsg, 'success');
        } catch {
            CampusUI.toast('Could not copy link.', 'error');
        }
    }

    // Helper: Safe Text Escaping
    function escapeText(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Initial Execution
    await loadSubjects();
    await loadCommunityInsights();
    await loadDiscussions();

    // If specific discussion ID in URL, auto open detail
    if (initialDiscussionId) {
        await openDetailModal(initialDiscussionId);
    }
});
