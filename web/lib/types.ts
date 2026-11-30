/** Types alignés sur docs/06-api-contract.md et les modèles api/src/modules/attempts. */

export type QuizStatus =
  | "draft"
  | "published"
  | "closed"
  | "deliberated"
  | "released";

export interface UserSummary {
  id?: string;
  _id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface Course {
  id?: string;
  _id?: string;
  title: string;
  description?: string;
  code?: string;
  status?: string;
}

export interface Quiz {
  id?: string;
  _id?: string;
  title: string;
  courseId?: string;
  status?: QuizStatus | string;
  settings?: { release?: string };
}

export interface AttemptAnswer {
  questionId?: string;
  _id?: string;
  text?: string;
  awarded?: number | null;
  comment?: string;
  /** Champs optionnels si l'API enrichit la réponse avec la question. */
  questionLabel?: string;
  questionText?: string;
  maxPoints?: number;
  question?: { id?: string; _id?: string; text?: string; points?: number };
}

export interface Attempt {
  id?: string;
  _id?: string;
  quizId?: string;
  courseId?: string;
  studentId?: string | UserSummary;
  student?: UserSummary;
  status: "in_progress" | "submitted" | "pending_grading" | "graded" | string;
  number?: number;
  score?: number;
  maxScore?: number;
  answers?: AttemptAnswer[];
  startedAt?: string;
  endedAt?: string;
}

export interface GradeRevision {
  id?: string;
  _id?: string;
  attemptId: string;
  questionId?: string | null;
  oldValue: number;
  newValue: number;
  reason: string;
  createdAt: string;
}

export interface LoginResponse {
  accessToken: string;
  token?: string;
  user: UserSummary & { role: string };
}

/** `POST /auth/register` crée toujours un étudiant et renvoie déjà un token. */
export interface RegisterResponse {
  accessToken?: string;
  token?: string;
  user: UserSummary & { role: string };
}

export function objectIdOf(value: { id?: string; _id?: string } | undefined): string {
  if (!value) return "";
  return value.id ?? value._id ?? "";
}

export function studentName(attempt: Attempt): string {
  const student = typeof attempt.studentId === "object" ? attempt.studentId : attempt.student;
  if (!student) return "Étudiant";
  const fullName = `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim();
  return fullName !== "" ? fullName : student.email ?? "Étudiant";
}

export function answerId(answer: AttemptAnswer): string {
  return answer.questionId ?? objectIdOf(answer.question) ?? answer._id ?? "";
}

export function answerLabel(answer: AttemptAnswer): string {
  return answer.questionLabel ?? answer.questionText ?? answer.question?.text ?? "Question écrite";
}

/** Les points sont stockés en centièmes côté API (ex. 1550 = 15,50). */
export function answerMaxPoints(answer: AttemptAnswer): number | undefined {
  if (typeof answer.maxPoints === "number") return answer.maxPoints;
  if (typeof answer.question?.points === "number") return answer.question.points;
  return undefined;
}

export function formatHundredths(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return (value / 100).toFixed(2).replace(".", ",");
}

export interface GradingItem {
  attemptId: string;
  student: string;
  questionId: string;
  questionLabel: string;
  answerText: string;
  maxPoints?: number;
  awarded?: number | null;
  comment?: string;
  attemptStatus: string;
}

/** Aplatit les copies en éléments corrigeables (réponses écrites uniquement). */
export function writtenAnswers(attempts: Attempt[]): GradingItem[] {
  const items: GradingItem[] = [];
  for (const attempt of attempts) {
    const attemptId = objectIdOf(attempt);
    if (attemptId === "") continue;
    for (const answer of attempt.answers ?? []) {
      if (typeof answer.text !== "string") continue;
      const questionId = answerId(answer);
      if (questionId === "") continue;
      items.push({
        attemptId,
        student: studentName(attempt),
        questionId,
        questionLabel: answerLabel(answer),
        answerText: answer.text,
        maxPoints: answerMaxPoints(answer),
        awarded: answer.awarded,
        comment: answer.comment,
        attemptStatus: attempt.status,
      });
    }
  }
  return items;
}

export function isAttemptUngraded(attempt: Attempt): boolean {
  if (attempt.status === "pending_grading") return true;
  return (attempt.answers ?? []).some(
    (answer) =>
      typeof answer.text === "string" &&
      (answer.awarded === undefined || answer.awarded === null),
  );
}
