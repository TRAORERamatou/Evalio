import { model, Schema, Types } from 'mongoose';

export interface IEnrollment {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  studentId: Types.ObjectId;
  status: 'active' | 'removed';
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EnrollmentSchema = new Schema<IEnrollment>(
  {
    courseId: { type: Types.ObjectId, ref: 'Course', required: true },
    studentId: { type: Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['active', 'removed'], required: true, default: 'active' },
    joinedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

EnrollmentSchema.index({ courseId: 1, studentId: 1 }, { unique: true });
EnrollmentSchema.index({ studentId: 1, status: 1 });

export const Enrollment = model<IEnrollment>('Enrollment', EnrollmentSchema);
