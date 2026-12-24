const Note = require('../models/Note');
const { validateOptionalDate, buildDateRangeFilter } = require('../utils/dateUtils');

const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 10000;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

/**
 * Validate note input fields.
 * Returns an error message when the input is invalid, or null when it is valid.
 */
const validateNoteInput = (title, content) => {
  if (typeof title !== 'string' || title.trim() === '') {
    return 'Title is required';
  }

  if (title.trim().length > MAX_TITLE_LENGTH) {
    return `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }

  if (typeof content !== 'string' || content.trim() === '') {
    return 'Content is required';
  }

  if (content.trim().length > MAX_CONTENT_LENGTH) {
    return `Content must be ${MAX_CONTENT_LENGTH} characters or fewer`;
  }

  return null;
};

// Escape regex special characters so search text is matched literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidNoteId = (id) => typeof id === 'string' && OBJECT_ID_PATTERN.test(id);

const sendError = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, message });

// @desc    Create a new note
// @route   POST /api/notes
const createNote = async (req, res, next) => {
  try {
    const { title, content, scheduledDate } = req.body || {};
    const validationError = validateNoteInput(title, content);

    if (validationError) {
      return sendError(res, 400, validationError);
    }

    if (scheduledDate !== undefined) {
      const dateError = validateOptionalDate(scheduledDate, 'Scheduled date');
      if (dateError) {
        return sendError(res, 400, dateError);
      }
    }

    const note = await Note.create({
      title: title.trim(),
      content: content.trim(),
      scheduledDate: scheduledDate !== undefined ? scheduledDate.trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Note created successfully',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get all notes, or search notes by title using ?search=keyword
// @route   GET /api/notes
const getNotes = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const { filter: dateFilter, error: dateError } = buildDateRangeFilter(
      'scheduledDate',
      req.query.startDate,
      req.query.endDate
    );

    if (dateError) {
      return sendError(res, 400, dateError);
    }

    const filter = {
      ...(search ? { title: { $regex: escapeRegex(search), $options: 'i' } } : {}),
      ...(dateFilter || {}),
    };

    const notes = await Note.find(filter).sort({ createdAt: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      message: 'Notes retrieved successfully',
      data: notes,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get a single note by ID
// @route   GET /api/notes/:id
const getNoteById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidNoteId(id)) {
      return sendError(res, 400, 'Invalid note ID');
    }

    const note = await Note.findById(id);

    if (!note) {
      return sendError(res, 404, 'Note not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Note retrieved successfully',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update an existing note
// @route   PUT /api/notes/:id
const updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidNoteId(id)) {
      return sendError(res, 400, 'Invalid note ID');
    }

    const { title, content, scheduledDate } = req.body || {};
    const validationError = validateNoteInput(title, content);

    if (validationError) {
      return sendError(res, 400, validationError);
    }

    const updates = { title: title.trim(), content: content.trim() };

    if (scheduledDate !== undefined) {
      const dateError = validateOptionalDate(scheduledDate, 'Scheduled date');
      if (dateError) {
        return sendError(res, 400, dateError);
      }
      updates.scheduledDate = scheduledDate.trim();
    }

    const note = await Note.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!note) {
      return sendError(res, 404, 'Note not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a note
// @route   DELETE /api/notes/:id
const deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidNoteId(id)) {
      return sendError(res, 400, 'Invalid note ID');
    }

    const note = await Note.findByIdAndDelete(id);

    if (!note) {
      return sendError(res, 404, 'Note not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Note deleted successfully',
      data: note,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
