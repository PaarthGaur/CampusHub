import { Router } from 'express';
import {
  getDiscussions,
  getDiscussion,
  createDiscussion,
  updateDiscussion,
  deleteDiscussion,
  toggleVoteDiscussion,
  toggleBookmarkDiscussion,
  getSavedDiscussions,
  reportDiscussion,
  getCommunityStats
} from '../controllers/discussionController.js';
import {
  createReply,
  updateReply,
  deleteReply,
  toggleVoteReply
} from '../controllers/replyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';

const router = Router();

// Middleware: optionally attach user if valid JWT is present
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    try {
      const decoded = await verifyToken(token);
      const currentUser = await User.findById(decoded.id);
      if (currentUser && currentUser.isActive) {
        req.user = currentUser;
      }
    } catch {
      // Ignore token errors for optional routes
    }
  }
  next();
};

// Public Metadata
router.get('/meta/stats', getCommunityStats);

// Saved Discussions (Protected)
router.get('/saved', protect, getSavedDiscussions);

// Root Discussion Feed (Optional auth to handle ?filter=my / ?filter=saved)
router.route('/')
  .get(optionalAuth, getDiscussions)
  .post(protect, createDiscussion);

// Individual Discussion
router.route('/:id')
  .get(optionalAuth, getDiscussion)
  .put(protect, updateDiscussion)
  .delete(protect, deleteDiscussion);

// Voting, Bookmarking, and Reporting
router.post('/:id/vote', protect, toggleVoteDiscussion);
router.post('/:id/bookmark', protect, toggleBookmarkDiscussion);
router.post('/:id/report', protect, reportDiscussion);

// Replies
router.post('/:id/replies', protect, createReply);
router.route('/:id/replies/:replyId')
  .put(protect, updateReply)
  .delete(protect, deleteReply);
router.post('/:id/replies/:replyId/vote', protect, toggleVoteReply);

export default router;
