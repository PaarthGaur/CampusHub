import mongoose from 'mongoose';

const discussionReportSchema = new mongoose.Schema(
  {
    discussion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discussion',
      required: [true, 'Report must be linked to a discussion'],
      index: true
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Report must have a reporting user']
    },
    reason: {
      type: String,
      required: [true, 'Please provide a reason for the report'],
      enum: {
        values: [
          'Spam',
          'Inappropriate content',
          'Irrelevant discussion',
          'Harassment',
          'Misleading information',
          'Other'
        ],
        message: '{VALUE} is not a valid report reason'
      }
    },
    details: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'dismissed', 'resolved'],
      default: 'pending'
    }
  },
  {
    timestamps: true
  }
);

discussionReportSchema.index({ discussion: 1, reportedBy: 1 }, { unique: true });

export const DiscussionReport = mongoose.model('DiscussionReport', discussionReportSchema);
export default DiscussionReport;
