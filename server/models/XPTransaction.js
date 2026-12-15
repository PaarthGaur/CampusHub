/**
 * XPTransaction Mongoose Model
 * Immutable ledger of every validated XP award to prevent duplicate rewards
 * and support accurate time-windowed leaderboard calculations.
 */
import mongoose from 'mongoose';
import { XP_ACTIONS } from '../config/xpConfig.js';

const xpTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'XP transaction must belong to a user']
    },
    actionType: {
      type: String,
      required: [true, 'XP actionType is required'],
      enum: {
        values: Object.keys(XP_ACTIONS),
        message: '{VALUE} is not a valid XP actionType'
      }
    },
    points: {
      type: Number,
      required: [true, 'XP points are required'],
      min: [1, 'XP points must be positive']
    },
    referenceId: {
      type: String,
      required: [true, 'Reference ID is required for idempotency'],
      trim: true,
      maxlength: [160, 'Reference ID cannot exceed 160 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, 'Description cannot exceed 240 characters'],
      default: ''
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate XP rewards for the same user, action, and target reference
xpTransactionSchema.index({ userId: 1, actionType: 1, referenceId: 1 }, { unique: true });
// Optimize time-period aggregations (Today, This Week, This Month)
xpTransactionSchema.index({ createdAt: -1, userId: 1 });
xpTransactionSchema.index({ userId: 1, createdAt: -1 });

export const XPTransaction = mongoose.model('XPTransaction', xpTransactionSchema);
export default XPTransaction;
