import mongoose from 'mongoose';

const discussionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Discussion title is required'],
      trim: true,
      minlength: [5, 'Discussion title must be at least 5 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    content: {
      type: String,
      required: [true, 'Discussion content is required'],
      trim: true,
      minlength: [10, 'Discussion content must be at least 10 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Discussion must have an author']
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null
    },
    category: {
      type: String,
      enum: {
        values: [
          'Academic Doubts',
          'Programming Help',
          'Assignment Help',
          'Exam Preparation',
          'Project Discussion',
          'Career Guidance',
          'General Discussion'
        ],
        message: '{VALUE} is not a valid category'
      },
      default: 'General Discussion'
    },
    semester: {
      type: Number,
      min: [1, 'Semester must be between 1 and 8'],
      max: [8, 'Semester must be between 1 and 8'],
      default: 4
    },
    tags: [
      {
        type: String,
        trim: true
      }
    ],
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    downvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    bookmarkedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    replyCount: {
      type: Number,
      default: 0
    },
    views: {
      type: Number,
      default: 0
    },
    isPinned: {
      type: Boolean,
      default: false
    },
    isClosed: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ['active', 'reported', 'hidden'],
      default: 'active'
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

discussionSchema.virtual('voteCount').get(function () {
  const up = Array.isArray(this.upvotes) ? this.upvotes.length : 0;
  const down = Array.isArray(this.downvotes) ? this.downvotes.length : 0;
  return up - down;
});

// Indexes for high performance querying, filtering, and text search
discussionSchema.index({ category: 1, createdAt: -1 });
discussionSchema.index({ subject: 1, createdAt: -1 });
discussionSchema.index({ author: 1, createdAt: -1 });
discussionSchema.index({ title: 'text', content: 'text', tags: 'text' });

export const Discussion = mongoose.model('Discussion', discussionSchema);
export default Discussion;
