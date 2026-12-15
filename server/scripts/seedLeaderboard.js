/**
 * Leaderboard Seed Script
 * Populates MongoDB with realistic student cohorts, XP transactions across
 * Today / This Week / This Month / Earlier, and unlocked achievement badges.
 */
import mongoose from 'mongoose';
import config from '../config/env.js';
import { User } from '../models/User.js';
import { XPTransaction } from '../models/XPTransaction.js';
import { Achievement } from '../models/Achievement.js';
import { XP_ACTIONS } from '../config/xpConfig.js';
import { evaluateAchievements } from '../services/xpService.js';

const SEED_STUDENTS = [
  {
    name: 'Aarav Sharma',
    username: 'aarav_sharma',
    email: 'aarav.sharma@campushub.edu',
    department: 'AI & ML',
    semester: 6,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80',
    currentStreak: 19,
    longestStreak: 24,
    notes: 14,
    papers: 6,
    resources: 5,
    quizzes: 54,
    bonuses: 32,
    upvotes: 68,
    recentWeight: 'high'
  },
  {
    name: 'Priya Nair',
    username: 'priya_nair',
    email: 'priya.nair@campushub.edu',
    department: 'Computer Science',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=250&q=80',
    currentStreak: 15,
    longestStreak: 21,
    notes: 18,
    papers: 9,
    resources: 7,
    quizzes: 34,
    bonuses: 22,
    upvotes: 74,
    recentWeight: 'rising'
  },
  {
    name: 'Rohan Kulkarni',
    username: 'rohan_k',
    email: 'rohan.kulkarni@campushub.edu',
    department: 'Information Technology',
    semester: 7,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=250&q=80',
    currentStreak: 28,
    longestStreak: 28,
    notes: 11,
    papers: 4,
    resources: 6,
    quizzes: 48,
    bonuses: 28,
    upvotes: 52,
    recentWeight: 'steady'
  },
  {
    name: 'Ananya Verma',
    username: 'ananya_v',
    email: 'ananya.verma@campushub.edu',
    department: 'AI & ML',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
    currentStreak: 12,
    longestStreak: 16,
    notes: 15,
    papers: 7,
    resources: 4,
    quizzes: 41,
    bonuses: 26,
    upvotes: 45,
    recentWeight: 'high'
  },
  {
    name: 'Kabir Mehta',
    username: 'kabir_m',
    email: 'kabir.mehta@campushub.edu',
    department: 'Computer Science',
    semester: 4,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=250&q=80',
    currentStreak: 9,
    longestStreak: 14,
    notes: 10,
    papers: 5,
    resources: 4,
    quizzes: 52,
    bonuses: 31,
    upvotes: 38,
    recentWeight: 'rising'
  },
  {
    name: 'Diya Deshmukh',
    username: 'diya_d',
    email: 'diya.deshmukh@campushub.edu',
    department: 'Computer Science',
    semester: 6,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80',
    currentStreak: 22,
    longestStreak: 22,
    notes: 8,
    papers: 3,
    resources: 5,
    quizzes: 30,
    bonuses: 18,
    upvotes: 41,
    recentWeight: 'steady'
  },
  {
    name: 'Vivaan Joshi',
    username: 'vivaan_j',
    email: 'vivaan.joshi@campushub.edu',
    department: 'Information Technology',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=250&q=80',
    currentStreak: 7,
    longestStreak: 11,
    notes: 9,
    papers: 6,
    resources: 3,
    quizzes: 27,
    bonuses: 14,
    upvotes: 29,
    recentWeight: 'high'
  },
  {
    name: 'Sneha Reddy',
    username: 'sneha_r',
    email: 'sneha.reddy@campushub.edu',
    department: 'AI & ML',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=250&q=80',
    currentStreak: 11,
    longestStreak: 15,
    notes: 12,
    papers: 4,
    resources: 6,
    quizzes: 24,
    bonuses: 15,
    upvotes: 36,
    recentWeight: 'rising'
  },
  {
    name: 'Aditya Rao',
    username: 'aditya_rao',
    email: 'aditya.rao@campushub.edu',
    department: 'Computer Science & AI',
    semester: 4,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=250&q=80',
    currentStreak: 6,
    longestStreak: 9,
    notes: 7,
    papers: 3,
    resources: 4,
    quizzes: 29,
    bonuses: 16,
    upvotes: 22,
    recentWeight: 'steady'
  },
  {
    name: 'Meera Iyer',
    username: 'meera_iyer',
    email: 'meera.iyer@campushub.edu',
    department: 'Electronics & Communication',
    semester: 6,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=250&q=80',
    currentStreak: 14,
    longestStreak: 18,
    notes: 8,
    papers: 5,
    resources: 2,
    quizzes: 21,
    bonuses: 11,
    upvotes: 31,
    recentWeight: 'steady'
  },
  {
    name: 'Ishaan Gupta',
    username: 'ishaan_g',
    email: 'ishaan.gupta@campushub.edu',
    department: 'Computer Science',
    semester: 3,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=250&q=80',
    currentStreak: 5,
    longestStreak: 8,
    notes: 6,
    papers: 2,
    resources: 3,
    quizzes: 25,
    bonuses: 12,
    upvotes: 19,
    recentWeight: 'new'
  },
  {
    name: 'Neha Kapoor',
    username: 'neha_kapoor',
    email: 'neha.kapoor@campushub.edu',
    department: 'Information Technology',
    semester: 4,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=250&q=80',
    currentStreak: 8,
    longestStreak: 12,
    notes: 5,
    papers: 4,
    resources: 3,
    quizzes: 19,
    bonuses: 10,
    upvotes: 24,
    recentWeight: 'rising'
  },
  {
    name: 'Arjun Malhotra',
    username: 'arjun_m',
    email: 'arjun.malhotra@campushub.edu',
    department: 'AI & ML',
    semester: 7,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=250&q=80',
    currentStreak: 4,
    longestStreak: 10,
    notes: 6,
    papers: 3,
    resources: 2,
    quizzes: 18,
    bonuses: 9,
    upvotes: 15,
    recentWeight: 'steady'
  },
  {
    name: 'Tanvi Saxena',
    username: 'tanvi_s',
    email: 'tanvi.saxena@campushub.edu',
    department: 'Computer Science',
    semester: 2,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=250&q=80',
    currentStreak: 10,
    longestStreak: 10,
    notes: 4,
    papers: 2,
    resources: 4,
    quizzes: 20,
    bonuses: 12,
    upvotes: 18,
    recentWeight: 'new'
  },
  {
    name: 'Siddharth Bose',
    username: 'sid_bose',
    email: 'siddharth.bose@campushub.edu',
    department: 'Electronics & Communication',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=250&q=80',
    currentStreak: 3,
    longestStreak: 7,
    notes: 5,
    papers: 2,
    resources: 2,
    quizzes: 15,
    bonuses: 7,
    upvotes: 14,
    recentWeight: 'steady'
  },
  {
    name: 'Riya Chatterjee',
    username: 'riya_c',
    email: 'riya.chatterjee@campushub.edu',
    department: 'AI & ML',
    semester: 3,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=250&q=80',
    currentStreak: 7,
    longestStreak: 7,
    notes: 4,
    papers: 1,
    resources: 3,
    quizzes: 16,
    bonuses: 9,
    upvotes: 12,
    recentWeight: 'high'
  },
  {
    name: 'Karanvir Singh',
    username: 'karanvir_s',
    email: 'karanvir.singh@campushub.edu',
    department: 'Information Technology',
    semester: 8,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?auto=format&fit=crop&w=250&q=80',
    currentStreak: 2,
    longestStreak: 6,
    notes: 4,
    papers: 3,
    resources: 1,
    quizzes: 12,
    bonuses: 5,
    upvotes: 10,
    recentWeight: 'steady'
  },
  {
    name: 'Pooja Menon',
    username: 'pooja_m',
    email: 'pooja.menon@campushub.edu',
    department: 'Computer Science',
    semester: 1,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=250&q=80',
    currentStreak: 4,
    longestStreak: 4,
    notes: 3,
    papers: 1,
    resources: 2,
    quizzes: 14,
    bonuses: 6,
    upvotes: 9,
    recentWeight: 'new'
  },
  {
    name: 'Devansh Tiwari',
    username: 'devansh_t',
    email: 'devansh.tiwari@campushub.edu',
    department: 'Mechanical Engineering',
    semester: 6,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=250&q=80',
    currentStreak: 3,
    longestStreak: 5,
    notes: 3,
    papers: 2,
    resources: 1,
    quizzes: 10,
    bonuses: 4,
    upvotes: 8,
    recentWeight: 'steady'
  },
  {
    name: 'Nandini Joshi',
    username: 'nandini_j',
    email: 'nandini.joshi@campushub.edu',
    department: 'AI & ML',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=250&q=80',
    currentStreak: 6,
    longestStreak: 8,
    notes: 5,
    papers: 2,
    resources: 2,
    quizzes: 17,
    bonuses: 8,
    upvotes: 13,
    recentWeight: 'rising'
  },
  {
    name: 'Demo Student',
    username: 'demo_student',
    email: 'demo@campushub.edu',
    department: 'AI & ML',
    semester: 5,
    university: 'CampusHub Institute of Technology',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
    currentStreak: 6,
    longestStreak: 9,
    notes: 5,
    papers: 2,
    resources: 3,
    quizzes: 18,
    bonuses: 10,
    upvotes: 16,
    recentWeight: 'rising'
  }
];

function buildTimestampForIndex(idx, total, recentWeight, now) {
  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;

  if (recentWeight === 'new') {
    // All transactions within the last 4 days (including today)
    const offsetDays = idx % 4;
    return new Date(now.getTime() - offsetDays * dayMs - ((idx * 2) % 10) * hourMs);
  }

  const ratio = (idx + 1) / Math.max(1, total);
  if (recentWeight === 'high' || recentWeight === 'rising') {
    if (ratio > 0.88) return new Date(now.getTime() - ((idx % 4) + 1) * hourMs); // Today
    if (ratio > 0.65) return new Date(now.getTime() - ((idx % 5) + 1) * dayMs); // This Week
    if (ratio > 0.4) return new Date(now.getTime() - ((idx % 12) + 8) * dayMs); // This Month
  } else {
    if (ratio > 0.94) return new Date(now.getTime() - ((idx % 5) + 1) * hourMs); // Today
    if (ratio > 0.8) return new Date(now.getTime() - ((idx % 5) + 1) * dayMs); // This Week
    if (ratio > 0.55) return new Date(now.getTime() - ((idx % 12) + 8) * dayMs); // This Month
  }

  return new Date(now.getTime() - ((idx % 25) + 18) * dayMs); // Earlier
}

export async function seedLeaderboardData() {
  if (config.isProd) {
    throw new Error('Leaderboard seed script is disabled in production.');
  }

  const now = new Date();
  let createdUsers = 0;
  let createdTx = 0;

  for (const spec of SEED_STUDENTS) {
    let user = await User.findOne({ email: spec.email });
    if (!user) {
      user = await User.create({
        name: spec.name,
        username: spec.username,
        email: spec.email,
        password: 'CampusHub@123',
        role: 'student',
        department: spec.department,
        semester: spec.semester,
        university: spec.university,
        avatar: spec.avatar
      });
      createdUsers++;
    }

    // Build deterministic XP transactions for this seed student
    const actions = [];
    for (let i = 0; i < spec.notes; i++) {
      actions.push({ actionType: 'NOTE_UPLOAD', ref: `seed-note-${spec.username}-${i}`, desc: `Approved study note #${i + 1}` });
    }
    for (let i = 0; i < spec.papers; i++) {
      actions.push({ actionType: 'QUESTION_PAPER_UPLOAD', ref: `seed-paper-${spec.username}-${i}`, desc: `Approved question paper #${i + 1}` });
    }
    for (let i = 0; i < spec.resources; i++) {
      actions.push({ actionType: 'RESOURCE_UPLOAD', ref: `seed-res-${spec.username}-${i}`, desc: `Shared study resource #${i + 1}` });
    }
    for (let i = 0; i < spec.quizzes; i++) {
      actions.push({ actionType: 'QUIZ_COMPLETE', ref: `seed-quiz-${spec.username}-${i}`, desc: `Completed AI quiz #${i + 1}` });
    }
    for (let i = 0; i < spec.bonuses; i++) {
      actions.push({ actionType: 'QUIZ_HIGH_SCORE_BONUS', ref: `seed-quiz-bonus-${spec.username}-${i}`, desc: `Scored 80%+ on AI quiz #${i + 1}` });
    }
    for (let i = 0; i < spec.upvotes; i++) {
      actions.push({ actionType: 'RESOURCE_UPVOTE', ref: `seed-upvote-${spec.username}-${i}`, desc: `Received helpful upvote #${i + 1}` });
    }
    const streakMilestones = Math.floor(spec.longestStreak / 7);
    for (let i = 0; i < streakMilestones; i++) {
      actions.push({ actionType: 'STREAK_7_DAY', ref: `seed-streak7-${spec.username}-${i}`, desc: `${(i + 1) * 7}-day learning streak bonus` });
    }

    let totalXP = 0;
    let activityScore = 0;

    for (let idx = 0; idx < actions.length; idx++) {
      const a = actions[idx];
      const pts = XP_ACTIONS[a.actionType].points;
      totalXP += pts;
      activityScore += a.actionType === 'RESOURCE_UPVOTE' ? 1 : 2;

      const createdAt = buildTimestampForIndex(idx, actions.length, spec.recentWeight, now);
      try {
        await XPTransaction.create({
          userId: user._id,
          actionType: a.actionType,
          points: pts,
          referenceId: a.ref,
          description: a.desc,
          createdAt,
          updatedAt: createdAt
        });
        createdTx++;
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }

    const totalContributions = spec.notes + spec.papers + spec.resources;
    await User.findByIdAndUpdate(user._id, {
      $set: {
        totalXP,
        currentStreak: spec.currentStreak,
        longestStreak: spec.longestStreak,
        totalContributions,
        quizzesCompleted: spec.quizzes,
        helpfulUpvotes: spec.upvotes,
        activityScore,
        lastActiveDate: now
      }
    });

    await evaluateAchievements(user._id);
  }

  return { createdUsers, createdTx, totalSeededStudents: SEED_STUDENTS.length };
}

if (process.argv[1] && process.argv[1].endsWith('seedLeaderboard.js')) {
  (async () => {
    try {
      console.log('[Seed Leaderboard] Connecting to MongoDB...');
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
      const summary = await seedLeaderboardData();
      console.log(`[Seed Leaderboard] Complete: ${summary.totalSeededStudents} students verified (${summary.createdUsers} newly created, ${summary.createdTx} new XP transactions).`);
      console.log('[Seed Leaderboard] Demo login: demo@campushub.edu / CampusHub@123');
    } catch (err) {
      console.error('[Seed Leaderboard Error]:', err.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect();
    }
  })();
}
