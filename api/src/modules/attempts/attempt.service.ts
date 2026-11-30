import { Types } from 'mongoose';
import { AppError } from '../../core/errors.js';
import { Attempt, type IAttempt, type IAttemptAnswer } from './attempt.model.js';
import { Question, type IQuestion } from '../questions/question.model.js';
import { Quiz } from '../quizzes/quiz.model.js';
import { Enrollment } from '../enrollments/enrollment.model.js';
import { assertCourseOwner } from '../grading/grading.policy.js';

/** Tolérance (ms) au-delà du deadline avant rejet d'une sauvegarde client. */
export const ANSWER_GRACE_MS = 5_000;

/** Nombre maximal de sauvegardes rejetées journalisées par tentative. */
export const MAX_REJECTED_SAVES = 50;

export interface AttemptAnswerView {
  questionId: string;
  selectedOptionIds?: string[];
  text?: string;
  clientSeq?: number;
  awarded?: number;
  comment?: string;
}

export interface AttemptQuestionView {
  id: string;
  type: 'single' | 'multiple' | 'written';
  text: string;
  points: number;
  options: Array<{ id: string; text: string }>;
}

export interface AttemptFocusView {
  mode: 'warning' | 'strict' | 'observe';
  maxExits: number;
  maxAbsenceSec: number;
}

/**
 * Vue de tentative prête pour la réponse API : identifiants en string,
 * dates ISO, focus et questions dégradées (sans réponses correctes).
 */
export interface AttemptView {
  id: string;
  status: IAttempt['status'];
  deadline: string | null;
  serverTime: number;
  startedAt: string | null;
  endedAt: string | null;
  endReason: IAttempt['endReason'] | null;
  exitCount: number;
  focus: AttemptFocusView;
  questions: AttemptQuestionView[];
  answers: AttemptAnswerView[];
}

/** Champs minimaux nécessaires au mapping en vue de tentative. */
interface AttemptQuestionLike {
  _id: Types.ObjectId;
  type: IQuestion['type'];
  text: string;
  points: number;
  correctOptionIds?: Types.ObjectId[];
  options?: Array<{ id: Types.ObjectId; text: string }>;
}

function questionToView(question: AttemptQuestionLike): AttemptQuestionView {
  return {
    id: question._id.toString(),
    type: question.type,
    text: question.text,
    points: question.points,
    options: (question.options ?? []).map((option) => ({
      id: option.id.toString(),
      text: option.text,
    })),
  };
}

/**
 * Auto-grading QCM (FR-GRD-01) : la réponse exacte est requise.
 * Retourne les points (en centièmes) alloués, ou `undefined` pour une
 * question écrite (type `written`) qui reste à corriger manuellement.
 */
export function computeAutoAwarded(
  question: { type: IQuestion['type']; points: number; correctOptionIds?: Types.ObjectId[] },
  selectedOptionIds?: Types.ObjectId[],
): number | undefined {
  if (question.type === 'written') {
    return undefined;
  }

  const correctIds = new Set((question.correctOptionIds ?? []).map((id) => String(id)));
  const selectedIds = new Set((selectedOptionIds ?? []).map((id) => String(id)));
  const selectedList = [...selectedIds];

  const isExact =
    question.type === 'single'
      ? selectedList.length === 1 && selectedList[0] !== undefined && correctIds.has(selectedList[0])
      : selectedList.length === correctIds.size && selectedList.every((id) => correctIds.has(id));

  return isExact ? question.points : 0;
}

/**
 * Démarrage d'une tentative (FR-ATT-01, FR-ATT-02) : inscription vérifiée,
 * fenêtre de quiz respectée, tentatives restantes, deadline serveur calculée.
 */
export async function startAttempt(input: {
  quizId: string;
  courseId: string;
  studentId: string;
}): Promise<AttemptView> {
  const quiz = await Quiz.findById(input.quizId);
  if (!quiz) {
    throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
  }

  const enrollment = await Enrollment.findOne({
    courseId: quiz.courseId,
    studentId: input.studentId,
    status: 'active',
  });
  if (!enrollment) {
    throw new AppError(403, 'FORBIDDEN', 'Student is not enrolled in this course');
  }

  const now = new Date();
  if (quiz.status === 'closed') {
    throw new AppError(409, 'WINDOW_CLOSED', 'Quiz window is closed');
  }
  if (quiz.opensAt && now < quiz.opensAt) {
    throw new AppError(409, 'WINDOW_NOT_OPEN', 'Quiz is not open yet');
  }
  if (quiz.closesAt && now > quiz.closesAt) {
    throw new AppError(409, 'WINDOW_CLOSED', 'Quiz window is closed');
  }

  const attemptsUsed = await Attempt.countDocuments({ quizId: quiz._id, studentId: input.studentId });
  const maxAttempts = quiz.settings?.maxAttempts ?? 1;
  if (attemptsUsed >= maxAttempts) {
    throw new AppError(409, 'NO_ATTEMPT_LEFT', 'No attempt remaining for this quiz');
  }

  const startedAt = new Date();
  const durationMs = (quiz.durationSec ?? 0) * 1000;
  const deadline =
    quiz.closesAt && quiz.closesAt.getTime() < startedAt.getTime() + durationMs
      ? quiz.closesAt
      : new Date(startedAt.getTime() + durationMs);

  const attempt = new Attempt({
    quizId: quiz._id,
    courseId: quiz.courseId,
    studentId: input.studentId,
    number: attemptsUsed + 1,
    status: 'in_progress',
    startedAt,
    deadline,
  });
  await attempt.save();

  // Le serveur fournit les questions (sans les réponses correctes) : l'app
  // peut alors sauvegarder une réponse avec un vrai questionId / optionId.
  const questions = await Question.find(
    { quizId: quiz._id },
    { correctOptionIds: 0, gradingNotes: 0, 'options.isCorrect': 0 },
  )
    .sort({ position: 1 })
    .lean();
  const questionViews = (await questions).map(questionToView);

  const focus: AttemptFocusView = {
    mode: quiz.settings?.focus?.mode ?? 'warning',
    maxExits: quiz.settings?.focus?.maxExits ?? 3,
    maxAbsenceSec: quiz.settings?.focus?.maxAbsenceSec ?? 10,
  };

  return {
    id: attempt._id.toString(),
    status: attempt.status,
    deadline: attempt.deadline ? new Date(attempt.deadline).toISOString() : null,
    serverTime: Date.now(),
    startedAt: attempt.startedAt ? new Date(attempt.startedAt).toISOString() : null,
    endedAt: attempt.endedAt ? new Date(attempt.endedAt).toISOString() : null,
    endReason: attempt.endReason ?? null,
    exitCount: attempt.exitCount ?? 0,
    focus,
    questions: questionViews,
    answers: [],
  };
}

/**
 * Sauvegarde idempotente d'une réponse (FR-ATT-04) : même `clientSeq` ou
 * séquence supérieure → remplacement de la réponse précédente ; séquence
 * plus ancienne → ignore la sauvegarde périmée.
 */
export async function saveAnswerToAttempt(input: {
  attemptId: string;
  studentId: string;
  questionId: string;
  selectedOptionIds?: string[];
  text?: string;
  clientSeq?: number;
}): Promise<IAttempt> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  if (String(attempt.studentId) !== input.studentId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to save an answer on this attempt');
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'ATTEMPT_ENDED', 'This attempt is no longer in progress');
  }

  if (attempt.deadline) {
    const deadlineMs = new Date(attempt.deadline).getTime();
    if (Date.now() > deadlineMs + ANSWER_GRACE_MS) {
      if (!attempt.rejectedSaves) {
        attempt.rejectedSaves = [];
      }
      if (attempt.rejectedSaves.length >= MAX_REJECTED_SAVES) {
        attempt.rejectedSaves.shift();
      }
      attempt.rejectedSaves.push({ clientSeq: input.clientSeq ?? 0, rejectedAt: new Date() });
      await attempt.save();
      throw new AppError(409, 'ATTEMPT_EXPIRED', 'Answer save rejected: attempt deadline has passed');
    }
  }

  const answers = attempt.answers ?? [];
  const previous = answers.find((a) => String(a.questionId) === input.questionId);
  const clientSeq = input.clientSeq;
  const previousSeq = previous?.clientSeq;
  const isStale =
    previous !== undefined && clientSeq !== undefined && previousSeq !== undefined && clientSeq < previousSeq;

  if (!isStale) {
    const answer: IAttemptAnswer = {
      questionId: new Types.ObjectId(input.questionId),
      selectedOptionIds: input.selectedOptionIds?.map((id) => new Types.ObjectId(id)),
      text: input.text,
      clientSeq: input.clientSeq,
      savedAt: new Date(),
    };
    if (previous) {
      Object.assign(previous, answer);
    } else {
      answers.push(answer);
    }
  }

  await attempt.save();
  return attempt;
}

/**
 * Soumission d'une tentative (FR-ATT-07) : `endReason` + `endedAt`, puis
 * auto-grading des QCM (FR-GRD-01). Les questions écrites restent en attente
 * de correction manuelle (`pending_grading`).
 */
export async function submitAttempt(input: { attemptId: string; studentId: string }): Promise<IAttempt> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  if (String(attempt.studentId) !== input.studentId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to submit this attempt');
  }

  // Idempotent : une tentative déjà finalisée ne doit pas être re-graded.
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  attempt.endReason = 'submitted';
  attempt.endedAt = new Date();

  const questions = await Question.find({ quizId: attempt.quizId }).select('+correctOptionIds').lean();
  const questionDocs = (await questions) as AttemptQuestionLike[];
  const answers = attempt.answers ?? [];

  let score = 0;
  let maxScore = 0;
  let hasWrittenQuestion = false;

  for (const question of questionDocs) {
    maxScore += question.points;
    if (question.type === 'written') {
      hasWrittenQuestion = true;
      continue;
    }
    const answer = answers.find((a) => String(a.questionId) === String(question._id));
    const awarded = computeAutoAwarded(question, answer?.selectedOptionIds);
    if (awarded !== undefined) {
      if (answer) {
        answer.awarded = awarded;
      }
      score += awarded;
    }
  }

  attempt.score = score;
  attempt.maxScore = maxScore;
  attempt.status = hasWrittenQuestion ? 'pending_grading' : 'graded';

  await attempt.save();
  return attempt;
}

/**
 * Détail d'une tentative : l'étudiant propriétaire (`Self`) ou l'enseignant
 * propriétaire du cours du quiz (`Own`).
 */
export async function getAttempt(input: { attemptId: string; userId: string; role: string }): Promise<IAttempt> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  if (String(attempt.studentId) === input.userId) {
    return attempt;
  }

  const isTeacherRole = ['teacher', 'admin', 'super_admin'].includes(input.role);
  if (isTeacherRole) {
    const quiz = await Quiz.findById(attempt.quizId);
    if (!quiz) {
      throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
    }
    await assertCourseOwner(quiz.courseId.toString(), input.userId);
    return attempt;
  }

  throw new AppError(403, 'FORBIDDEN', 'You are not allowed to access this attempt');
}

/**
 * Résultat d'une tentative (Self si quiz released, ou Own enseignant/admin).
 * FR-RES-01 : l'étudiant n'accède au résultat qu'après publication.
 */
export async function getAttemptResult(input: {
  attemptId: string;
  userId: string;
  role: string;
}): Promise<Record<string, unknown>> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }

  const isOwner = String(attempt.studentId) === input.userId;
  const isTeacherRole = ['teacher', 'admin', 'super_admin'].includes(input.role);

  if (!isOwner && !isTeacherRole) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to access this attempt result');
  }

  if (isOwner && !isTeacherRole) {
    const quiz = await Quiz.findById(attempt.quizId).select('status').lean();
    if (!quiz || quiz.status !== 'released') {
      throw new AppError(403, 'NOT_RELEASED', 'Result is not released yet');
    }
  }

  if (isTeacherRole && !isOwner) {
    const quiz = await Quiz.findById(attempt.quizId).select('courseId').lean();
    if (!quiz) {
      throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
    }
    await assertCourseOwner(quiz.courseId.toString(), input.userId);
  }

  return {
    id: attempt._id.toString(),
    status: attempt.status,
    endReason: attempt.endReason ?? null,
    endedAt: attempt.endedAt ? new Date(attempt.endedAt).toISOString() : null,
    score: attempt.score ?? 0,
    maxScore: attempt.maxScore ?? 0,
    answers: (attempt.answers ?? []).map((a) => ({
      questionId: String(a.questionId),
      selectedOptionIds: (a.selectedOptionIds ?? []).map((id) => String(id)),
      text: a.text,
      awarded: a.awarded,
      comment: a.comment,
    })),
  };
}

/**
 * Journalise une sortie d'écran (FR-FOC). Idempotent par clientEventId.
 */
export async function recordAttemptExit(input: {
  attemptId: string;
  studentId: string;
  clientEventId: string;
  durationMs?: number;
}): Promise<IAttempt> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }
  if (String(attempt.studentId) !== input.studentId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to record an exit on this attempt');
  }
  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'ATTEMPT_ENDED', 'This attempt is no longer in progress');
  }

  const exits = attempt.exits ?? [];
  const exists = exits.some((e) => String(e.clientEventId) === input.clientEventId);
  if (!exists) {
    exits.push({
      clientEventId: new Types.ObjectId(input.clientEventId),
      leftAt: new Date(),
      durationMs: Math.max(0, input.durationMs ?? 0),
      receivedAt: new Date(),
    });
    if (exits.length > 100) {
      attempt.exits = exits.slice(-100);
    } else {
      attempt.exits = exits;
    }
    attempt.exitCount = (attempt.exitCount ?? 0) + 1;

    const quiz = await Quiz.findById(attempt.quizId).select('settings.focus.maxExits').lean();
    const maxExits = quiz?.settings?.focus?.maxExits ?? 3;
    if ((attempt.exitCount ?? 0) >= maxExits) {
      attempt.endReason = 'ejected';
    }
  }

  await attempt.save();
  return attempt;
}

/**
 * Heartbeat de tentative (FR-FOC) : met à jour lastHeartbeatAt.
 */
export async function recordAttemptHeartbeat(input: {
  attemptId: string;
  studentId: string;
}): Promise<IAttempt> {
  const attempt = await Attempt.findById(input.attemptId);
  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Attempt not found');
  }
  if (String(attempt.studentId) !== input.studentId) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to send heartbeat for this attempt');
  }
  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'ATTEMPT_ENDED', 'This attempt is no longer in progress');
  }

  attempt.lastHeartbeatAt = new Date();

  if (attempt.deadline && Date.now() > new Date(attempt.deadline).getTime()) {
    attempt.endReason = 'timeout';
    attempt.status = 'submitted';
    attempt.endedAt = new Date();
  }

  await attempt.save();
  return attempt;
}
