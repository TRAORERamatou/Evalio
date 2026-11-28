import { createHash } from 'node:crypto';
import mongoose from 'mongoose';

/** Identifiant stable : la même clé donne toujours le même ObjectId (relance sans doublons). */
export const id = (key: string) =>
  new mongoose.Types.ObjectId(createHash('sha256').update(`evalio:${key}`).digest('hex').slice(0, 24));

const NOW = new Date();
/** Date relative à maintenant, en minutes (négatif = passé). */
export const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
export const DAY = 24 * 60;

export const userId = (key: string) => id(`user:${key}`);
export const courseId = (key: string) => id(`course:${key}`);
export const quizId = (key: string) => id(`quiz:${key}`);
