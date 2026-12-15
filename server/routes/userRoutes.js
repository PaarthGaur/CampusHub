import { Router } from 'express';
import { getStudentPublicProfile } from '../controllers/leaderboardController.js';
import { checkDbConnection } from '../middleware/dbCheck.js';

const router = Router();

router.use(checkDbConnection);
router.get('/:id/profile', getStudentPublicProfile);

export default router;
