/**
 * Leaderboard, Student Public Profile & Server-Validated XP Controller
 */
import mongoose from 'mongoose';
import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/appError.js';
import { User } from '../models/User.js';
import { Note } from '../models/Note.js';
import { Resource } from '../models/Resource.js';
import { XPTransaction } from '../models/XPTransaction.js';
import {
  VALID_PERIODS,
  VALID_CATEGORIES,
  getRankedCohort,
  getAvailableDepartments,
  getLeaderboardStats,
  getPeriodBounds
} from '../services/leaderboardService.js';
import { awardXP, evaluateAchievements, toUtcDayStart } from '../services/xpService.js';
import { XP_ACTIONS } from '../config/xpConfig.js';

function parseLeaderboardQuery(query) {
  const period = (query.period || 'all').toLowerCase();
  if (!VALID_PERIODS.includes(period)) {
    throw new AppError(`Invalid period. Expected one of: ${VALID_PERIODS.join(', ')}`, 400);
  }

  const category = (query.category || 'overall').toLowerCase();
  if (!VALID_CATEGORIES.includes(category)) {
    throw new AppError(`Invalid category. Expected one of: ${VALID_CATEGORIES.join(', ')}`, 400);
  }

  const department = query.department ? String(query.department).trim().slice(0, 80) : 'all';

  const semesterRaw = query.semester || 'all';
  let semester = 'all';
  if (semesterRaw !== 'all') {
    const semNum = Number(semesterRaw);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      throw new AppError('Semester must be "all" or an integer between 1 and 8.', 400);
    }
    semester = semNum;
  }

  const search = query.search ? String(query.search).trim().slice(0, 80) : '';
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));

  return { period, category, department, semester, search, page, limit };
}

/**
 * GET /api/leaderboard (and /api/v1/leaderboard)
 * Supports period, department, semester, category, search, page, limit
 */
export const getLeaderboard = catchAsync(async (req, res) => {
  const { period, category, department, semester, search, page, limit } = parseLeaderboardQuery(req.query);

  const [rankedCohort, availableDepartments] = await Promise.all([
    getRankedCohort({ period, department, semester, category }),
    getAvailableDepartments()
  ]);

  const topThree = rankedCohort.slice(0, 3);

  let filtered = rankedCohort;
  if (search) {
    const q = search.toLowerCase();
    filtered = rankedCohort.filter(
      (student) =>
        student.name.toLowerCase().includes(q) ||
        (student.username && student.username.toLowerCase().includes(q)) ||
        (student.department && student.department.toLowerCase().includes(q))
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * limit;
  const paginated = filtered.slice(startIdx, startIdx + limit);

  res.status(200).json({
    status: 'success',
    results: paginated.length,
    data: {
      leaderboard: paginated,
      topThree,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages
      },
      filters: {
        period,
        category,
        department,
        semester,
        search
      },
      availableDepartments
    }
  });
});

/**
 * GET /api/leaderboard/top (and /api/v1/leaderboard/top)
 * Fetch top 3 students for the selected filters
 */
export const getTopStudents = catchAsync(async (req, res) => {
  const { period, category, department, semester } = parseLeaderboardQuery(req.query);
  const rankedCohort = await getRankedCohort({ period, department, semester, category });

  res.status(200).json({
    status: 'success',
    data: {
      topThree: rankedCohort.slice(0, 3),
      filters: { period, category, department, semester }
    }
  });
});

/**
 * GET /api/leaderboard/stats (and /api/v1/leaderboard/stats)
 */
export const getStats = catchAsync(async (req, res) => {
  const stats = await getLeaderboardStats();
  res.status(200).json({
    status: 'success',
    data: stats
  });
});

/**
 * GET /api/leaderboard/me (and /api/v1/leaderboard/me)
 * Protected: Fetch logged-in student's ranking, weekly XP, streak, and next-rank target
 */
export const getMyRanking = catchAsync(async (req, res) => {
  const category = VALID_CATEGORIES.includes((req.query.category || 'overall').toLowerCase())
    ? (req.query.category || 'overall').toLowerCase()
    : 'overall';
  const period = VALID_PERIODS.includes((req.query.period || 'all').toLowerCase())
    ? (req.query.period || 'all').toLowerCase()
    : 'all';

  const userIdStr = String(req.user._id);
  const now = new Date();
  const weekBounds = getPeriodBounds('week', now);

  const [overallCohort, activeCohort, weeklyAgg] = await Promise.all([
    getRankedCohort({ period: 'all', category: 'overall', now }),
    period === 'all' && category === 'overall'
      ? null
      : getRankedCohort({ period, category, now }),
    XPTransaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          createdAt: { $gte: weekBounds.start, $lte: weekBounds.end }
        }
      },
      { $group: { _id: null, weeklyXP: { $sum: '$points' } } }
    ])
  ]);

  const cohort = activeCohort || overallCohort;
  const myOverall = overallCohort.find((s) => s.id === userIdStr);
  const myActiveIdx = cohort.findIndex((s) => s.id === userIdStr);
  const myActive = myActiveIdx >= 0 ? cohort[myActiveIdx] : null;

  const weeklyXP = weeklyAgg[0]?.weeklyXP || 0;
  const currentRank = myActive ? myActive.rank : cohort.length + 1;
  const currentPrimaryScore = myActive ? myActive.primaryScore : 0;

  // Determine the next higher rank tier above the user
  let nextRankInfo = {
    isTopRank: false,
    targetRank: null,
    pointsNeeded: 0,
    progressPercent: 100,
    metricUnit: category === 'top_contributors' ? 'contributions' : category === 'most_consistent' ? 'streak days' : 'XP',
    message: 'You are leading the leaderboard at Rank #1!'
  };

  if (myActiveIdx > 0) {
    // Find nearest entry with strictly higher rank
    let targetEntry = null;
    for (let i = myActiveIdx - 1; i >= 0; i--) {
      if (cohort[i].rank < myActive.rank) {
        targetEntry = cohort[i];
        break;
      }
    }

    if (targetEntry) {
      const diff = Math.max(1, targetEntry.primaryScore - currentPrimaryScore + (targetEntry.primaryScore === currentPrimaryScore ? 1 : 0));
      const ratio = targetEntry.primaryScore > 0 ? Math.min(99, Math.round((currentPrimaryScore / targetEntry.primaryScore) * 100)) : 0;
      const unitLabel =
        category === 'top_contributors'
          ? diff === 1
            ? 'contribution'
            : 'contributions'
          : category === 'most_consistent'
            ? diff === 1
              ? 'streak day'
              : 'streak days'
            : category === 'most_active'
              ? 'activity points'
              : 'XP';

      nextRankInfo = {
        isTopRank: false,
        targetRank: targetEntry.rank,
        targetScore: targetEntry.primaryScore,
        pointsNeeded: diff,
        progressPercent: Math.max(4, ratio),
        metricUnit: unitLabel,
        message: `You need ${diff} more ${unitLabel} to reach Rank ${targetEntry.rank}.`
      };
    } else {
      nextRankInfo.isTopRank = true;
    }
  } else if (myActiveIdx === 0) {
    nextRankInfo.isTopRank = true;
    nextRankInfo.targetRank = 1;
  } else if (cohort.length > 0) {
    const lastEntry = cohort[cohort.length - 1];
    const diff = Math.max(1, lastEntry.primaryScore + 1);
    nextRankInfo = {
      isTopRank: false,
      targetRank: lastEntry.rank,
      targetScore: lastEntry.primaryScore,
      pointsNeeded: diff,
      progressPercent: 0,
      metricUnit: 'XP',
      message: `Earn ${diff} XP in this period to enter Rank ${lastEntry.rank}.`
    };
  } else {
    nextRankInfo = {
      isTopRank: false,
      targetRank: 1,
      targetScore: 10,
      pointsNeeded: 10,
      progressPercent: 0,
      metricUnit: 'XP',
      message: 'Start earning XP to claim Rank #1 for this period!'
    };
  }

  res.status(200).json({
    status: 'success',
    data: {
      user: {
        id: userIdStr,
        name: req.user.name,
        username: req.user.username || '',
        avatar: req.user.avatar,
        department: req.user.department,
        semester: req.user.semester
      },
      rank: currentRank,
      overallRank: myOverall ? myOverall.rank : null,
      previousRank: myActive ? myActive.previousRank : null,
      rankChange: myActive ? myActive.rankChange : 0,
      isNew: myActive ? myActive.isNew : false,
      totalXP: req.user.totalXP || 0,
      periodXP: myActive ? myActive.xp : 0,
      weeklyXP,
      currentStreak: req.user.currentStreak || 0,
      longestStreak: req.user.longestStreak || 0,
      totalContributions: req.user.totalContributions || 0,
      quizzesCompleted: req.user.quizzesCompleted || 0,
      helpfulUpvotes: req.user.helpfulUpvotes || 0,
      activityScore: req.user.activityScore || 0,
      nextRank: nextRankInfo
    }
  });
});

/**
 * GET /api/leaderboard/achievements (and /api/v1/leaderboard/achievements)
 * Protected: Return unlocked and locked achievements with progress
 */
export const getMyAchievements = catchAsync(async (req, res) => {
  const { achievements, newlyUnlocked, overallRank } = await evaluateAchievements(req.user._id);

  res.status(200).json({
    status: 'success',
    data: {
      achievements,
      newlyUnlocked,
      overallRank,
      unlockedCount: achievements.filter((a) => a.unlocked).length,
      totalCount: achievements.length
    }
  });
});

/**
 * GET /api/users/:id/profile (and /api/v1/users/:id/profile)
 * Public student profile with sanitized fields only (never exposes email/password/age)
 */
export const getStudentPublicProfile = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid student ID format.', 400));
  }

  const student = await User.findOne({ _id: id, isActive: true })
    .select(
      '_id name username avatar department semester university totalXP currentStreak longestStreak totalContributions quizzesCompleted helpfulUpvotes activityScore createdAt'
    )
    .lean();

  if (!student) {
    return next(new AppError('Student profile not found.', 404));
  }

  const [{ achievements, overallRank }, recentTransactions] = await Promise.all([
    evaluateAchievements(student._id),
    XPTransaction.find({ userId: student._id })
      .select('actionType points description createdAt')
      .sort('-createdAt')
      .limit(6)
      .lean()
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      profile: {
        id: String(student._id),
        name: student.name,
        username: student.username || '',
        avatar: student.avatar,
        department: student.department || 'Computer Science & AI',
        semester: student.semester || 4,
        university: student.university || '',
        totalXP: student.totalXP || 0,
        currentStreak: student.currentStreak || 0,
        longestStreak: student.longestStreak || 0,
        totalContributions: student.totalContributions || 0,
        quizzesCompleted: student.quizzesCompleted || 0,
        helpfulUpvotes: student.helpfulUpvotes || 0,
        overallRank,
        joinedAt: student.createdAt,
        achievements: achievements.filter((a) => a.unlocked),
        allAchievementsCount: achievements.length,
        recentActivity: recentTransactions.map((tx) => ({
          actionType: tx.actionType,
          points: tx.points,
          description: tx.description,
          createdAt: tx.createdAt
        }))
      }
    }
  });
});

/**
 * POST /api/xp/award (and /api/v1/xp/award)
 * Server-validated XP award workflow.
 * Never trusts client-provided points. Validates target resources & prevents duplicate awards.
 */
export const awardXPController = catchAsync(async (req, res, next) => {
  if (req.body.points !== undefined) {
    return next(new AppError('Client-supplied point values are not permitted. Points are calculated server-side.', 400));
  }

  const { actionType, referenceId, targetUserId, scorePercent } = req.body;

  if (!actionType || !XP_ACTIONS[actionType]) {
    return next(new AppError(`Invalid actionType. Allowed: ${Object.keys(XP_ACTIONS).join(', ')}`, 400));
  }

  const isPrivileged = req.user.role === 'admin' || req.user.role === 'faculty';
  let recipientId = req.user._id;

  if (targetUserId && String(targetUserId) !== String(req.user._id)) {
    if (!isPrivileged) {
      return next(new AppError('You are not authorized to award XP to another user.', 403));
    }
    recipientId = targetUserId;
  }

  // Server-side validation per action type
  if (actionType === 'NOTE_UPLOAD' || actionType === 'QUESTION_PAPER_UPLOAD' || actionType === 'RESOURCE_UPLOAD') {
    if (!referenceId || !mongoose.Types.ObjectId.isValid(String(referenceId))) {
      return next(new AppError('A valid uploaded note or resource ID is required.', 400));
    }

    const note = await Note.findById(referenceId).select('author isPublic isApproved title').lean();
    const resource = note ? null : await Resource.findById(referenceId).select('owner originalName').lean();

    if (!note && !resource) {
      return next(new AppError('Referenced upload was not found.', 404));
    }

    if (note) {
      if (!isPrivileged && String(note.author) !== String(req.user._id)) {
        return next(new AppError('You can only claim upload XP for your own approved material.', 403));
      }
      if (!note.isPublic || note.isApproved === false) {
        return next(new AppError('Only public, approved materials are eligible for XP.', 400));
      }
      recipientId = note.author;
    } else if (resource) {
      if (!isPrivileged && String(resource.owner) !== String(req.user._id)) {
        return next(new AppError('You can only claim upload XP for your own resource.', 403));
      }
      recipientId = resource.owner;
    }

    const result = await awardXP({
      userId: recipientId,
      actionType,
      referenceId: `${actionType.toLowerCase()}:${referenceId}`,
      description: note ? `Approved upload: ${note.title}` : `Uploaded resource: ${resource.originalName || 'Study Material'}`,
      activityWeight: 2
    });

    return res.status(result.duplicate ? 200 : 201).json({
      status: 'success',
      data: result
    });
  }

  if (actionType === 'QUIZ_COMPLETE') {
    const cleanQuizRef = String(referenceId || '').trim();
    if (!cleanQuizRef || cleanQuizRef.length < 3) {
      return next(new AppError('A valid quiz attempt referenceId is required.', 400));
    }

    const numericScore = scorePercent !== undefined ? Number(scorePercent) : null;
    if (numericScore !== null && (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100)) {
      return next(new AppError('scorePercent must be between 0 and 100.', 400));
    }

    const baseResult = await awardXP({
      userId: recipientId,
      actionType: 'QUIZ_COMPLETE',
      referenceId: `quiz:${cleanQuizRef}`,
      description: numericScore !== null ? `Completed AI quiz (${Math.round(numericScore)}%)` : 'Completed AI quiz',
      metadata: { scorePercent: numericScore },
      activityWeight: 2
    });

    let bonusResult = null;
    if (baseResult.awarded && numericScore !== null && numericScore >= 80) {
      bonusResult = await awardXP({
        userId: recipientId,
        actionType: 'QUIZ_HIGH_SCORE_BONUS',
        referenceId: `quiz-bonus:${cleanQuizRef}`,
        description: `High score bonus (${Math.round(numericScore)}%) on AI quiz`,
        metadata: { scorePercent: numericScore },
        activityWeight: 1
      });
    }

    return res.status(baseResult.duplicate ? 200 : 201).json({
      status: 'success',
      data: {
        ...baseResult,
        pointsAwarded: baseResult.pointsAwarded + (bonusResult?.pointsAwarded || 0),
        totalXP: bonusResult ? bonusResult.totalXP : baseResult.totalXP,
        bonusAwarded: Boolean(bonusResult?.awarded),
        newlyUnlocked: [
          ...(baseResult.newlyUnlocked || []),
          ...(bonusResult?.newlyUnlocked || [])
        ]
      }
    });
  }

  if (actionType === 'DAILY_ACTIVITY') {
    const dayKey = new Date(toUtcDayStart(new Date())).toISOString().slice(0, 10);
    const result = await awardXP({
      userId: recipientId,
      actionType: 'DAILY_ACTIVITY',
      referenceId: `daily:${recipientId}:${dayKey}`,
      description: 'Daily CampusHub learning check-in',
      activityWeight: 1
    });

    return res.status(result.duplicate ? 200 : 201).json({
      status: 'success',
      data: result
    });
  }

  // Remaining server-only action types (e.g., RESOURCE_UPVOTE, STREAK_7_DAY, QUIZ_HIGH_SCORE_BONUS)
  if (!isPrivileged) {
    return next(new AppError(`Action ${actionType} is awarded automatically by server events and cannot be self-submitted.`, 403));
  }

  if (!referenceId || !String(referenceId).trim()) {
    return next(new AppError('referenceId is required.', 400));
  }

  const result = await awardXP({
    userId: recipientId,
    actionType,
    referenceId: String(referenceId).trim()
  });

  return res.status(result.duplicate ? 200 : 201).json({
    status: 'success',
    data: result
  });
});
