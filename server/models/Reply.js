import mongoose from 'mongoose';

const replySchema = new mongoose.Schema(
  {
    discussion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discussion',
      required: [true, 'Reply must belong to a discussion'],
      index: true
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reply must have an author']
    },
    content: {
      type: String,
      required: [true, 'Reply content is required'],
      trim: true,
      minlength: [2, 'Reply must be at least 2 characters long']
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    parentReply: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reply',
      default: null
    },
    isSolution: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

replySchema.virtual('upvoteCount').get(function () {
  return Array.isArray(this.upvotes) ? this.upvotes.length : 0;
});

replySchema.index({ discussion: 1, createdAt: 1 });
replySchema.index({ author: 1, createdAt: -1 });

export const Reply = mongoose.model('Reply', replySchema);
export default Reply;
