import { model, Schema, Types } from 'mongoose';

export interface IGradeRevision {
  _id: Types.ObjectId;
  attemptId: Types.ObjectId;
  questionId?: Types.ObjectId;
  oldValue: number; // Points in hundredths
  newValue: number; // Points in hundredths
  authorId: Types.ObjectId;
  reason: string;
  appealId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const GradeRevisionSchema = new Schema<IGradeRevision>(
  {
    attemptId: {
      type: Types.ObjectId,
      ref: 'Attempt',
      required: true,
    },
    questionId: {
      type: Types.ObjectId,
      ref: 'Question',
    },
    oldValue: {
      type: Number,
      required: true,
      min: 0,
    },
    newValue: {
      type: Number,
      required: true,
      min: 0,
    },
    authorId: {
      type: Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    appealId: {
      type: Types.ObjectId,
      ref: 'Appeal',
    },
  },
  { timestamps: true },
);

// Append-only audit index (schema.md: {attemptId:1, createdAt:1})
GradeRevisionSchema.index({ attemptId: 1, createdAt: 1 });

export const GradeRevision = model<IGradeRevision>('GradeRevision', GradeRevisionSchema);
