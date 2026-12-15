/**
 * Achievement Mongoose Model
 * Stores unlocked achievement badges per student with unlock timestamps.
 */
import mongoose from 'mongoose';
import { ACHIEVEMENTS } from '../config/xpConfig.js';

const achievementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Achievement must belong to a user']
    },
    achievementType: {
      type: String,
      required: [true, 'Achievement type is required'],
      enum: {
        values: ACHIEVEMENTS.map((a) => a.type),
        message: '{VALUE} is not a valid achievement type'
      }
    },
    unlockedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

achievementSchema.index({ userId: 1, achievementType: 1 }, { unique: true });

export const Achievement = mongoose.model('Achievement', achievementSchema);
export default Achievement;
