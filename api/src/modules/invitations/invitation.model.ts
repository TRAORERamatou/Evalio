import { model, Schema, Types } from 'mongoose';

export interface IInvitation {
  _id: Types.ObjectId;
  email: string;
  role: 'teacher' | 'admin';
  token: string;
  expiresAt: Date;
  usedAt?: Date;
  invitedBy: string;
  createdAt: Date;
  updatedAt: Date;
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
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Indexes
InvitationSchema.index({ token: 1 }, { unique: true });
InvitationSchema.index({ email: 1, role: 1 });

InvitationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    const plain = ret as unknown as Record<string, unknown>;
    plain.id = String(plain._id);
    delete plain._id;
    delete plain.__v;
    return plain;
  },
});

export const Invitation = model<IInvitation>('Invitation', InvitationSchema);
export default Invitation;
