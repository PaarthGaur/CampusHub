/**
 * CampusHub Simple & Functional Leaderboard Script
 * Connects to /api/v1/leaderboard, /api/v1/leaderboard/me, /api/v1/leaderboard/stats, and /api/v1/users/:id/profile
 */
document.addEventListener('DOMContentLoaded', async () => {
  const state = {
    department: 'all',
    period: 'all',
    search: '',
    page: 1,
    limit: 10,
    totalPages: 1
  };

  // DOM Elements
  const appSidebar = document.getElementById('appSidebar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const topbarSearchInput = document.getElementById('topbarSearchInput');
  const topbarClearSearchBtn = document.getElementById('topbarClearSearchBtn');

  const summaryTotalStudents = document.getElementById('summaryTotalStudents');
  const summaryMyRank = document.getElementById('summaryMyRank');
  const summaryMyXP = document.getElementById('summaryMyXP');

  const podiumLoading = document.getElementById('podiumLoading');
  const podiumGrid = document.getElementById('podiumGrid');
  const podiumEmpty = document.getElementById('podiumEmpty');

  const departmentFilter = document.getElementById('departmentFilter');
  const periodFilter = document.getElementById('periodFilter');
  const studentSearchInput = document.getElementById('studentSearchInput');
  const clearStudentSearchBtn = document.getElementById('clearStudentSearchBtn');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const emptyResetBtn = document.getElementById('emptyResetBtn');

  const tableLoading = document.getElementById('tableLoading');
  const tableError = document.getElementById('tableError');
  const tableErrorMsg = document.getElementById('tableErrorMsg');
  const tableRetryBtn = document.getElementById('tableRetryBtn');
  const tableEmpty = document.getElementById('tableEmpty');
  const tableWrap = document.getElementById('tableWrap');
  const leaderboardTableBody = document.getElementById('leaderboardTableBody');
  const mobileCardsList = document.getElementById('mobileCardsList');

  const paginationBar = document.getElementById('paginationBar');
  const paginationInfo = document.getElementById('paginationInfo');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const pageIndicator = document.getElementById('pageIndicator');
  const nextPageBtn = document.getElementById('nextPageBtn');

  const myCardRank = document.getElementById('myCardRank');
  const myCardXP = document.getElementById('myCardXP');
  const myCardContributions = document.getElementById('myCardContributions');
  const myProgressPct = document.getElementById('myProgressPct');
  const myProgressBar = document.getElementById('myProgressBar');
  const myProgressFill = document.getElementById('myProgressFill');
  const myProgressNote = document.getElementById('myProgressNote');

  // Profile Modal
  const profileModalOverlay = document.getElementById('profileModalOverlay');
  const closeProfileModalBtn = document.getElementById('closeProfileModalBtn');
  const profileModalLoading = document.getElementById('profileModalLoading');
  const profileModalError = document.getElementById('profileModalError');
  const profileModalBody = document.getElementById('profileModalBody');
  const modalAvatarWrap = document.getElementById('modalAvatarWrap');
  const modalStudentName = document.getElementById('modalStudentName');
  const modalStudentRank = document.getElementById('modalStudentRank');
  const modalStudentMeta = document.getElementById('modalStudentMeta');
  const modalStudentXP = document.getElementById('modalStudentXP');
  const modalStudentContribs = document.getElementById('modalStudentContribs');

  let currentUser = CampusAPI.getCurrentUser();
  if (CampusAPI.sessionReady) {
    try {
      const verified = await CampusAPI.sessionReady;
      if (verified) currentUser = verified;
    } catch {
      // session.js handles redirect on invalid token
    }
  }
  const currentUserId = String(currentUser?.id || currentUser?._id || '');

  function getInitials(name) {
    if (!name) return 'S';
    const parts = String(name).trim().split(/\s+/);
    return parts.length === 1
      ? parts[0].charAt(0).toUpperCase()
      : (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function createAvatarEl(avatarUrl, name, className) {
    const el = document.createElement('div');
    el.className = className;
    const initials = getInitials(name);

    if (avatarUrl && /^https?:\/\//i.test(avatarUrl)) {
      const img = document.createElement('img');
      img.src = avatarUrl;
      img.alt = `${name || 'Student'} avatar`;
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        el.replaceChildren(document.createTextNode(initials));
      });
      el.appendChild(img);
    } else {
      el.textContent = initials;
    }
    return el;
  }

  function populateDepartments(departments = []) {
    const prev = state.department;
    const list = new Set(['Computer Science', 'Information Technology', 'AI & ML']);
    departments.forEach((d) => {
      if (d) list.add(d);
    });

    departmentFilter.innerHTML = '<option value="all">All Departments</option>';
    Array.from(list)
      .sort((a, b) => a.localeCompare(b))
      .forEach((dept) => {
        const opt = document.createElement('option');
        opt.value = dept;
        opt.textContent = dept;
        departmentFilter.appendChild(opt);
      });

    departmentFilter.value = [...departmentFilter.options].some((o) => o.value === prev) ? prev : 'all';
    state.department = departmentFilter.value;
  }

  function renderPodium(topThree = []) {
    podiumLoading.hidden = true;
    podiumGrid.replaceChildren();

    if (!topThree.length) {
      podiumGrid.hidden = true;
      podiumEmpty.hidden = false;
      return;
    }

    podiumGrid.hidden = false;
    podiumEmpty.hidden = true;

    const medals = { 1: '🥇 #1', 2: '🥈 #2', 3: '🥉 #3' };

    topThree.forEach((student, index) => {
      const pos = index + 1;
      const card = document.createElement('article');
      card.className = `podium_card pos_${pos}`;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `View profile of ${student.name}, Rank ${student.rank}`);

      const badge = document.createElement('span');
      badge.className = 'podium_rank_badge';
      badge.textContent = medals[pos] || `#${student.rank}`;

      const ring = document.createElement('div');
      ring.className = 'podium_avatar_ring';
      ring.appendChild(createAvatarEl(student.avatar, student.name, 'podium_avatar'));

      const name = document.createElement('h3');
      name.className = 'podium_name';
      name.textContent = student.name;

      const dept = document.createElement('p');
      dept.className = 'podium_dept';
      dept.textContent = student.department || 'Computer Science';

      const xp = document.createElement('span');
      xp.className = 'podium_xp';
      xp.textContent = `${formatNumber(student.xp)} XP`;

      card.append(badge, ring, name, dept, xp);
      card.addEventListener('click', () => openProfileModal(student.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProfileModal(student.id);
        }
      });
      podiumGrid.appendChild(card);
    });
  }

  function renderTable(rows = [], pagination = {}) {
    tableLoading.hidden = true;
    tableError.hidden = true;

    if (!rows.length) {
      tableWrap.hidden = true;
      mobileCardsList.hidden = true;
      paginationBar.hidden = true;
      tableEmpty.hidden = false;
      return;
    }

    tableEmpty.hidden = true;
    tableWrap.hidden = false;
    mobileCardsList.hidden = false;

    leaderboardTableBody.replaceChildren();
    mobileCardsList.replaceChildren();

    rows.forEach((student) => {
      const isMe = Boolean(currentUserId && String(student.id) === currentUserId);

      // Desktop Row
      const tr = document.createElement('tr');
      tr.className = `ranking_row${isMe ? ' is_me' : ''}`;

      const tdRank = document.createElement('td');
      const rankPill = document.createElement('span');
      rankPill.className = `rank_pill${student.rank <= 3 ? ` top_${student.rank}` : ''}`;
      rankPill.textContent = `#${student.rank}`;
      tdRank.appendChild(rankPill);

      const tdStudent = document.createElement('td');
      const studentBtn = document.createElement('button');
      studentBtn.type = 'button';
      studentBtn.className = 'student_link';
      studentBtn.appendChild(createAvatarEl(student.avatar, student.name, 'row_avatar'));

      const nameWrap = document.createElement('span');
      const nameEl = document.createElement('span');
      nameEl.className = 'student_name';
      nameEl.textContent = student.name;
      nameWrap.appendChild(nameEl);
      if (isMe) {
        const you = document.createElement('span');
        you.className = 'you_badge';
        you.textContent = 'YOU';
        nameWrap.appendChild(you);
      }
      studentBtn.appendChild(nameWrap);
      studentBtn.addEventListener('click', () => openProfileModal(student.id));
      tdStudent.appendChild(studentBtn);

      const tdDept = document.createElement('td');
      const deptTag = document.createElement('span');
      deptTag.className = 'dept_tag';
      deptTag.textContent = student.department || 'Computer Science';
      tdDept.appendChild(deptTag);

      const tdSem = document.createElement('td');
      tdSem.textContent = `Semester ${student.semester || 4}`;

      const tdXP = document.createElement('td');
      tdXP.className = 'num_col';
      const xpSpan = document.createElement('span');
      xpSpan.className = 'xp_text';
      xpSpan.textContent = `${formatNumber(student.xp)} XP`;
      tdXP.appendChild(xpSpan);

      tr.append(tdRank, tdStudent, tdDept, tdSem, tdXP);
      leaderboardTableBody.appendChild(tr);

      // Mobile Card
      const card = document.createElement('article');
      card.className = `mobile_card${isMe ? ' is_me' : ''}`;
      card.addEventListener('click', () => openProfileModal(student.id));

      const left = document.createElement('div');
      left.className = 'mobile_card_left';
      const mRank = document.createElement('span');
      mRank.className = `rank_pill${student.rank <= 3 ? ` top_${student.rank}` : ''}`;
      mRank.textContent = `#${student.rank}`;
      left.appendChild(mRank);
      left.appendChild(createAvatarEl(student.avatar, student.name, 'row_avatar'));

      const mInfo = document.createElement('div');
      const mNameRow = document.createElement('div');
      const mName = document.createElement('strong');
      mName.textContent = student.name;
      mNameRow.appendChild(mName);
      if (isMe) {
        const y = document.createElement('span');
        y.className = 'you_badge';
        y.textContent = 'YOU';
        mNameRow.appendChild(y);
      }
      const mSub = document.createElement('div');
      mSub.className = 'mobile_card_sub';
      mSub.textContent = `${student.department || 'CS'} • Sem ${student.semester || 4}`;
      mInfo.append(mNameRow, mSub);
      left.appendChild(mInfo);

      const right = document.createElement('span');
      right.className = 'xp_text';
      right.textContent = `${formatNumber(student.xp)} XP`;

      card.append(left, right);
      mobileCardsList.appendChild(card);
    });

    // Pagination
    const { page = 1, limit = 10, total = rows.length, totalPages = 1 } = pagination;
    state.page = page;
    state.totalPages = totalPages;

    if (totalPages > 1 || total > limit) {
      paginationBar.hidden = false;
      const start = (page - 1) * limit + 1;
      const end = Math.min(page * limit, total);
      paginationInfo.textContent = `Showing ${start}–${end} of ${total} students`;
      pageIndicator.textContent = `Page ${page} of ${totalPages}`;
      prevPageBtn.disabled = page <= 1;
      nextPageBtn.disabled = page >= totalPages;
    } else {
      paginationBar.hidden = true;
    }
  }

  function renderMyRanking(data) {
    const rankStr = data.rank ? `#${data.rank}` : '#—';
    const xpStr = `${formatNumber(data.totalXP || 0)} XP`;

    summaryMyRank.textContent = rankStr;
    summaryMyXP.textContent = xpStr;

    myCardRank.textContent = rankStr;
    myCardXP.textContent = formatNumber(data.totalXP || 0);
    const contribs = data.totalContributions || 0;
    myCardContributions.textContent = `${contribs} approved ${contribs === 1 ? 'upload' : 'uploads'}`;

    const next = data.nextRank || {};
    const pct = Math.max(0, Math.min(100, Number(next.progressPercent || 0)));
    myProgressPct.textContent = `${pct}%`;
    myProgressBar.setAttribute('aria-valuenow', String(pct));
    myProgressFill.style.width = `${pct}%`;
    myProgressNote.textContent = next.message || 'Earn XP to climb to the next rank.';
  }

  async function loadLeaderboard() {
    podiumGrid.hidden = true;
    podiumEmpty.hidden = true;
    podiumLoading.hidden = false;

    tableError.hidden = true;
    tableEmpty.hidden = true;
    tableWrap.hidden = true;
    mobileCardsList.hidden = true;
    paginationBar.hidden = true;
    tableLoading.hidden = false;

    try {
      const res = await CampusAPI.getLeaderboard({
        department: state.department,
        period: state.period,
        category: 'overall',
        search: state.search,
        page: state.page,
        limit: state.limit
      });

      const data = res.data || {};
      if (Array.isArray(data.availableDepartments)) {
        populateDepartments(data.availableDepartments);
      }
      renderPodium(data.topThree || []);
      renderTable(data.leaderboard || [], data.pagination || {});
    } catch (err) {
      const msg = err.message || 'Unable to load leaderboard from backend.';
      podiumLoading.hidden = true;
      podiumGrid.hidden = true;
      tableLoading.hidden = true;
      tableError.hidden = false;
      tableErrorMsg.textContent = msg;
      CampusUI.toast(msg, 'error');
    }
  }

  async function loadSummaryAndMyRanking() {
    try {
      const [meRes, statsRes] = await Promise.all([
        CampusAPI.getMyLeaderboardStats({ category: 'overall', period: state.period }),
        CampusAPI.getLeaderboardOverviewStats()
      ]);

      if (statsRes?.data) {
        summaryTotalStudents.textContent = formatNumber(statsRes.data.totalStudents || 0);
      }
      if (meRes?.data) {
        renderMyRanking(meRes.data);
      }
    } catch (err) {
      myProgressNote.textContent = err.message || 'Sign in to view your personal ranking.';
    }
  }

  async function openProfileModal(studentId) {
    profileModalOverlay.hidden = false;
    profileModalLoading.hidden = false;
    profileModalError.hidden = true;
    profileModalBody.hidden = true;

    try {
      const res = await CampusAPI.getStudentProfile(studentId);
      const profile = res?.data?.profile;
      if (!profile) throw new Error('Profile unavailable');

      modalStudentName.textContent = profile.name || 'Student';
      modalStudentRank.textContent = profile.overallRank ? `Rank #${profile.overallRank}` : 'Ranked Student';
      modalStudentMeta.textContent = `${profile.department || 'Computer Science'} • Semester ${profile.semester || 4}`;
      modalStudentXP.textContent = formatNumber(profile.totalXP || 0);
      modalStudentContribs.textContent = formatNumber(profile.totalContributions || 0);

      modalAvatarWrap.replaceChildren();
      const initials = getInitials(profile.name);
      if (profile.avatar && /^https?:\/\//i.test(profile.avatar)) {
        const img = document.createElement('img');
        img.src = profile.avatar;
        img.alt = `${profile.name || 'Student'} avatar`;
        img.addEventListener('error', () => {
          modalAvatarWrap.replaceChildren(document.createTextNode(initials));
        });
        modalAvatarWrap.appendChild(img);
      } else {
        modalAvatarWrap.textContent = initials;
      }

      profileModalLoading.hidden = true;
      profileModalBody.hidden = false;
    } catch {
      profileModalLoading.hidden = true;
      profileModalError.hidden = false;
    }
  }

  function closeProfileModal() {
    profileModalOverlay.hidden = true;
  }

  function syncSearchInputs(val) {
    if (topbarSearchInput.value !== val) topbarSearchInput.value = val;
    if (studentSearchInput.value !== val) studentSearchInput.value = val;
    topbarClearSearchBtn.hidden = val.length === 0;
    clearStudentSearchBtn.hidden = val.length === 0;
  }

  let searchTimer;
  function onSearchInput(raw) {
    syncSearchInputs(raw);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = raw.trim();
      state.page = 1;
      loadLeaderboard();
    }, 250);
  }

  function resetAllFilters() {
    state.department = 'all';
    state.period = 'all';
    state.search = '';
    state.page = 1;
    departmentFilter.value = 'all';
    periodFilter.value = 'all';
    syncSearchInputs('');
    CampusUI.toast('Filters reset.', 'info');
    Promise.all([loadLeaderboard(), loadSummaryAndMyRanking()]);
  }

  // Event Listeners
  departmentFilter.addEventListener('change', (e) => {
    state.department = e.target.value;
    state.page = 1;
    loadLeaderboard();
  });

  periodFilter.addEventListener('change', (e) => {
    state.period = e.target.value;
    state.page = 1;
    Promise.all([loadLeaderboard(), loadSummaryAndMyRanking()]);
  });

  topbarSearchInput.addEventListener('input', (e) => onSearchInput(e.target.value));
  studentSearchInput.addEventListener('input', (e) => onSearchInput(e.target.value));

  topbarClearSearchBtn.addEventListener('click', () => {
    syncSearchInputs('');
    state.search = '';
    state.page = 1;
    loadLeaderboard();
  });

  clearStudentSearchBtn.addEventListener('click', () => {
    syncSearchInputs('');
    state.search = '';
    state.page = 1;
    loadLeaderboard();
  });

  resetFiltersBtn.addEventListener('click', resetAllFilters);
  emptyResetBtn.addEventListener('click', resetAllFilters);
  tableRetryBtn.addEventListener('click', () => Promise.all([loadLeaderboard(), loadSummaryAndMyRanking()]));

  prevPageBtn.addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      loadLeaderboard();
    }
  });

  nextPageBtn.addEventListener('click', () => {
    if (state.page < state.totalPages) {
      state.page += 1;
      loadLeaderboard();
    }
  });

  closeProfileModalBtn.addEventListener('click', closeProfileModal);
  profileModalOverlay.addEventListener('click', (e) => {
    if (e.target === profileModalOverlay) closeProfileModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !profileModalOverlay.hidden) closeProfileModal();
  });

  mobileMenuBtn.addEventListener('click', () => {
    const open = appSidebar.classList.toggle('mobile_open');
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', (e) => {
    if (
      appSidebar.classList.contains('mobile_open') &&
      !e.target.closest('#appSidebar') &&
      !e.target.closest('#mobileMenuBtn')
    ) {
      appSidebar.classList.remove('mobile_open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  await Promise.all([loadLeaderboard(), loadSummaryAndMyRanking()]);
});
