import { model, Schema, Types } from 'mongoose';

/**
 * Refresh-token session, as described in docs/05-database-schema.md.
 * The raw refresh token never reaches the database: only its SHA-256 hash.
 */
export interface ISession {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  familyId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISession>(
  {
    userId: { type: Types.ObjectId, ref: 'User', required: true },
    familyId: { type: String, required: true },
    refreshTokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    replacedBy: { type: String, default: null },
  },
  { timestamps: true },
);

// Indexes from docs/05-database-schema.md.
SessionSchema.index({ refreshTokenHash: 1 }, { unique: true });
SessionSchema.index({ userId: 1 });
SessionSchema.index({ familyId: 1 });
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = model<ISession>('Session', SessionSchema);
