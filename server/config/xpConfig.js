/**
 * Configurable XP Point Rules & Achievement Definitions
 * All point values are enforced server-side; client-supplied point amounts are ignored.
 */

export const XP_ACTIONS = {
  NOTE_UPLOAD: {
    key: 'NOTE_UPLOAD',
    label: 'Approved Study Note Upload',
    points: parseInt(process.env.XP_NOTE_UPLOAD, 10) || 20,
    description: 'Upload an approved study note'
  },
  QUESTION_PAPER_UPLOAD: {
    key: 'QUESTION_PAPER_UPLOAD',
    label: 'Approved Question Paper Upload',
    points: parseInt(process.env.XP_QUESTION_PAPER_UPLOAD, 10) || 25,
    description: 'Upload an approved question paper'
  },
  RESOURCE_UPLOAD: {
    key: 'RESOURCE_UPLOAD',
    label: 'Useful Resource Upload',
    points: parseInt(process.env.XP_RESOURCE_UPLOAD, 10) || 15,
    description: 'Upload a useful learning resource'
  },
  RESOURCE_UPVOTE: {
    key: 'RESOURCE_UPVOTE',
    label: 'Helpful Upvote Received',
    points: parseInt(process.env.XP_RESOURCE_UPVOTE, 10) || 5,
    description: 'Receive an upvote on a shared resource or contribution'
  },
  QUIZ_COMPLETE: {
    key: 'QUIZ_COMPLETE',
    label: 'AI Quiz Completed',
    points: parseInt(process.env.XP_QUIZ_COMPLETE, 10) || 10,
    description: 'Complete an AI-generated practice quiz'
  },
  QUIZ_HIGH_SCORE_BONUS: {
    key: 'QUIZ_HIGH_SCORE_BONUS',
    label: 'Quiz Mastery Bonus (80%+)',
    points: parseInt(process.env.XP_QUIZ_HIGH_SCORE_BONUS, 10) || 10,
    description: 'Score 80% or above in a quiz'
  },
  STREAK_7_DAY: {
    key: 'STREAK_7_DAY',
    label: '7-Day Learning Streak',
    points: parseInt(process.env.XP_STREAK_7_DAY, 10) || 30,
    description: 'Complete a 7-day consecutive learning streak'
  },
  DAILY_ACTIVITY: {
    key: 'DAILY_ACTIVITY',
    label: 'Daily Study Check-In',
    points: parseInt(process.env.XP_DAILY_ACTIVITY, 10) || 5,
    description: 'Active daily platform learning participation'
  }
};

export const CONTRIBUTION_ACTION_TYPES = [
  'NOTE_UPLOAD',
  'QUESTION_PAPER_UPLOAD',
  'RESOURCE_UPLOAD'
];

export const ACHIEVEMENTS = [
  {
    type: 'FIRST_CONTRIBUTION',
    title: 'First Contribution',
    description: 'Shared your first approved academic resource with peers.',
    requirement: 'Upload 1 approved note, question paper, or resource',
    icon: '📄',
    metric: 'totalContributions',
    target: 1
  },
  {
    type: 'KNOWLEDGE_SHARER',
    title: 'Knowledge Sharer',
    description: 'Consistently enriched the CampusHub library with quality materials.',
    requirement: 'Upload 10 approved study materials',
    icon: '📚',
    metric: 'totalContributions',
    target: 10
  },
  {
    type: 'RISING_STAR',
    title: 'Rising Star',
    description: 'Climbed into the top 50 students on the overall CampusHub leaderboard.',
    requirement: 'Reach Top 50 overall rank with at least 1 XP',
    icon: '🌟',
    metric: 'rankTop50',
    target: 50
  },
  {
    type: 'TOP_SCHOLAR',
    title: 'Top Scholar',
    description: 'Earned a prestigious spot among the top 10 academic leaders.',
    requirement: 'Reach Top 10 overall rank with at least 1 XP',
    icon: '👑',
    metric: 'rankTop10',
    target: 10
  },
  {
    type: 'CONSISTENCY_KING',
    title: 'Consistency King',
    description: 'Demonstrated disciplined daily study habits across a full week.',
    requirement: 'Maintain a 7-day learning streak',
    icon: '🔥',
    metric: 'longestStreak',
    target: 7
  },
  {
    type: 'QUIZ_MASTER',
    title: 'Quiz Master',
    description: 'Tested and sharpened your subject mastery through regular quizzes.',
    requirement: 'Complete 50 quizzes',
    icon: '🧠',
    metric: 'quizzesCompleted',
    target: 50
  },
  {
    type: 'COMMUNITY_HELPER',
    title: 'Community Helper',
    description: 'Your shared notes and insights have been widely appreciated by peers.',
    requirement: 'Receive 50 helpful upvotes',
    icon: '🤝',
    metric: 'helpfulUpvotes',
    target: 50
  }
];

export const STANDARD_DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'AI & ML',
  'Computer Science & AI',
  'CSE - AI',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering'
];
