import { Schema, Document } from 'mongoose';

export interface IInvitation {
  email: string;
  role: 'teacher' | 'admin';
  token: string;
  expiresAt: Date;
  usedAt?: Date;
  invitedBy: string;
  createdAt: Date;
}

const InvitationSchema: Schema<IInvitation> = new Schema(
  {
    email: { type: String, required: true, lowercase: true },
    role: { type: String, enum: ['teacher', 'admin'], required: true },
    token: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
    invitedBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Indexes
InvitationSchema.index({ token: 1 }, { unique: true });
InvitationSchema.index({ email: 1, role: 1 });

InvitationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Invitation = {} as any;
export default Invitation;
