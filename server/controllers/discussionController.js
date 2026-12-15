import { Discussion } from '../models/Discussion.js';
import { Reply } from '../models/Reply.js';
import { Subject } from '../models/Subject.js';
import { DiscussionReport } from '../models/DiscussionReport.js';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';
import { awardXP } from '../services/xpService.js';

/**
 * Get all discussions with filters, search, sorting, and pagination
 * GET /api/v1/discussions (Public / Optional Auth for my/saved)
 */
export const getDiscussions = catchAsync(async (req, res, next) => {
  const queryObj = { status: { $ne: 'hidden' } };

  // Category Filter
  if (req.query.category && req.query.category !== 'All') {
    queryObj.category = req.query.category;
  }

  // Subject Filter
  if (req.query.subject && req.query.subject !== 'all') {
    queryObj.subject = req.query.subject;
  }

  // Semester Filter
  if (req.query.semester && req.query.semester !== 'all') {
    queryObj.semester = Number(req.query.semester);
  }

  // Author / My Discussions Filter
  if (req.query.filter === 'my') {
    if (!req.user) {
      return next(new AppError('You must be logged in to view your discussions.', 401));
    }
    queryObj.author = req.user._id;
  }

  // Saved Discussions Filter
  if (req.query.filter === 'saved') {
    if (!req.user) {
      return next(new AppError('You must be logged in to view your saved discussions.', 401));
    }
    queryObj.bookmarkedBy = req.user._id;
  }

  // Unanswered Filter
  if (req.query.filter === 'unanswered') {
    queryObj.replyCount = 0;
  }

  // Search by keyword (title, content, or tags)
  if (req.query.search && req.query.search.trim()) {
    const cleanSearch = String(req.query.search)
      .slice(0, 100)
      .replace(/[^a-zA-Z0-9 ]/g, char => '\\' + char);
    queryObj.$or = [
      { title: { $regex: cleanSearch, $options: 'i' } },
      { content: { $regex: cleanSearch, $options: 'i' } },
      { tags: { $in: [new RegExp(cleanSearch, 'i')] } }
    ];
  }

  // Specific Tag Filter
  if (req.query.tag && req.query.tag.trim()) {
    queryObj.tags = { $in: [new RegExp('^' + req.query.tag.trim() + '$', 'i')] };
  }

  // Pagination
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  // Sorting
  let sortOption = { isPinned: -1, createdAt: -1 };
  if (req.query.sort === 'popular' || req.query.sort === 'most_upvoted') {
    sortOption = { isPinned: -1, upvotes: -1, createdAt: -1 };
  } else if (req.query.sort === 'most_replied') {
    sortOption = { isPinned: -1, replyCount: -1, createdAt: -1 };
  } else if (req.query.sort === 'trending' || req.query.filter === 'trending') {
    sortOption = { isPinned: -1, replyCount: -1, upvotes: -1, createdAt: -1 };
  } else if (req.query.sort === 'oldest') {
    sortOption = { isPinned: -1, createdAt: 1 };
  }

  const discussions = await Discussion.find(queryObj)
    .populate('author', 'name username department semester avatar role')
    .populate('subject', 'name code department color')
    .sort(sortOption)
    .skip(skip)
    .limit(limit);

  const total = await Discussion.countDocuments(queryObj);

  res.status(200).json({
    status: 'success',
    results: discussions.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    data: { discussions }
  });
});

/**
 * Get single discussion with replies and increment view count
 * GET /api/v1/discussions/:id
 */
export const getDiscussion = catchAsync(async (req, res, next) => {
  const discussion = await Discussion.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { returnDocument: 'after' }
  )
    .populate('author', 'name username department semester avatar role')
    .populate('subject', 'name code department color');

  if (!discussion || discussion.status === 'hidden') {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  // Fetch all replies belonging to this discussion
  const replies = await Reply.find({ discussion: req.params.id })
    .populate('author', 'name username department semester avatar role')
    .sort('createdAt');

  res.status(200).json({
    status: 'success',
    data: {
      discussion,
      replies
    }
  });
});

/**
 * Create a new discussion
 * POST /api/v1/discussions (Protected)
 */
export const createDiscussion = catchAsync(async (req, res, next) => {
  const { title, content, subject, category, semester, tags } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length < 5) {
    return next(new AppError('Title must be at least 5 characters long.', 400));
  }

  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return next(new AppError('Content must be at least 10 characters long.', 400));
  }

  let validSubject = null;
  if (subject && subject !== 'none') {
    const subExists = await Subject.findById(subject);
    if (!subExists) {
      return next(new AppError('Selected subject does not exist.', 404));
    }
    validSubject = subExists._id;
  }

  // Parse tags
  let parsedTags = [];
  if (Array.isArray(tags)) {
    parsedTags = tags.map(t => String(t).trim().replace(/^#/, '')).filter(Boolean);
  } else if (typeof tags === 'string') {
    parsedTags = tags
      .split(',')
      .map(t => t.trim().replace(/^#/, ''))
      .filter(Boolean);
  }

  const newDiscussion = await Discussion.create({
    title: title.trim(),
    content: content.trim(),
    author: req.user._id,
    subject: validSubject,
    category: category || 'General Discussion',
    semester: Number(semester) || req.user.semester || 4,
    tags: parsedTags
  });

  const populated = await newDiscussion.populate([
    { path: 'author', select: 'name username department semester avatar role' },
    { path: 'subject', select: 'name code department color' }
  ]);

  res.status(201).json({
    status: 'success',
    data: { discussion: populated }
  });
});

/**
 * Update an existing discussion
 * PUT /api/v1/discussions/:id (Protected - Author or Admin)
 */
export const updateDiscussion = catchAsync(async (req, res, next) => {
  const discussion = await Discussion.findById(req.params.id);

  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  if (String(discussion.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to edit this discussion.', 403));
  }

  const { title, content, subject, category, semester, tags, isClosed } = req.body;

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length < 5) {
      return next(new AppError('Title must be at least 5 characters long.', 400));
    }
    discussion.title = title.trim();
  }

  if (content !== undefined) {
    if (typeof content !== 'string' || content.trim().length < 10) {
      return next(new AppError('Content must be at least 10 characters long.', 400));
    }
    discussion.content = content.trim();
  }

  if (category !== undefined) discussion.category = category;
  if (semester !== undefined) discussion.semester = Number(semester) || discussion.semester;
  if (isClosed !== undefined) discussion.isClosed = Boolean(isClosed);

  if (subject !== undefined) {
    if (subject && subject !== 'none') {
      const subExists = await Subject.findById(subject);
      discussion.subject = subExists ? subExists._id : null;
    } else {
      discussion.subject = null;
    }
  }

  if (tags !== undefined) {
    if (Array.isArray(tags)) {
      discussion.tags = tags.map(t => String(t).trim().replace(/^#/, '')).filter(Boolean);
    } else if (typeof tags === 'string') {
      discussion.tags = tags
        .split(',')
        .map(t => t.trim().replace(/^#/, ''))
        .filter(Boolean);
    }
  }

  await discussion.save();

  const populated = await discussion.populate([
    { path: 'author', select: 'name username department semester avatar role' },
    { path: 'subject', select: 'name code department color' }
  ]);

  res.status(200).json({
    status: 'success',
    data: { discussion: populated }
  });
});

/**
 * Delete a discussion
 * DELETE /api/v1/discussions/:id (Protected - Author or Admin)
 */
export const deleteDiscussion = catchAsync(async (req, res, next) => {
  const discussion = await Discussion.findById(req.params.id);

  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  if (String(discussion.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to delete this discussion.', 403));
  }

  await Discussion.findByIdAndDelete(req.params.id);
  // Clean up associated replies and reports
  await Reply.deleteMany({ discussion: req.params.id });
  await DiscussionReport.deleteMany({ discussion: req.params.id });

  res.status(204).json({
    status: 'success',
    data: null
  });
});

/**
 * Toggle upvote on discussion
 * POST /api/v1/discussions/:id/vote (Protected)
 */
export const toggleVoteDiscussion = catchAsync(async (req, res, next) => {
  const discussion = await Discussion.findById(req.params.id);

  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  const userId = req.user._id;
  const alreadyUpvoted = discussion.upvotes.some(id => String(id) === String(userId));
  const alreadyDownvoted = discussion.downvotes.some(id => String(id) === String(userId));

  const requestedVote = req.body.value === -1 ? -1 : 1;

  if (requestedVote === 1) {
    if (alreadyUpvoted) {
      // Remove upvote
      discussion.upvotes = discussion.upvotes.filter(id => String(id) !== String(userId));
    } else {
      // Add upvote & remove downvote if any
      discussion.upvotes.push(userId);
      if (alreadyDownvoted) {
        discussion.downvotes = discussion.downvotes.filter(id => String(id) !== String(userId));
      }
    }
  } else if (requestedVote === -1) {
    if (alreadyDownvoted) {
      // Remove downvote
      discussion.downvotes = discussion.downvotes.filter(id => String(id) !== String(userId));
    } else {
      // Add downvote & remove upvote if any
      discussion.downvotes.push(userId);
      if (alreadyUpvoted) {
        discussion.upvotes = discussion.upvotes.filter(id => String(id) !== String(userId));
      }
    }
  }

  await discussion.save({ validateBeforeSave: false });

  const isNowUpvoted = discussion.upvotes.some(id => String(id) === String(userId));
  const isNowDownvoted = discussion.downvotes.some(id => String(id) === String(userId));
  const voteCount = discussion.upvotes.length - discussion.downvotes.length;

  if (isNowUpvoted && String(discussion.author) !== String(userId)) {
    try {
      await awardXP({
        userId: discussion.author,
        actionType: 'RESOURCE_UPVOTE',
        referenceId: `discussion-upvote:${discussion._id}:${userId}`,
        description: `Helpful upvote on discussion "${discussion.title}"`,
        activityWeight: 1
      });
    } catch {
      // Non-blocking
    }
  }

  res.status(200).json({
    status: 'success',
    data: {
      upvoted: isNowUpvoted,
      downvoted: isNowDownvoted,
      voteCount,
      totalUpvotes: discussion.upvotes.length
    }
  });
});

/**
 * Toggle bookmark on discussion
 * POST /api/v1/discussions/:id/bookmark (Protected)
 */
export const toggleBookmarkDiscussion = catchAsync(async (req, res, next) => {
  const discussion = await Discussion.findById(req.params.id);

  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  const userId = req.user._id;
  const isBookmarked = discussion.bookmarkedBy.some(id => String(id) === String(userId));

  if (isBookmarked) {
    discussion.bookmarkedBy = discussion.bookmarkedBy.filter(id => String(id) !== String(userId));
  } else {
    discussion.bookmarkedBy.push(userId);
  }

  await discussion.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    bookmarked: !isBookmarked,
    message: isBookmarked ? 'Bookmark removed.' : 'Discussion saved to your bookmarks.'
  });
});

/**
 * Get all saved discussions for current user
 * GET /api/v1/discussions/saved (Protected)
 */
export const getSavedDiscussions = catchAsync(async (req, res) => {
  const discussions = await Discussion.find({
    bookmarkedBy: req.user._id,
    status: { $ne: 'hidden' }
  })
    .populate('author', 'name username department semester avatar role')
    .populate('subject', 'name code department color')
    .sort('-createdAt');

  res.status(200).json({
    status: 'success',
    results: discussions.length,
    data: { discussions }
  });
});

/**
 * Report a discussion for moderation
 * POST /api/v1/discussions/:id/report (Protected)
 */
export const reportDiscussion = catchAsync(async (req, res, next) => {
  const { reason, details } = req.body;

  if (!reason) {
    return next(new AppError('Please select a reason for reporting this discussion.', 400));
  }

  const discussion = await Discussion.findById(req.params.id);
  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  // Check for duplicate report
  const existingReport = await DiscussionReport.findOne({
    discussion: req.params.id,
    reportedBy: req.user._id
  });

  if (existingReport) {
    return res.status(200).json({
      status: 'success',
      message: 'You have already reported this discussion. Our moderation team is reviewing it.'
    });
  }

  await DiscussionReport.create({
    discussion: req.params.id,
    reportedBy: req.user._id,
    reason,
    details: details ? String(details).trim().slice(0, 500) : ''
  });

  // Automatically mark status as reported if multiple reports exist
  const totalReports = await DiscussionReport.countDocuments({ discussion: req.params.id });
  if (totalReports >= 3 && discussion.status === 'active') {
    discussion.status = 'reported';
    await discussion.save({ validateBeforeSave: false });
  }

  res.status(201).json({
    status: 'success',
    message: 'Thank you for reporting. Our moderation team has been notified.'
  });
});

/**
 * Community stats & insights metadata
 * GET /api/v1/discussions/meta/stats
 */
export const getCommunityStats = catchAsync(async (req, res) => {
  const totalDiscussions = await Discussion.countDocuments({ status: { $ne: 'hidden' } });
  const totalReplies = await Reply.countDocuments();

  // Top trending discussions
  const trendingDiscussions = await Discussion.find({ status: { $ne: 'hidden' } })
    .select('title replyCount upvotes createdAt category')
    .populate('subject', 'code')
    .sort('-replyCount -upvotes -createdAt')
    .limit(4);

  // Top contributors
  const authorAggregation = await Discussion.aggregate([
    { $match: { status: { $ne: 'hidden' } } },
    { $group: { _id: '$author', count: { $sum: 1 }, totalUpvotes: { $sum: { $size: '$upvotes' } } } },
    { $sort: { count: -1, totalUpvotes: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 1,
        count: 1,
        totalUpvotes: 1,
        name: '$user.name',
        username: '$user.username',
        department: '$user.department',
        avatar: '$user.avatar',
        semester: '$user.semester'
      }
    }
  ]);

  // Top tags
  const tagsAggregation = await Discussion.aggregate([
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 }
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      totalDiscussions,
      totalReplies,
      trendingDiscussions,
      topContributors: authorAggregation,
      topTags: tagsAggregation.map(t => ({ name: t._id, count: t.count }))
    }
  });
});
