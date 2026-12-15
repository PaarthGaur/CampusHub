import { Router } from 'express';
import { awardXPController } from '../controllers/leaderboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { checkDbConnection } from '../middleware/dbCheck.js';

const router = Router();

router.use(protect);
router.use(checkDbConnection);
router.post('/award', awardXPController);

export default router;
