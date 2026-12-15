/**
 * XP & Achievement Service
 * Enforces server-side point calculation, idempotent XP transactions,
 * streak updates, and automatic achievement unlocking.
 */
import mongoose from 'mongoose';
import { XP_ACTIONS, CONTRIBUTION_ACTION_TYPES, ACHIEVEMENTS } from '../config/xpConfig.js';
import { User } from '../models/User.js';
import { XPTransaction } from '../models/XPTransaction.js';
import { Achievement } from '../models/Achievement.js';
import AppError from '../utils/appError.js';

/**
 * Normalize a Date to UTC midnight (YYYY-MM-DD 00:00:00.000Z)
 */
export function toUtcDayStart(date = new Date()) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Compute updated streak values based on lastActiveDate and current timestamp.
 */
export function calculateNextStreak(lastActiveDate, currentStreak = 0, longestStreak = 0, now = new Date()) {
  const todayMs = toUtcDayStart(now);
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (!lastActiveDate) {
    const nextCurrent = Math.max(1, currentStreak || 1);
    return {
      currentStreak: nextCurrent,
      longestStreak: Math.max(longestStreak || 0, nextCurrent),
      dayChanged: true
    };
  }

  const lastMs = toUtcDayStart(lastActiveDate);
  const diffDays = Math.round((todayMs - lastMs) / oneDayMs);

  if (diffDays <= 0) {
    // Already active today (or future timestamp guard)
    const kept = Math.max(1, currentStreak || 1);
    return {
      currentStreak: kept,
      longestStreak: Math.max(longestStreak || 0, kept),
      dayChanged: false
    };
  }

  if (diffDays === 1) {
    const incremented = (currentStreak || 0) + 1;
    return {
      currentStreak: incremented,
      longestStreak: Math.max(longestStreak || 0, incremented),
      dayChanged: true
    };
  }

  // Gap of >1 day resets current streak to 1
  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak || 0, 1),
    dayChanged: true
  };
}

/**
 * Compute overall rank for a specific user (1-indexed).
 */
export async function computeUserOverallRank(userId) {
  const user = await User.findById(userId).select('totalXP totalContributions currentStreak isActive').lean();
  if (!user || !user.isActive) return null;

  const aheadCount = await User.countDocuments({
    isActive: true,
    totalXP: { $gt: user.totalXP || 0 }
  });

  return aheadCount + 1;
}

/**
 * Evaluate all achievements for a user, unlock any newly satisfied badges,
 * and return the complete achievement list with progress metadata.
 */
export async function evaluateAchievements(userId) {
  const user = await User.findById(userId)
    .select('totalXP totalContributions currentStreak longestStreak quizzesCompleted helpfulUpvotes isActive')
    .lean();

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const overallRank = (user.totalXP || 0) > 0 ? await computeUserOverallRank(userId) : null;
  const existing = await Achievement.find({ userId }).lean();
  const unlockedMap = new Map(existing.map((a) => [a.achievementType, a.unlockedAt]));

  const newlyUnlocked = [];

  for (const def of ACHIEVEMENTS) {
    let current = 0;
    let satisfied = false;

    if (def.metric === 'rankTop50') {
      current = overallRank || 0;
      satisfied = overallRank !== null && overallRank <= 50 && (user.totalXP || 0) > 0;
    } else if (def.metric === 'rankTop10') {
      current = overallRank || 0;
      satisfied = overallRank !== null && overallRank <= 10 && (user.totalXP || 0) > 0;
    } else if (def.metric === 'longestStreak') {
      current = Math.max(user.currentStreak || 0, user.longestStreak || 0);
      satisfied = current >= def.target;
    } else {
      current = user[def.metric] || 0;
      satisfied = current >= def.target;
    }

    if (satisfied && !unlockedMap.has(def.type)) {
      try {
        const created = await Achievement.create({
          userId,
          achievementType: def.type,
          unlockedAt: new Date()
        });
        unlockedMap.set(def.type, created.unlockedAt);
        newlyUnlocked.push({
          type: def.type,
          title: def.title,
          icon: def.icon,
          unlockedAt: created.unlockedAt
        });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  }

  const achievements = ACHIEVEMENTS.map((def) => {
    const unlockedAt = unlockedMap.get(def.type) || null;
    let current = 0;
    let percent = 0;

    if (def.metric === 'rankTop50' || def.metric === 'rankTop10') {
      current = overallRank || 0;
      if (unlockedAt) {
        percent = 100;
      } else if (overallRank) {
        // Closer rank => higher progress percentage
        percent = Math.max(5, Math.min(95, Math.round((def.target / overallRank) * 100)));
      }
    } else {
      current = Math.max(
        0,
        def.metric === 'longestStreak'
          ? Math.max(user.currentStreak || 0, user.longestStreak || 0)
          : user[def.metric] || 0
      );
      percent = Math.min(100, Math.round((current / def.target) * 100));
    }

    return {
      type: def.type,
      title: def.title,
      description: def.description,
      requirement: def.requirement,
      icon: def.icon,
      target: def.target,
      current,
      percent: unlockedAt ? 100 : percent,
      unlocked: Boolean(unlockedAt),
      unlockedAt
    };
  });

  return { achievements, newlyUnlocked, overallRank };
}

/**
 * Award XP to a user via a server-validated, idempotent transaction.
 * Client-supplied point values are never accepted.
 */
export async function awardXP({
  userId,
  actionType,
  referenceId,
  description = '',
  metadata = {},
  incrementContributions = 0,
  incrementQuizzes = 0,
  incrementUpvotes = 0,
  activityWeight = 1,
  now = new Date()
}) {
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    throw new AppError('Valid userId is required to award XP.', 400);
  }

  const rule = XP_ACTIONS[actionType];
  if (!rule) {
    throw new AppError(`Invalid XP actionType: ${actionType}`, 400);
  }

  const cleanRef = String(referenceId || '').trim();
  if (!cleanRef) {
    throw new AppError('A referenceId is required to prevent duplicate XP rewards.', 400);
  }

  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    throw new AppError('Target student account not found or inactive.', 404);
  }

  const points = rule.points;
  const txDescription = (description && String(description).trim()) || rule.description;

  let transaction;
  try {
    transaction = await XPTransaction.create({
      userId: user._id,
      actionType: rule.key,
      points,
      referenceId: cleanRef,
      description: txDescription.slice(0, 240),
      metadata
    });
  } catch (err) {
    if (err.code === 11000) {
      return {
        awarded: false,
        duplicate: true,
        pointsAwarded: 0,
        totalXP: user.totalXP || 0,
        transaction: null,
        newlyUnlocked: []
      };
    }
    throw err;
  }

  // Update streak when student earns XP for their own active participation
  // (Receiving an upvote passively does not overwrite the author's streak unless they were active)
  const isPassiveReward = actionType === 'RESOURCE_UPVOTE';
  const streakUpdate = isPassiveReward
    ? {
        currentStreak: user.currentStreak || 0,
        longestStreak: user.longestStreak || 0,
        dayChanged: false
      }
    : calculateNextStreak(user.lastActiveDate, user.currentStreak, user.longestStreak, now);

  const contribInc =
    incrementContributions > 0
      ? incrementContributions
      : CONTRIBUTION_ACTION_TYPES.includes(rule.key)
        ? 1
        : 0;
  const quizInc =
    incrementQuizzes > 0 ? incrementQuizzes : rule.key === 'QUIZ_COMPLETE' ? 1 : 0;
  const upvoteInc =
    incrementUpvotes > 0 ? incrementUpvotes : rule.key === 'RESOURCE_UPVOTE' ? 1 : 0;

  const updateOp = {
    $inc: {
      totalXP: points,
      totalContributions: contribInc,
      quizzesCompleted: quizInc,
      helpfulUpvotes: upvoteInc,
      activityScore: activityWeight
    }
  };

  if (!isPassiveReward) {
    updateOp.$set = {
      currentStreak: streakUpdate.currentStreak,
      longestStreak: streakUpdate.longestStreak,
      lastActiveDate: now
    };
  }

  let updatedUser = await User.findByIdAndUpdate(user._id, updateOp, {
    returnDocument: 'after',
    runValidators: true
  });

  // Automatically grant 7-day streak bonus when hitting a multiple of 7
  let streakBonusTx = null;
  if (
    !isPassiveReward &&
    streakUpdate.dayChanged &&
    streakUpdate.currentStreak > 0 &&
    streakUpdate.currentStreak % 7 === 0
  ) {
    const dayKey = new Date(toUtcDayStart(now)).toISOString().slice(0, 10);
    const bonusRef = `streak-${streakUpdate.currentStreak}-${dayKey}`;
    try {
      streakBonusTx = await XPTransaction.create({
        userId: user._id,
        actionType: 'STREAK_7_DAY',
        points: XP_ACTIONS.STREAK_7_DAY.points,
        referenceId: bonusRef,
        description: `${streakUpdate.currentStreak}-day learning streak milestone bonus`,
        metadata: { streakDays: streakUpdate.currentStreak }
      });
      updatedUser = await User.findByIdAndUpdate(
        user._id,
        { $inc: { totalXP: XP_ACTIONS.STREAK_7_DAY.points, activityScore: 2 } },
        { returnDocument: 'after' }
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }

  const { newlyUnlocked } = await evaluateAchievements(user._id);

  return {
    awarded: true,
    duplicate: false,
    pointsAwarded: points + (streakBonusTx ? streakBonusTx.points : 0),
    totalXP: updatedUser.totalXP,
    currentStreak: updatedUser.currentStreak,
    transaction,
    streakBonusTransaction: streakBonusTx,
    newlyUnlocked
  };
}
