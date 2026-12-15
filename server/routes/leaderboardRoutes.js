import { Router } from 'express';
import {
  getLeaderboard,
  getMyRanking,
  getTopStudents,
  getStats,
  getMyAchievements
} from '../controllers/leaderboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { checkDbConnection } from '../middleware/dbCheck.js';

const router = Router();

router.use(checkDbConnection);

// Personalized authenticated endpoints
router.get('/me', protect, getMyRanking);
router.get('/achievements', protect, getMyAchievements);

// Public leaderboard endpoints (expose only public-safe student fields)
router.get('/top', getTopStudents);
router.get('/stats', getStats);
router.get('/', getLeaderboard);

export default router;
