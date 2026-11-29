// Quiz, questions, tentatives. Les notes sont en centièmes (1550 = 15,50).
import { Attempt } from '../../src/modules/attempts/attempt.model.js';
import { GradeRevision } from '../../src/modules/grading/grade-revision.model.js';
import { Question } from '../../src/modules/questions/question.model.js';
import { Quiz } from '../../src/modules/quizzes/quiz.model.js';
import { DAY, at, courseId, id, quizId, userId } from './shared.js';

type QuizKey = 'devoir1' | 'devoir2' | 'architecture' | 'bloc' | 'live';
type Q = { type: 'single' | 'multiple' | 'written'; text: string; points: number; options?: string[]; correct?: number[]; notes?: string };

const BANK: Q[] = [
  { type: 'single', text: 'Quelle couche contient les règles métier ?', points: 200, options: ['Présentation', 'Domaine', 'Données'], correct: [1] },
  { type: 'multiple', text: 'Sélectionnez des états valides pour un Bloc.', points: 200, options: ['Chargement', 'Succès', 'Téléportation'], correct: [0, 1] },
  { type: 'single', text: 'Que signifie DI ?', points: 100, options: ['Injection de dépendances', 'Interface de données', 'Saisie directe'], correct: [0] },
  { type: 'written', text: 'Expliquez le rôle d’un Bloc dans la couche présentation.', points: 500, notes: 'événements, états, séparation des responsabilités' },
];
const CHOICES = BANK.filter((q) => q.type !== 'written');

const questionsOf = (quiz: QuizKey) => (quiz === 'architecture' || quiz === 'devoir1' || quiz === 'bloc' || quiz === 'devoir2' ? BANK : CHOICES);
const questionId = (quiz: QuizKey, i: number) => id(`question:${quiz}:${i}`);
const optionId = (quiz: QuizKey, q: number, i: number) => id(`option:${quiz}:${q}:${i}`);

const DURATION = 30 * 60;
const QUIZ_LIST: { key: QuizKey; title: string; status: string; opens: number; closes: number; first?: number; live?: boolean }[] = [
  { key: 'devoir1', title: 'Devoir 1', status: 'published', opens: -60, closes: 3 * DAY, first: -25 },
  { key: 'devoir2', title: 'Devoir 2', status: 'draft', opens: 7 * DAY, closes: 8 * DAY },
  { key: 'architecture', title: 'Quiz Architecture', status: 'released', opens: -10 * DAY, closes: -9 * DAY, first: -10 * DAY + 5 },
  { key: 'bloc', title: 'Contrôle Bloc', status: 'closed', opens: -2 * DAY, closes: -DAY, first: -2 * DAY + 5 },
  { key: 'live', title: 'Révision en direct', status: 'published', opens: -60, closes: 3 * DAY, live: true },
];

type AttemptSpec = {
  quiz: QuizKey; student: string; start: number; state: 'running' | 'submitted' | 'ejected' | 'graded';
  /** Pour chaque question répondue : true = juste, false = faux, nombre = note d'une rédaction, null = non corrigée. */
  answers: (boolean | number | null)[];
};

const ATTEMPTS: AttemptSpec[] = [
  // Devoir 1 : Aminata n'a pas de tentative, pour la démarrer pendant la démonstration.
  { quiz: 'devoir1', student: 'ibrahim', start: -25, state: 'ejected', answers: [true, false] },
  { quiz: 'devoir1', student: 'fatoumata', start: -20, state: 'submitted', answers: [true, true, true, null] },
  { quiz: 'devoir1', student: 'esther', start: -3, state: 'running', answers: [true] },
  // Résultats publiés.
  { quiz: 'architecture', student: 'aminata', start: -10 * DAY + 5, state: 'graded', answers: [true, false, true, 350] },
  { quiz: 'architecture', student: 'ibrahim', start: -10 * DAY + 6, state: 'graded', answers: [true, true, false, 300] },
  { quiz: 'architecture', student: 'fatoumata', start: -10 * DAY + 7, state: 'graded', answers: [true, true, true, 450] },
  // Quiz fermé avec des rédactions à corriger.
  { quiz: 'bloc', student: 'aminata', start: -2 * DAY + 5, state: 'submitted', answers: [true, true, false, null] },
  { quiz: 'bloc', student: 'ibrahim', start: -2 * DAY + 8, state: 'submitted', answers: [false, true, true, null] },
];

function buildAttempt(a: AttemptSpec) {
  const quiz = QUIZ_LIST.find((q) => q.key === a.quiz)!;
  const questions = questionsOf(a.quiz);
  const startedAt = at(a.start);
  const deadline = new Date(Math.min(startedAt.getTime() + DURATION * 1000, at(quiz.closes).getTime()));

  const answers = a.answers.map((result, i) => {
    const q = questions[i]!;
    const base = { questionId: questionId(a.quiz, i), savedAt: at(a.start + (i + 1) * 0.5), clientSeq: i + 1 };
    if (q.type === 'written') {
      return {
        ...base, selectedOptionIds: [], text: 'Un Bloc reçoit des événements et émet des états, ce qui sépare l’interface de la logique.',
        // Sans « awarded », la rédaction reste à corriger.
        ...(typeof result === 'number' ? { awarded: result, comment: 'Bien. Pensez à parler des tests.' } : {}),
      };
    }
    const wrong = q.options!.findIndex((_, k) => !q.correct!.includes(k));
    return {
      ...base, text: '', selectedOptionIds: (result ? q.correct! : [wrong]).map((k) => optionId(a.quiz, i, k)),
      ...(a.state !== 'running' ? { awarded: result === true ? q.points : 0 } : {}),
    };
  });

  const exits = a.state !== 'ejected' ? [] : [4200, 2000, 12000].map((durationMs, i) => ({
    clientEventId: id(`exit:${a.quiz}:${a.student}:${i}`), leftAt: at(a.start + 5 + i * 3), durationMs, receivedAt: at(a.start + 5.3 + i * 3),
  }));

  const status = a.state === 'running' ? 'in_progress' : a.state === 'graded' ? 'graded' : 'pending_grading';
  return {
    _id: id(`attempt:${a.quiz}:${a.student}`), quizId: quizId(a.quiz), courseId: courseId('mobile'), studentId: userId(a.student),
    number: 1, // index unique (quizId, studentId, number)
    status, startedAt, deadline,
    ...(a.state === 'running' ? {} : {
      endedAt: a.state === 'ejected' ? exits.at(-1)!.receivedAt : at(a.start + 12),
      endReason: a.state === 'ejected' ? 'ejected' : 'submitted',
    }),
    questionOrder: questions.map((_, i) => questionId(a.quiz, i)),
    answers, exits, exitCount: exits.length,
    // Esther : dernier signal il y a 40 s (« coupure » sur l'écran de suivi).
    lastHeartbeatAt: a.state === 'running' ? at(-40 / 60) : at(a.start + 12),
    rejectedSaves: [],
    maxScore: questions.reduce((s, q) => s + q.points, 0),
    ...(a.state === 'graded' ? { score: a.answers.reduce<number>((s, r, i) => s + (typeof r === 'number' ? r : r === true ? questions[i]!.points : 0), 0) } : {}),
  };
}

/**
 * L'API trace chaque correction dans GradeRevision (append-only).
 * On reproduit cet historique pour les rédactions déjà notées, afin que
 * GET /attempts/:attemptId/revisions renvoie quelque chose en démo.
 */
const REVISIONS = ATTEMPTS.flatMap((a) => {
  const questions = questionsOf(a.quiz);
  return a.answers.flatMap((result, i) => {
    const q = questions[i]!;
    if (q.type !== 'written' || typeof result !== 'number') return [];
    return [{
      _id: id(`revision:${a.quiz}:${a.student}:${i}`),
      attemptId: id(`attempt:${a.quiz}:${a.student}`),
      questionId: questionId(a.quiz, i),
      oldValue: 0,
      newValue: result,
      authorId: userId('salif'),
      reason: 'Correction initiale après délibération',
    }];
  });
});

export async function seedEvaluations() {
  const teacher = userId('salif');
  await Quiz.insertMany(QUIZ_LIST.map((q) => ({
    _id: quizId(q.key), courseId: courseId('mobile'), authorId: teacher, title: q.title,
    instructions: 'Lisez chaque question avant de répondre.', status: q.status,
    opensAt: at(q.opens), closesAt: at(q.closes), durationSec: DURATION,
    settings: {
      maxAttempts: 1, focus: { mode: 'warning', maxExits: 3, maxAbsenceSec: 10 },
      release: questionsOf(q.key).some((x) => x.type === 'written') ? 'after_deliberation' : 'immediate',
      showAnswers: 'after_close', leaderboard: !!q.live, shuffleQuestions: false, shuffleOptions: false,
    },
    ...(q.first !== undefined ? { firstAttemptAt: at(q.first) } : {}),
  })));

  await Question.insertMany(QUIZ_LIST.flatMap((quiz) => questionsOf(quiz.key).map((q, i) => ({
    _id: questionId(quiz.key, i), quizId: quizId(quiz.key), position: i + 1, type: q.type, text: q.text, points: q.points,
    options: (q.options ?? []).map((text, k) => ({
      id: optionId(quiz.key, i, k), text, isCorrect: q.correct?.includes(k) ?? false,
    })),
    correctOptionIds: (q.correct ?? []).map((k) => optionId(quiz.key, i, k)),
    ...(q.notes ? { gradingNotes: q.notes } : {}),
    ...(quiz.live ? { timeLimitSec: 20 } : {}),
  }))));

  await Attempt.insertMany(ATTEMPTS.map(buildAttempt));
  await GradeRevision.insertMany(REVISIONS);
}
