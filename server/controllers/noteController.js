import { Subject } from '../models/Subject.js';
import { Note } from '../models/Note.js';
import { Bookmark } from '../models/Bookmark.js';
import { Resource } from '../models/Resource.js';
import { resolveFromRoot } from '../utils/pathHelper.js';
import { unlink } from 'fs/promises';
import AppError from '../utils/appError.js';
import catchAsync from '../utils/catchAsync.js';
import { awardXP } from '../services/xpService.js';

/**
 * Get all notes with filters and populated references
 * GET /api/v1/notes
 */
export const getAllNotes = catchAsync(async (req, res) => {
  const accessFilter = req.user
    ? { $or: [{ isPublic: true }, { author: req.user._id }] }
    : { isPublic: true };
  const queryObj = { $and: [accessFilter] };

  if (req.query.subject) queryObj.subject = req.query.subject;
  if (req.query.author) queryObj.author = req.query.author;
  if (req.query.unit) queryObj.unit = Number(req.query.unit);

  if (req.query.search) {
    const sanitizedSearch = String(req.query.search).slice(0, 100).replace(/[^a-zA-Z0-9 ]/g, char => String.fromCharCode(92) + char);
    queryObj.$or = [
      { title: { $regex: sanitizedSearch, $options: 'i' } },
      { description: { $regex: sanitizedSearch, $options: 'i' } },
      { tags: { $in: [new RegExp(sanitizedSearch, 'i')] } }
    ];
  }

  // Pagination
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const notes = await Note.find(queryObj)
    .populate('author', 'name email role avatar department')
    .populate('subject', 'name code department semester color')
    .sort(req.query.sort || '-createdAt')
    .skip(skip)
    .limit(limit);

  const total = await Note.countDocuments(queryObj);

  res.status(200).json({
    status: 'success',
    results: notes.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    data: { notes }
  });
});

/**
 * Get single note by ID with populated author and subject
 * GET /api/v1/notes/:id
 */
export const getNote = catchAsync(async (req, res, next) => {
  const accessFilter = req.user
    ? { $or: [{ isPublic: true }, { author: req.user._id }] }
    : { isPublic: true };
  const query = { _id: req.params.id, ...accessFilter };

  const note = await Note.findOne(query)
    .populate('author', 'name email role avatar department')
    .populate('subject', 'name code department semester credits color');

  if (!note) {
    return next(new AppError('No note found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { note }
  });
});

async function awardNoteUploadXP(newNote, userId) {
  if (!newNote.isPublic) return null;
  try {
    const actionMap = {
      question_paper: 'QUESTION_PAPER_UPLOAD',
      resource: 'RESOURCE_UPLOAD',
      note: 'NOTE_UPLOAD'
    };
    const actionType = actionMap[newNote.materialType] || 'NOTE_UPLOAD';
    return await awardXP({
      userId,
      actionType,
      referenceId: `note:${newNote._id}`,
      description: `Published study note: ${newNote.title}`,
      activityWeight: 2
    });
  } catch {
    return null;
  }
}

/**
 * Create a new study note
 * POST /api/v1/notes (Protected)
 */
export const createNote = catchAsync(async (req, res, next) => {
  // Automatically assign logged-in user as the author
  req.body = Object.fromEntries(['title','description','subject','unit','tags','isPublic','materialType'].filter(k => req.body[k] !== undefined).map(k => [k,req.body[k]]));
  req.body.author = req.user._id;

  if (!(await Subject.exists({_id:req.body.subject}))) return next(new AppError('Subject not found.',404));
  const newNote = await Note.create(req.body);
  const xpAward = await awardNoteUploadXP(newNote, req.user._id);

  const populated = await newNote.populate([
    { path: 'author', select: 'name email role avatar' },
    { path: 'subject', select: 'name code department' }
  ]);

  res.status(201).json({
    status: 'success',
    data: { note: populated, xpAward }
  });
});

/**
 * Create a new study note with attached document file (Multer)
 * POST /api/v1/notes/with-file (Protected)
 */
export const createNoteWithFile = catchAsync(async (req, res, next) => {
  req.body = Object.fromEntries(['title','description','subject','unit','tags','isPublic','materialType'].filter(k => req.body[k] !== undefined).map(k => [k,req.body[k]]));
  req.body.author = req.user._id;

  if (req.file) {
    req.body.fileName = req.file.filename;
    req.body.fileUrl = `/api/v1/resources/download/${req.file.filename}`;
    req.body.fileSize = req.file.size;
    req.body.fileType = req.file.mimetype.split('/')[1] || 'pdf';
  }

  // Parse tags if sent as JSON string or comma-separated in form-data
  if (typeof req.body.tags === 'string') {
    try {
      req.body.tags = JSON.parse(req.body.tags);
    } catch {
      req.body.tags = req.body.tags.split(',').map((t) => t.trim());
    }
  }

  if (!(await Subject.exists({_id:req.body.subject}))) return next(new AppError('Subject not found.',404));
  const newNote = await Note.create(req.body);
  const xpAward = await awardNoteUploadXP(newNote, req.user._id);

  const populated = await newNote.populate([
    { path: 'author', select: 'name email role avatar' },
    { path: 'subject', select: 'name code department' }
  ]);

  res.status(201).json({
    status: 'success',
    data: { note: populated, xpAward }
  });
});

/**
 * Update an existing note
 * PATCH /api/v1/notes/:id (Protected - Author or Admin)
 */
export const updateNote = catchAsync(async (req, res, next) => {
  const note = await Note.findById(req.params.id);

  if (!note) {
    return next(new AppError('No note found with that ID', 404));
  }

  // Verify ownership: only author or admin can update
  const authorId = note.author?._id ? String(note.author._id) : (note.author ? String(note.author) : null);
  if (authorId !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to edit this note.', 403));
  }

  const updatedNote = await Note.findByIdAndUpdate(req.params.id, Object.fromEntries(['title','description','unit','tags','isPublic'].filter(k => req.body[k] !== undefined).map(k => [k,req.body[k]])), {
    new: true,
    runValidators: true
  }).populate([
    { path: 'author', select: 'name email role' },
    { path: 'subject', select: 'name code' }
  ]);

  res.status(200).json({
    status: 'success',
    data: { note: updatedNote }
  });
});

/**
 * Delete a note
 * DELETE /api/v1/notes/:id (Protected - Author or Admin)
 */
export const deleteNote = catchAsync(async (req, res, next) => {
  const note = await Note.findById(req.params.id);

  if (!note) {
    return next(new AppError('No note found with that ID', 404));
  }

  const authorId = note.author?._id ? String(note.author._id) : (note.author ? String(note.author) : null);
  if (authorId !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to delete this note.', 403));
  }

  await Note.findByIdAndDelete(req.params.id);
  await Bookmark.deleteMany({ note: note._id });

  if (note.fileName) {
    await Resource.deleteOne({ fileName: note.fileName }).catch(() => {});
    const filePath = resolveFromRoot('uploads', note.fileName);
    await unlink(filePath).catch(() => {});
  }

  res.status(204).json({
    status: 'success',
    data: null
  });
});

/**
 * Toggle like for a note
 * POST /api/v1/notes/:id/like (Protected)
 */
export const toggleLike = catchAsync(async (req, res, next) => {
  const note = await Note.findById(req.params.id);

  if (!note) {
    return next(new AppError('No note found with that ID', 404));
  }

  const authorId = note.author?._id ? String(note.author._id) : (note.author ? String(note.author) : null);
  if (!note.isPublic && authorId !== String(req.user._id)) {
    return next(new AppError('No note found with that ID', 404));
  }

  const userId = req.user._id;
  const alreadyLiked = note.likes.some((id) => id.toString() === userId.toString());

  if (alreadyLiked) {
    // Remove like
    note.likes = note.likes.filter((id) => id.toString() !== userId.toString());
  } else {
    // Add like
    note.likes.push(userId);
  }

  await note.save();

  if (!alreadyLiked && String(note.author) !== String(userId)) {
    try {
      await awardXP({
        userId: note.author,
        actionType: 'RESOURCE_UPVOTE',
        referenceId: `note-like:${note._id}:${userId}`,
        description: `Upvote received on "${note.title}"`,
        activityWeight: 1
      });
    } catch {
      // Non-blocking
    }
  }

  res.status(200).json({
    status: 'success',
    likesCount: note.likes.length,
    isLiked: !alreadyLiked,
    data: {
      liked: !alreadyLiked,
      totalLikes: note.likes.length
    }
  });
});
