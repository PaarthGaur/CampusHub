import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {
  rankEntries,
  getPeriodBounds,
  buildStudentQuery
} from '../services/leaderboardService.js';
import { calculateNextStreak, awardXP, evaluateAchievements } from '../services/xpService.js';
import {
  getLeaderboard,
  getStudentPublicProfile,
  awardXPController,
  getMyRanking
} from '../controllers/leaderboardController.js';
import { User } from '../models/User.js';
import { XPTransaction } from '../models/XPTransaction.js';
import { Achievement } from '../models/Achievement.js';
import config from '../config/env.js';

function runController(fn, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ statusCode: this.statusCode, body });
      }
    };
    fn(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('rankEntries sorts deterministically and assigns equal ranks for tied primary scores', () => {
  const sample = [
    { id: 'u3', name: 'C', xp: 500, contributions: 4, streak: 2, quizzesCompleted: 5, activityScore: 10, createdAt: '2026-01-03T00:00:00Z' },
    { id: 'u2', name: 'B', xp: 900, contributions: 3, streak: 5, quizzesCompleted: 8, activityScore: 18, createdAt: '2026-01-02T00:00:00Z' },
    { id: 'u1', name: 'A', xp: 900, contributions: 7, streak: 3, quizzesCompleted: 6, activityScore: 20, createdAt: '2026-01-01T00:00:00Z' },
    { id: 'u4', name: 'D', xp: 1200, contributions: 2, streak: 10, quizzesCompleted: 12, activityScore: 25, createdAt: '2026-01-04T00:00:00Z' }
  ];

  const overall = rankEntries(sample, 'overall');
  assert.deepEqual(overall.map((s) => [s.id, s.rank]), [
    ['u4', 1],
    ['u1', 2],
    ['u2', 2],
    ['u3', 4]
  ]);

  const contributors = rankEntries(sample, 'top_contributors');
  assert.deepEqual(contributors.map((s) => [s.id, s.rank]), [
    ['u1', 1],
    ['u3', 2],
    ['u2', 3],
    ['u4', 4]
  ]);

  const consistent = rankEntries(sample, 'most_consistent');
  assert.deepEqual(consistent.map((s) => [s.id, s.rank]), [
    ['u4', 1],
    ['u2', 2],
    ['u1', 3],
    ['u3', 4]
  ]);

  const active = rankEntries(sample, 'most_active');
  assert.deepEqual(active.map((s) => [s.id, s.rank]), [
    ['u4', 1],
    ['u1', 2],
    ['u2', 3],
    ['u3', 4]
  ]);
});

test('calculateNextStreak handles initial, same-day, consecutive-day, and broken streaks', () => {
  const day1 = new Date('2026-12-10T10:00:00Z');
  const day1Later = new Date('2026-12-10T22:00:00Z');
  const day2 = new Date('2026-12-11T08:30:00Z');
  const day5 = new Date('2026-12-14T09:00:00Z');

  const s1 = calculateNextStreak(null, 0, 0, day1);
  assert.deepEqual(s1, { currentStreak: 1, longestStreak: 1, dayChanged: true });

  const sSame = calculateNextStreak(day1, 1, 1, day1Later);
  assert.deepEqual(sSame, { currentStreak: 1, longestStreak: 1, dayChanged: false });

  const sNext = calculateNextStreak(day1, 4, 6, day2);
  assert.deepEqual(sNext, { currentStreak: 5, longestStreak: 6, dayChanged: true });

  const sBroken = calculateNextStreak(day2, 5, 6, day5);
  assert.deepEqual(sBroken, { currentStreak: 1, longestStreak: 6, dayChanged: true });
});

test('getPeriodBounds produces accurate UTC windows for today, week, month, and all', () => {
  const now = new Date('2026-12-14T15:30:00Z');
  const today = getPeriodBounds('today', now);
  assert.equal(today.start.toISOString(), '2026-12-14T00:00:00.000Z');
  assert.equal(today.prevStart.toISOString(), '2026-12-13T00:00:00.000Z');

  const month = getPeriodBounds('month', now);
  assert.equal(month.start.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(month.prevStart.toISOString(), '2026-11-01T00:00:00.000Z');

  const week = getPeriodBounds('week', now);
  assert.equal(week.end.getTime() - week.start.getTime(), 7 * 24 * 60 * 60 * 1000);
});

test('buildStudentQuery filters active students by department and semester safely', () => {
  const q = buildStudentQuery({ department: 'AI & ML', semester: '5' });
  assert.equal(q.isActive, true);
  assert.equal(q.semester, 5);
  assert.ok(q.department instanceof RegExp);
  assert.equal(q.department.test('AI & ML'), true);
});

test('leaderboard & XP controllers reject invalid query parameters and client-supplied points', async () => {
  await assert.rejects(
    runController(getLeaderboard, { query: { period: 'decade' } }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    runController(getLeaderboard, { query: { category: 'invalid_cat' } }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    runController(getLeaderboard, { query: { semester: '12' } }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    runController(getStudentPublicProfile, { params: { id: 'not-an-object-id' } }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    runController(awardXPController, {
      user: { _id: new mongoose.Types.ObjectId(), role: 'student' },
      body: { actionType: 'QUIZ_COMPLETE', referenceId: 'q-1', points: 99999 }
    }),
    (err) => err.statusCode === 400
  );

  await assert.rejects(
    runController(awardXPController, {
      user: { _id: new mongoose.Types.ObjectId(), role: 'student' },
      body: { actionType: 'RESOURCE_UPVOTE', referenceId: 'fake-ref' }
    }),
    (err) => err.statusCode === 403
  );
});

// Integration tests against MongoDB when database is reachable
let mongoAvailable = false;
try {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 2000 });
  mongoAvailable = mongoose.connection.readyState === 1;
} catch {
  mongoAvailable = false;
}

test('MongoDB integration: XP award idempotency, period filtering, achievements, and public profile privacy', { skip: !mongoAvailable }, async (t) => {
  const tag = `lbtest_${Date.now()}`;
  const createdUserIds = [];

  t.after(async () => {
    if (createdUserIds.length) {
      await Achievement.deleteMany({ userId: { $in: createdUserIds } });
      await XPTransaction.deleteMany({ userId: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await mongoose.disconnect();
  });

  const s1 = await User.create({
    name: `${tag} Alpha`,
    username: `${tag}_a`,
    email: `${tag}_a@example.com`,
    password: 'password123',
    department: 'AI & ML',
    semester: 5
  });
  const s2 = await User.create({
    name: `${tag} Beta`,
    username: `${tag}_b`,
    email: `${tag}_b@example.com`,
    password: 'password123',
    department: 'AI & ML',
    semester: 5
  });
  createdUserIds.push(s1._id, s2._id);

  // Award quiz XP with 85% score (10 base + 10 bonus = 20 XP)
  const firstQuiz = await runController(awardXPController, {
    user: s1,
    body: { actionType: 'QUIZ_COMPLETE', referenceId: `${tag}-quiz-1`, scorePercent: 85 }
  });
  assert.equal(firstQuiz.statusCode, 201);
  assert.equal(firstQuiz.body.data.pointsAwarded, 20);
  assert.equal(firstQuiz.body.data.bonusAwarded, true);

  // Duplicate claim must NOT award XP again
  const dupQuiz = await runController(awardXPController, {
    user: s1,
    body: { actionType: 'QUIZ_COMPLETE', referenceId: `${tag}-quiz-1`, scorePercent: 85 }
  });
  assert.equal(dupQuiz.statusCode, 200);
  assert.equal(dupQuiz.body.data.duplicate, true);
  assert.equal(dupQuiz.body.data.pointsAwarded, 0);

  // Award s2 a note upload (+20) and an older month transaction so period=today separates them
  await awardXP({
    userId: s2._id,
    actionType: 'NOTE_UPLOAD',
    referenceId: `${tag}-note-1`,
    now: new Date()
  });
  await XPTransaction.create({
    userId: s2._id,
    actionType: 'RESOURCE_UPLOAD',
    points: 15,
    referenceId: `${tag}-old-res`,
    description: 'Last month resource',
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000)
  });
  await User.findByIdAndUpdate(s2._id, { $inc: { totalXP: 15, totalContributions: 1 } });
  await evaluateAchievements(s2._id);

  // Combined filter query: AI & ML + Semester 5 + Today + Search
  const lbRes = await runController(getLeaderboard, {
    query: {
      period: 'today',
      department: 'AI & ML',
      semester: '5',
      category: 'overall',
      search: tag
    }
  });
  assert.equal(lbRes.statusCode, 200);
  assert.equal(lbRes.body.data.pagination.total, 2);
  // Both earned 20 XP today; s2 has 1 contribution vs s1's 0 so s2 ties/ranks cleanly
  assert.equal(lbRes.body.data.leaderboard[0].xp, 20);

  // Personalized /me endpoint
  const meRes = await runController(getMyRanking, { user: s1, query: {} });
  assert.equal(meRes.statusCode, 200);
  assert.ok(meRes.body.data.rank >= 1);
  assert.ok(meRes.body.data.nextRank.message);

  // Public profile never exposes email or password
  const profRes = await runController(getStudentPublicProfile, { params: { id: String(s2._id) } });
  assert.equal(profRes.statusCode, 200);
  assert.equal(profRes.body.data.profile.email, undefined);
  assert.equal(profRes.body.data.profile.password, undefined);
  assert.ok(profRes.body.data.profile.achievements.some((a) => a.type === 'FIRST_CONTRIBUTION'));
});
