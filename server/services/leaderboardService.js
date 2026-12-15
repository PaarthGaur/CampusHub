/**
 * Leaderboard Ranking & Aggregation Service
 * Handles deterministic ranking, tie-breaking, equal-rank assignment,
 * time-period XPTransaction aggregations, and rank movement calculation.
 */
import { User } from '../models/User.js';
import { XPTransaction } from '../models/XPTransaction.js';
import { Achievement } from '../models/Achievement.js';
import { ACHIEVEMENTS, CONTRIBUTION_ACTION_TYPES, STANDARD_DEPARTMENTS, XP_ACTIONS } from '../config/xpConfig.js';

export const VALID_PERIODS = ['all', 'month', 'week', 'today'];
export const VALID_CATEGORIES = ['overall', 'top_contributors', 'most_active', 'most_consistent'];

const ACHIEVEMENT_META_MAP = new Map(ACHIEVEMENTS.map((a) => [a.type, a]));

/**
 * Compute UTC date boundaries for the requested period and its preceding comparison period.
 */
export function getPeriodBounds(period = 'all', now = new Date()) {
  const ref = new Date(now);
  const utcYear = ref.getUTCFullYear();
  const utcMonth = ref.getUTCMonth();
  const utcDate = ref.getUTCDate();

  if (period === 'today') {
    const start = new Date(Date.UTC(utcYear, utcMonth, utcDate, 0, 0, 0, 0));
    const prevStart = new Date(start.getTime() - 24 * 60 * 60 * 1000);
    const prevEnd = new Date(start.getTime() - 1);
    return { start, end: ref, prevStart, prevEnd };
  }

  if (period === 'week') {
    // Rolling 7-day window (or start of week - rolling 7 days ensures Monday morning never looks empty)
    const endMs = ref.getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const start = new Date(endMs - sevenDaysMs);
    const prevStart = new Date(endMs - 2 * sevenDaysMs);
    const prevEnd = new Date(start.getTime() - 1);
    return { start, end: ref, prevStart, prevEnd };
  }

  if (period === 'month') {
    const start = new Date(Date.UTC(utcYear, utcMonth, 1, 0, 0, 0, 0));
    const prevStart = new Date(Date.UTC(utcYear, utcMonth - 1, 1, 0, 0, 0, 0));
    const prevEnd = new Date(start.getTime() - 1);
    return { start, end: ref, prevStart, prevEnd };
  }

  // 'all' time compares against snapshot from 7 days ago for rank change delta
  const sevenDaysAgo = new Date(ref.getTime() - 7 * 24 * 60 * 60 * 1000);
  return { start: null, end: ref, prevStart: null, prevEnd: sevenDaysAgo };
}

/**
 * Extract the primary score and tie-breaker tuple for a given category.
 */
export function getCategorySortTuple(entry, category = 'overall') {
  const xp = entry.xp || 0;
  const contributions = entry.contributions || 0;
  const activity = entry.activityScore || 0;
  const quizzes = entry.quizzesCompleted || 0;
  const streak = entry.streak || 0;
  const longest = entry.longestStreak || 0;
  const upvotes = entry.helpfulUpvotes || 0;

  switch (category) {
    case 'top_contributors':
      return [contributions, xp, upvotes, streak];
    case 'most_active':
      return [activity, quizzes, xp, contributions];
    case 'most_consistent':
      return [streak, longest, xp, activity];
    case 'overall':
    default:
      return [xp, contributions, streak, quizzes];
  }
}

/**
 * Deterministically sort and rank leaderboard entries with equal-rank support.
 */
export function rankEntries(entries, category = 'overall') {
  const sorted = [...entries].sort((a, b) => {
    const tupleA = getCategorySortTuple(a, category);
    const tupleB = getCategorySortTuple(b, category);

    for (let i = 0; i < tupleA.length; i++) {
      if (tupleB[i] !== tupleA[i]) {
        return tupleB[i] - tupleA[i];
      }
    }

    const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (createdA !== createdB) return createdA - createdB;

    return String(a.id).localeCompare(String(b.id));
  });

  let currentRank = 0;
  let lastPrimary = null;

  return sorted.map((entry, idx) => {
    const primaryScore = getCategorySortTuple(entry, category)[0];
    if (idx === 0 || primaryScore !== lastPrimary) {
      currentRank = idx + 1;
      lastPrimary = primaryScore;
    }

    return {
      ...entry,
      primaryScore,
      rank: currentRank
    };
  });
}

/**
 * Pick the highest-prestige unlocked achievement badge to highlight on podium/rows.
 */
function resolveTopBadge(unlockedTypes = []) {
  const priority = [
    'TOP_SCHOLAR',
    'QUIZ_MASTER',
    'KNOWLEDGE_SHARER',
    'COMMUNITY_HELPER',
    'CONSISTENCY_KING',
    'RISING_STAR',
    'FIRST_CONTRIBUTION'
  ];

  for (const type of priority) {
    if (unlockedTypes.includes(type)) {
      const meta = ACHIEVEMENT_META_MAP.get(type);
      if (meta) {
        return { type: meta.type, title: meta.title, icon: meta.icon };
      }
    }
  }
  return null;
}

/**
 * Aggregate XPTransaction metrics per userId inside an optional [start, end] date range.
 */
async function aggregateTransactionsForWindow(userIds, start, end) {
  if (!userIds.length) return new Map();

  const match = {
    userId: { $in: userIds }
  };
  if (start || end) {
    match.createdAt = {};
    if (start) match.createdAt.$gte = start;
    if (end) match.createdAt.$lte = end;
  }

  const rows = await XPTransaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$userId',
        xp: { $sum: '$points' },
        txCount: { $sum: 1 },
        contributions: {
          $sum: {
            $cond: [{ $in: ['$actionType', CONTRIBUTION_ACTION_TYPES] }, 1, 0]
          }
        },
        quizzes: {
          $sum: {
            $cond: [{ $eq: ['$actionType', 'QUIZ_COMPLETE'] }, 1, 0]
          }
        },
        upvotes: {
          $sum: {
            $cond: [{ $eq: ['$actionType', 'RESOURCE_UPVOTE'] }, 1, 0]
          }
        },
        activeDays: {
          $addToSet: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          }
        }
      }
    }
  ]);

  const map = new Map();
  for (const r of rows) {
    map.set(String(r._id), {
      xp: r.xp || 0,
      txCount: r.txCount || 0,
      contributions: r.contributions || 0,
      quizzes: r.quizzes || 0,
      upvotes: r.upvotes || 0,
      activeDays: Array.isArray(r.activeDays) ? r.activeDays.length : 0
    });
  }
  return map;
}

/**
 * Build Mongo user query from department and semester filters.
 */
export function buildStudentQuery({ department = 'all', semester = 'all' }) {
  const query = { isActive: true };

  if (department && department !== 'all') {
    const cleanDept = String(department).trim();
    const escaped = cleanDept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.department = new RegExp(`^${escaped}$`, 'i');
  }

  if (semester && semester !== 'all') {
    const semNum = Number(semester);
    if (Number.isInteger(semNum) && semNum >= 1 && semNum <= 8) {
      query.semester = semNum;
    }
  }

  return query;
}

/**
 * Compute ranked student cohort for given filters, including rank movement deltas.
 */
export async function getRankedCohort({
  period = 'all',
  department = 'all',
  semester = 'all',
  category = 'overall',
  now = new Date()
} = {}) {
  const userQuery = buildStudentQuery({ department, semester });

  // Only select safe public leaderboard fields (never email, password, etc.)
  const users = await User.find(userQuery)
    .select(
      '_id name username avatar department semester totalXP currentStreak longestStreak totalContributions quizzesCompleted helpfulUpvotes activityScore createdAt'
    )
    .lean();

  if (!users.length) {
    return [];
  }

  const userIds = users.map((u) => u._id);
  const bounds = getPeriodBounds(period, now);

  // Fetch unlocked achievements for badge display
  const achievementDocs = await Achievement.find({ userId: { $in: userIds } })
    .select('userId achievementType')
    .lean();
  const badgesByUser = new Map();
  for (const doc of achievementDocs) {
    const key = String(doc.userId);
    if (!badgesByUser.has(key)) badgesByUser.set(key, []);
    badgesByUser.get(key).push(doc.achievementType);
  }

  let currentMetricsMap;
  let previousMetricsMap;

  if (period === 'all') {
    // Compare current all-time standings against standings 7 days ago
    const recent7DaysMap = await aggregateTransactionsForWindow(userIds, bounds.prevEnd, now);

    const currentEntries = users.map((u) => ({
      id: String(u._id),
      name: u.name,
      username: u.username || '',
      avatar: u.avatar,
      department: u.department || 'Computer Science & AI',
      semester: u.semester || 4,
      xp: u.totalXP || 0,
      contributions: u.totalContributions || 0,
      quizzesCompleted: u.quizzesCompleted || 0,
      helpfulUpvotes: u.helpfulUpvotes || 0,
      activityScore: u.activityScore || 0,
      streak: u.currentStreak || 0,
      longestStreak: u.longestStreak || 0,
      createdAt: u.createdAt,
      topBadge: resolveTopBadge(badgesByUser.get(String(u._id)))
    }));

    const prevEntries = users.map((u) => {
      const delta = recent7DaysMap.get(String(u._id)) || {
        xp: 0,
        contributions: 0,
        quizzes: 0,
        upvotes: 0,
        txCount: 0
      };
      return {
        id: String(u._id),
        xp: Math.max(0, (u.totalXP || 0) - delta.xp),
        contributions: Math.max(0, (u.totalContributions || 0) - delta.contributions),
        quizzesCompleted: Math.max(0, (u.quizzesCompleted || 0) - delta.quizzes),
        helpfulUpvotes: Math.max(0, (u.helpfulUpvotes || 0) - delta.upvotes),
        activityScore: Math.max(0, (u.activityScore || 0) - delta.txCount),
        streak: Math.max(0, u.currentStreak || 0),
        longestStreak: u.longestStreak || 0,
        createdAt: u.createdAt
      };
    });

    const rankedCurrent = rankEntries(currentEntries, category);
    const rankedPrev = rankEntries(prevEntries, category);
    const prevMap = new Map(rankedPrev.map((e) => [e.id, e]));

    return rankedCurrent.map((entry) => {
      const prev = prevMap.get(entry.id);
      const isNew =
        entry.xp > 0 &&
        ((prev && prev.primaryScore === 0) ||
          (entry.createdAt && new Date(entry.createdAt) >= bounds.prevEnd));
      const rankChange = isNew ? 0 : prev ? prev.rank - entry.rank : 0;

      return {
        ...entry,
        previousRank: isNew ? null : prev ? prev.rank : null,
        rankChange,
        isNew
      };
    });
  }

  // Time-windowed period ('today' | 'week' | 'month') calculated strictly from XPTransaction
  [currentMetricsMap, previousMetricsMap] = await Promise.all([
    aggregateTransactionsForWindow(userIds, bounds.start, bounds.end),
    aggregateTransactionsForWindow(userIds, bounds.prevStart, bounds.prevEnd)
  ]);

  const currentEntries = users.map((u) => {
    const m = currentMetricsMap.get(String(u._id)) || {
      xp: 0,
      txCount: 0,
      contributions: 0,
      quizzes: 0,
      upvotes: 0,
      activeDays: 0
    };
    return {
      id: String(u._id),
      name: u.name,
      username: u.username || '',
      avatar: u.avatar,
      department: u.department || 'Computer Science & AI',
      semester: u.semester || 4,
      xp: m.xp,
      contributions: m.contributions,
      quizzesCompleted: m.quizzes,
      helpfulUpvotes: m.upvotes,
      activityScore: m.txCount,
      streak: period === 'today' ? (m.txCount > 0 ? Math.max(1, u.currentStreak || 1) : 0) : m.activeDays,
      longestStreak: u.longestStreak || 0,
      allTimeXP: u.totalXP || 0,
      createdAt: u.createdAt,
      topBadge: resolveTopBadge(badgesByUser.get(String(u._id)))
    };
  });

  const prevEntries = users.map((u) => {
    const m = previousMetricsMap.get(String(u._id)) || {
      xp: 0,
      txCount: 0,
      contributions: 0,
      quizzes: 0,
      upvotes: 0,
      activeDays: 0
    };
    return {
      id: String(u._id),
      xp: m.xp,
      contributions: m.contributions,
      quizzesCompleted: m.quizzes,
      helpfulUpvotes: m.upvotes,
      activityScore: m.txCount,
      streak: m.activeDays,
      longestStreak: u.longestStreak || 0,
      createdAt: u.createdAt
    };
  });

  // For time-filtered views, only include students with activity/XP in that period
  // (or if none exist at all, return empty so UI shows clean empty state)
  const activeInPeriod = currentEntries.filter((e) => {
    if (category === 'top_contributors') return e.contributions > 0 || e.xp > 0;
    if (category === 'most_consistent') return e.streak > 0 || e.xp > 0;
    return e.xp > 0 || e.activityScore > 0;
  });

  const rankedCurrent = rankEntries(activeInPeriod, category);
  const activePrev = prevEntries.filter((e) => e.xp > 0 || e.activityScore > 0);
  const rankedPrev = rankEntries(activePrev, category);
  const prevMap = new Map(rankedPrev.map((e) => [e.id, e]));

  return rankedCurrent.map((entry) => {
    const prev = prevMap.get(entry.id);
    const isNew = !prev && entry.primaryScore > 0;
    const rankChange = isNew ? 0 : prev ? prev.rank - entry.rank : 0;

    return {
      ...entry,
      previousRank: isNew ? null : prev ? prev.rank : null,
      rankChange,
      isNew
    };
  });
}

/**
 * Retrieve distinct departments present in active student accounts merged with standard list.
 */
export async function getAvailableDepartments() {
  const dbDepts = await User.distinct('department', { isActive: true });
  const merged = new Set(STANDARD_DEPARTMENTS);
  for (const d of dbDepts) {
    if (d && String(d).trim()) {
      merged.add(String(d).trim());
    }
  }
  return Array.from(merged).sort((a, b) => a.localeCompare(b));
}

/**
 * Return platform-wide leaderboard statistics and configurable XP rules.
 */
export async function getLeaderboardStats() {
  const [userAgg, totalTxCount, departments] = await Promise.all([
    User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          totalXPAwarded: { $sum: '$totalXP' },
          totalContributions: { $sum: '$totalContributions' },
          totalQuizzesCompleted: { $sum: '$quizzesCompleted' },
          highestStreak: { $max: '$currentStreak' }
        }
      }
    ]),
    XPTransaction.countDocuments(),
    getAvailableDepartments()
  ]);

  const summary = userAgg[0] || {
    totalStudents: 0,
    totalXPAwarded: 0,
    totalContributions: 0,
    totalQuizzesCompleted: 0,
    highestStreak: 0
  };

  return {
    totalStudents: summary.totalStudents || 0,
    totalXPAwarded: summary.totalXPAwarded || 0,
    totalContributions: summary.totalContributions || 0,
    totalQuizzesCompleted: summary.totalQuizzesCompleted || 0,
    highestStreak: summary.highestStreak || 0,
    totalTransactions: totalTxCount,
    availableDepartments: departments,
    xpRules: Object.values(XP_ACTIONS)
  };
}
