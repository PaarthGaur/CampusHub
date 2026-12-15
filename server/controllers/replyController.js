import { Discussion } from '../models/Discussion.js';
import { Reply } from '../models/Reply.js';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';

/**
 * Post a new reply to a discussion
 * POST /api/v1/discussions/:id/replies (Protected)
 */
export const createReply = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { content, parentReply } = req.body;

  if (!content || typeof content !== 'string' || content.trim().length < 2) {
    return next(new AppError('Reply content must be at least 2 characters long.', 400));
  }

  const discussion = await Discussion.findById(id);
  if (!discussion) {
    return next(new AppError('No discussion found with that ID.', 404));
  }

  if (discussion.isClosed) {
    return next(new AppError('This discussion has been closed for replies.', 400));
  }

  let validParent = null;
  if (parentReply) {
    const parent = await Reply.findOne({ _id: parentReply, discussion: id });
    if (parent) {
      validParent = parent._id;
    }
  }

  const reply = await Reply.create({
    discussion: id,
    author: req.user._id,
    content: content.trim(),
    parentReply: validParent
  });

  // Increment reply count on discussion
  discussion.replyCount = (discussion.replyCount || 0) + 1;
  await discussion.save({ validateBeforeSave: false });

  const populatedReply = await reply.populate({
    path: 'author',
    select: 'name username department semester avatar role'
  });

  res.status(201).json({
    status: 'success',
    data: { reply: populatedReply }
  });
});

/**
 * Update an existing reply
 * PUT /api/v1/discussions/:id/replies/:replyId (Protected - Author or Admin)
 */
export const updateReply = catchAsync(async (req, res, next) => {
  const { id, replyId } = req.params;
  const { content } = req.body;

  if (!content || typeof content !== 'string' || content.trim().length < 2) {
    return next(new AppError('Reply content must be at least 2 characters long.', 400));
  }

  const reply = await Reply.findOne({ _id: replyId, discussion: id });
  if (!reply) {
    return next(new AppError('Reply not found.', 404));
  }

  if (String(reply.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to edit this reply.', 403));
  }

  reply.content = content.trim();
  await reply.save();

  const populatedReply = await reply.populate({
    path: 'author',
    select: 'name username department semester avatar role'
  });

  res.status(200).json({
    status: 'success',
    data: { reply: populatedReply }
  });
});

/**
 * Delete a reply
 * DELETE /api/v1/discussions/:id/replies/:replyId (Protected - Author or Admin)
 */
export const deleteReply = catchAsync(async (req, res, next) => {
  const { id, replyId } = req.params;

  const reply = await Reply.findOne({ _id: replyId, discussion: id });
  if (!reply) {
    return next(new AppError('Reply not found.', 404));
  }

  if (String(reply.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to delete this reply.', 403));
  }

  await Reply.findByIdAndDelete(replyId);

  // Decrement reply count on discussion
  await Discussion.findByIdAndUpdate(id, { $inc: { replyCount: -1 } });

  res.status(204).json({
    status: 'success',
    data: null
  });
});

/**
 * Upvote or remove upvote on a reply
 * POST /api/v1/discussions/:id/replies/:replyId/vote (Protected)
 */
export const toggleVoteReply = catchAsync(async (req, res, next) => {
  const { id, replyId } = req.params;
  const userId = req.user._id;

  const reply = await Reply.findOne({ _id: replyId, discussion: id });
  if (!reply) {
    return next(new AppError('Reply not found.', 404));
  }

  const alreadyUpvoted = reply.upvotes.some(uid => String(uid) === String(userId));

  if (alreadyUpvoted) {
    reply.upvotes = reply.upvotes.filter(uid => String(uid) !== String(userId));
  } else {
    reply.upvotes.push(userId);
  }

  await reply.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    data: {
      upvoted: !alreadyUpvoted,
      upvoteCount: reply.upvotes.length
    }
  });
});
