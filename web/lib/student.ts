/**
 * Données, types et accès API de l'espace étudiant Evalio.
 *
 * Les endpoints étudiants du contrat (docs/06-api-contract.md) sont partiellement
 * implémentés côté API. Chaque lecture tente donc apiFetch, puis replie sur des
 * données de démonstration cohérentes avec le seed (api/scripts/seed/) et avec
 * les frames SH-01..05 / ST-01..16. Le motif du repli est toujours renvoyé à
 * l'écran pour que le mode démonstration reste explicite.
 *
 * Les identifiants utilisés ici sont ceux du jeu de données local : aucune
 * information réelle ni aucun secret n'est embarqué dans le bundle client.
 */

import { apiFetch, errorMessage } from "./api";

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

export type StudentCourseStatus = "open" | "idle" | "result";
export type QuizState = "open" | "result" | "closed";
export type IconKey = "book" | "database" | "chart" | "clock" | "flag";

export interface StudentQuiz {
  id: string;
  title: string;
  state: QuizState;
  schedule: string;
  durationMin: number;
  attemptsLabel: string;
  focusMode: string;
  questionCount: number;
  average?: string;
}

export interface StudentCourse {
  id: string;
  title: string;
  code: string;
  joinCode?: string;
  teacher: string;
  status: StudentCourseStatus;
  subtitle: string;
  icon: IconKey;
  quizzes: StudentQuiz[];
}

export interface StudentProfile {
  firstName: string;
  lastName: string;
  email: string;
  studentId: string;
  className: string;
  cohort: string;
  school: string;
  schoolDetail: string;
  status: string;
  language: string;
  accessibility: string;
}

export interface StudentQuestion {
  id: string;
  number: number;
  type: "single" | "multiple" | "written";
  text: string;
  points: number;
  options?: { id: string; text: string }[];
  placeholder?: string;
  maxLength?: number;
}

export type AttemptState = "todo" | "running" | "grading" | "released" | "excluded";

export interface StudentAttempt {
  id: string;
  quizTitle: string;
  courseTitle: string;
  state: AttemptState;
  dateLabel: string;
  detail: string;
  action: string;
}

export interface ResultQuestion {
  number: number;
  type: string;
  label: string;
  awarded: number;
  max: number;
  verdict: "correct" | "wrong" | "partial";
  expected?: string;
  comment?: string;
  evaluator?: string;
}

export interface StudentResult {
  attemptId: string;
  quizTitle: string;
  courseTitle: string;
  statusLabel: string;
  score: number;
  maxScore: number;
  grade: string;
  coefficient: number;
  average: string;
  rank: string;
  appealDeadline: string;
  submittedAt: string;
  duration: string;
  questions: ResultQuestion[];
  skill: string;
}

export type AppealStatus = "review" | "sent" | "decided";

export interface StudentAppeal {
  id: string;
  course: string;
  question: string;
  excerpt: string;
  status: AppealStatus;
  statusLabel: string;
  submittedAt: string;
  evaluator: string;
  step: 1 | 2 | 3;
  points?: string;
  decision?: string;
}

export interface CorrectionOption {
  id: string;
  label: string;
  state: "incorrect" | "correct" | "none";
  detail: string;
}

export interface StudentCorrection {
  attemptId: string;
  quizTitle: string;
  questionNumber: number;
  questionTotal: number;
  points: number;
  maxPoints: number;
  type: string;
  scale: string;
  prompt: string;
  options: CorrectionOption[];
  explanation: string;
  lesson: string;
}

export interface StudentResource<T> {
  data: T;
  source: "api" | "demo";
  /** Motif affiché lorsque les données de démonstration prennent le relais. */
  notice: string;
}

/* -------------------------------------------------------------------------- */
/* Mode démonstration et lecture API                                           */
/* -------------------------------------------------------------------------- */

export const DEMO_SESSION_KEY = "evalio.student.demo";
export const DEMO_NOTICE =
  "Mode démonstration : données fictives cohérentes avec le seed Evalio. Aucun identifiant réel n'est utilisé.";

/** Le paramètre ?demo=1 est persistant pendant la session, comme dans les autres espaces. */
export function isStudentDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  const requested = new URLSearchParams(window.location.search).get("demo") === "1";
  const persisted = window.sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
  if (requested) window.sessionStorage.setItem(DEMO_SESSION_KEY, "1");
  return requested || persisted;
}

export function leaveStudentDemoMode(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(DEMO_SESSION_KEY);
}

/**
 * Lecture générique : API d'abord, données de démonstration ensuite.
 * Le normalisateur convertit le payload API (identifiants Mongo inclus) vers le
 * type attendu par l'écran, sans jamais exposer la forme brute au composant.
 */
export async function fetchStudent<T>(
  path: string,
  demoValue: T,
  normalize?: (raw: unknown) => T,
): Promise<StudentResource<T>> {
  if (isStudentDemoMode()) {
    return { data: demoValue, source: "demo", notice: DEMO_NOTICE };
  }
  try {
    const raw = await apiFetch<unknown>(path);
    return {
      data: normalize === undefined ? (raw as T) : normalize(raw),
      source: "api",
      notice: "",
    };
  } catch (error) {
    return {
      data: demoValue,
      source: "demo",
      notice: `${DEMO_NOTICE} Motif du repli : ${errorMessage(error)}`,
    };
  }
}

/** Les cours renvoyés par l'API n'embarquent pas les libellés des frames. */
export function normalizeCourses(raw: unknown): StudentCourse[] {
  const entries = Array.isArray(raw)
    ? raw
    : raw !== null && typeof raw === "object" && "courses" in raw && Array.isArray(raw.courses)
      ? raw.courses
      : [];
  return entries.flatMap((entry, index) => {
    if (entry === null || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const title = typeof item.title === "string" ? item.title : "Cours";
    const status: StudentCourseStatus =
      item.status === "open" || item.status === "result" ? item.status : "idle";
    return [{
      id: String(item.id ?? item._id ?? `course-${index}`),
      title,
      code: typeof item.code === "string" ? item.code : "—",
      joinCode: typeof item.joinCode === "string" ? item.joinCode : undefined,
      teacher: typeof item.teacher === "string" ? item.teacher : "M. Ouedraogo",
      status,
      subtitle: typeof item.description === "string" ? item.description : "",
      icon: "book" as const,
      quizzes: [],
    }];
  });
}

/* -------------------------------------------------------------------------- */
/* Store local : réponses, réclamations, cours rejoints                        */
/* -------------------------------------------------------------------------- */

const STORAGE_PREFIX = "evalio.student.";
const ANSWERS_KEY = `${STORAGE_PREFIX}answers`;
const APPEALS_KEY = `${STORAGE_PREFIX}appeals`;
const JOINED_KEY = `${STORAGE_PREFIX}joinedCourses`;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage indisponible (navigation privée) : l'écran continue en mémoire.
  }
}

export type StoredAnswer = string | string[];
export type AnswerMap = Record<string, StoredAnswer>;

export function loadAnswers(): AnswerMap {
  return readJson<AnswerMap>(ANSWERS_KEY, {});
}

export function saveAnswer(questionId: string, value: StoredAnswer): AnswerMap {
  const answers = loadAnswers();
  answers[questionId] = value;
  writeJson(ANSWERS_KEY, answers);
  return answers;
}

export function loadAppeals(): StudentAppeal[] {
  return readJson<StudentAppeal[]>(APPEALS_KEY, []);
}

export function addAppeal(appeal: StudentAppeal): StudentAppeal[] {
  const appeals = [appeal, ...loadAppeals()];
  writeJson(APPEALS_KEY, appeals);
  return appeals;
}

export function loadJoinedCourses(): StudentCourse[] {
  return readJson<StudentCourse[]>(JOINED_KEY, []);
}

export function addJoinedCourse(course: StudentCourse): StudentCourse[] {
  const courses = loadJoinedCourses();
  if (courses.some((item) => item.id === course.id)) return courses;
  const updated = [...courses, course];
  writeJson(JOINED_KEY, updated);
  return updated;
}

/* -------------------------------------------------------------------------- */
/* Données de démonstration                                                    */
/* -------------------------------------------------------------------------- */

export const DEMO_PROFILE: StudentProfile = {
  firstName: "Aminata",
  lastName: "Sawadogo",
  email: "amina.test@example.org",
  studentId: "2024-0412",
  className: "Terminale Générale B",
  cohort: "PROMO 2024",
  school: "Lycée Demo",
  schoolDetail: "Académie de Paris · Établissement partenaire",
  status: "Actif",
  language: "Français",
  accessibility: "Mode A",
};

const DEVOIR_1: StudentQuiz = {
  id: "devoir-1",
  title: "Devoir 1",
  state: "open",
  schedule: "10 déc. · 09:00 – 11:00",
  durationMin: 30,
  attemptsLabel: "1 tentative sur 1",
  focusMode: "Mode Avertissement",
  questionCount: 20,
};

const QUIZ_ARCHITECTURE: StudentQuiz = {
  id: "quiz-architecture",
  title: "Quiz Architecture",
  state: "result",
  schedule: "Résultat disponible",
  durationMin: 30,
  attemptsLabel: "1 tentative sur 1",
  focusMode: "Mode Avertissement",
  questionCount: 20,
  average: "16,5/20",
};

/**
 * ST-01 affiche trois cours, dont Algorithmique avec une moyenne publiée.
 * Le code ALG7M3PX du seed sert au scénario « cours déjà rejoint ».
 */
export const DEMO_COURSES: StudentCourse[] = [
  {
    id: "course-mobile",
    title: "Développement mobile",
    code: "MD301",
    joinCode: "K7M2Q9XD",
    teacher: "M. Ouedraogo",
    status: "open",
    subtitle: "2 évaluations ouvertes",
    icon: "book",
    quizzes: [DEVOIR_1, QUIZ_ARCHITECTURE],
  },
  {
    id: "course-bdd",
    title: "Bases de données",
    code: "DB210",
    joinCode: "B4TQ8ZLM",
    teacher: "M. Ouedraogo",
    status: "idle",
    subtitle: "",
    icon: "database",
    quizzes: [],
  },
  {
    id: "course-algo",
    title: "Algorithmique",
    code: "AL101",
    joinCode: "ALG7M3PX",
    teacher: "M. Ouedraogo",
    status: "result",
    subtitle: "Moyenne : 16,5/20",
    icon: "chart",
    quizzes: [{ ...QUIZ_ARCHITECTURE, id: "quiz-algo", title: "Quiz Algorithmique", average: "16,5/20" }],
  },
];

/** Cours fictif supplémentaire pour démontrer le parcours de rejoindre réussi. */
export const DEMO_JOINABLE_COURSE: StudentCourse = {
  id: "course-web",
  title: "Architecture Web",
  code: "AW401",
  joinCode: "WEB9K4T2",
  teacher: "M. Ouedraogo",
  status: "open",
  subtitle: "1 évaluation ouverte",
  icon: "book",
  quizzes: [{ ...DEVOIR_1, id: "quiz-web", title: "Devoir Web 1" }],
};

export const DEMO_JOIN_CODES: Record<string, StudentCourse> = {
  K7M2Q9XD: DEMO_COURSES[0],
  B4TQ8ZLM: DEMO_COURSES[1],
  ALG7M3PX: DEMO_COURSES[2],
  WEB9K4T2: DEMO_JOINABLE_COURSE,
};

const QUESTION_BANK: Omit<StudentQuestion, "id" | "number">[] = [
  {
    type: "single",
    text: "Quelle couche contient les règles métier ?",
    points: 200,
    options: [
      { id: "presentation", text: "Présentation" },
      { id: "domain", text: "Domaine" },
      { id: "data", text: "Données" },
    ],
  },
  {
    type: "multiple",
    text: "Sélectionnez des états valides pour un Bloc.",
    points: 200,
    options: [
      { id: "loading", text: "Chargement" },
      { id: "success", text: "Succès" },
      { id: "teleport", text: "Téléportation" },
    ],
  },
  {
    type: "single",
    text: "Que signifie DI ?",
    points: 100,
    options: [
      { id: "di", text: "Injection de dépendances" },
      { id: "idata", text: "Interface de données" },
      { id: "direct", text: "Saisie directe" },
    ],
  },
  {
    type: "written",
    text: "Expliquez le rôle d'un Bloc dans la couche présentation.",
    points: 500,
    maxLength: 10000,
    placeholder: "Rédigez votre réponse en vous référant aux critères du barème...",
  },
];

/** Génère les 20 questions de l'épreuve ; les numéros 4 et 9 reprennent les frames. */
export function demoQuestion(number: number): StudentQuestion {
  const safeNumber = Math.min(20, Math.max(1, Math.trunc(number)));
  const source = safeNumber === 4
    ? QUESTION_BANK[0]
    : safeNumber === 9
      ? QUESTION_BANK[3]
      : QUESTION_BANK[(safeNumber - 1) % QUESTION_BANK.length];
  return { ...source, id: `q-${safeNumber}`, number: safeNumber };
}

export const DEMO_QUESTIONS: StudentQuestion[] = Array.from({ length: 20 }, (_, index) => demoQuestion(index + 1));

export const DEMO_ATTEMPTS: StudentAttempt[] = [
  {
    id: "attempt-devoir-1",
    quizTitle: "Devoir 1",
    courseTitle: "Développement mobile",
    state: "todo",
    dateLabel: "10 déc. · 09:00 – 11:00",
    detail: "20 questions · 30 min · 1 tentative disponible",
    action: "Commencer",
  },
  {
    id: "attempt-architecture",
    quizTitle: "Quiz Architecture",
    courseTitle: "Développement mobile",
    state: "released",
    dateLabel: "Remis le 10 déc. à 09:28",
    detail: "Résultat publié après correction",
    action: "Voir les résultats",
  },
  {
    id: "attempt-bloc",
    quizTitle: "Contrôle Bloc",
    courseTitle: "Développement mobile",
    state: "grading",
    dateLabel: "Remis le 28 nov. à 14:12",
    detail: "1 question en relecture par l'enseignant",
    action: "Voir le statut",
  },
  {
    id: "attempt-exclu",
    quizTitle: "Devoir 1",
    courseTitle: "Développement mobile",
    state: "excluded",
    dateLabel: "Aujourd'hui · 10:42",
    detail: "Exclu après 3 sorties · 14 réponses sur 20 conservées",
    action: "Détails",
  },
];

export const DEMO_RESULT: StudentResult = {
  attemptId: "attempt-architecture",
  quizTitle: "Devoir 1",
  courseTitle: "Développement mobile",
  statusLabel: "CLÔTURÉ",
  score: 15.5,
  maxScore: 20,
  grade: "B+",
  coefficient: 3,
  average: "13,40",
  rank: "3e / 42",
  appealDeadline: "18 déc.",
  submittedAt: "10 déc. à 09:28",
  duration: "28 min",
  questions: [
    {
      number: 1,
      type: "Choix · Choix unique",
      label: "Cycle de vie de l'Activity et persistance d'état.",
      awarded: 2,
      max: 2,
      verdict: "correct",
    },
    {
      number: 2,
      type: "Choix · Choix unique",
      label: "Gestion des threads asynchrones via Coroutines.",
      awarded: 0,
      max: 2,
      verdict: "wrong",
      expected: "Dispatchers.IO",
    },
    {
      number: 9,
      type: "Rédigée · Réponse libre",
      label: "Architecture MVVM et injection de dépendances.",
      awarded: 3.5,
      max: 5,
      verdict: "partial",
      comment: "Bien, il manque les tests.",
      evaluator: "M. Laurent",
    },
    {
      number: 3,
      type: "Choix · Choix multiple",
      label: "États valides d'un Bloc.",
      awarded: 2,
      max: 2,
      verdict: "correct",
    },
    {
      number: 4,
      type: "Choix · Choix unique",
      label: "Quelle couche contient les règles métier ?",
      awarded: 2,
      max: 2,
      verdict: "correct",
    },
    {
      number: 5,
      type: "Rédigée · Réponse libre",
      label: "Différence entre Stateful et Stateless Widget.",
      awarded: 1.5,
      max: 2,
      verdict: "partial",
    },
    {
      number: 6,
      type: "Choix · Choix unique",
      label: "Que signifie DI ?",
      awarded: 1,
      max: 1,
      verdict: "correct",
    },
    {
      number: 7,
      type: "Choix · Choix unique",
      label: "Quel paquet contient les DTO ?",
      awarded: 0,
      max: 2,
      verdict: "wrong",
      expected: "domain",
    },
    {
      number: 8,
      type: "Rédigée · Réponse libre",
      label: "Gestion de la navigation et des routes.",
      awarded: 1.5,
      max: 2,
      verdict: "partial",
    },
  ],
  skill: "Architecture Composée & Flux réactifs validés à 8",
};

export const DEMO_APPEALS: StudentAppeal[] = [
  {
    id: "appeal-1",
    course: "DEVOIR 1 · Q9",
    question: "Architecture MVVM et injection de dépendances",
    excerpt: "Ma réponse couvre les trois couches demandées avec l'exemple concret du...",
    status: "review",
    statusLabel: "En examen",
    submittedAt: "12 déc.",
    evaluator: "M. Laurent",
    step: 2,
    points: "3,5 / 5 pts",
  },
  {
    id: "appeal-2",
    course: "QUIZ ARCHITECTURE",
    question: "Q4 Choix · Cycle de vie des composants",
    excerpt: "Contestation sur l'ambiguïté de la formulation de l'option B concernant la destruction...",
    status: "sent",
    statusLabel: "Envoyée",
    submittedAt: "Aujourd'hui à 11:20",
    evaluator: "M. Ouedraogo",
    step: 1,
  },
  {
    id: "appeal-3",
    course: "CONTRÔLE BLOC · Q2",
    question: "Gestion des états asynchrones",
    excerpt: "Demande de réévaluation du barème appliqué à la réponse écrite...",
    status: "decided",
    statusLabel: "Acceptée",
    submittedAt: "8 déc.",
    evaluator: "M. Laurent",
    step: 3,
    decision: "+1,5 pt accordé après relecture",
  },
  {
    id: "appeal-4",
    course: "DEVOIR 2 · Q1",
    question: "Cycle de vie de l'Activity",
    excerpt: "La consigne ne précisait pas le format attendu pour la réponse...",
    status: "decided",
    statusLabel: "Rejetée",
    submittedAt: "4 déc.",
    evaluator: "M. Ouedraogo",
    step: 3,
    decision: "Barème maintenu après délibération",
  },
  {
    id: "appeal-5",
    course: "QUIZ ARCHITECTURE · Q7",
    question: "Injection de dépendances dans le ViewModel",
    excerpt: "La réponse citait explicitement le patron de conception attendu...",
    status: "decided",
    statusLabel: "Acceptée",
    submittedAt: "28 nov.",
    evaluator: "M. Laurent",
    step: 3,
    decision: "+1 pt accordé après relecture",
  },
  {
    id: "appeal-6",
    course: "BASES DE DONNÉES · Q3",
    question: "Normalisation des tables",
    excerpt: "Demande de précision sur la prise en compte des exemples...",
    status: "decided",
    statusLabel: "Rejetée",
    submittedAt: "20 nov.",
    evaluator: "M. Ouedraogo",
    step: 3,
    decision: "Barème maintenu après délibération",
  },
  {
    id: "appeal-7",
    course: "ALGORITHMIQUE · Q5",
    question: "Complexité d'un tri",
    excerpt: "Erreur de saisie dans le numéro de question signalée...",
    status: "decided",
    statusLabel: "Acceptée",
    submittedAt: "12 nov.",
    evaluator: "M. Laurent",
    step: 3,
    decision: "Question reprise en correction",
  },
];

export const DEMO_CORRECTION: StudentCorrection = {
  attemptId: "attempt-architecture",
  quizTitle: "Devoir 1",
  questionNumber: 2,
  questionTotal: 20,
  points: 0,
  maxPoints: 2,
  type: "CHOIX UNIQUE",
  scale: "Barème : 2 pts",
  prompt: "Quel paquet contient les DTO ?",
  options: [
    {
      id: "data",
      label: "data",
      state: "incorrect",
      detail: "Vous avez sélectionné ce paquet lors de votre soumission.",
    },
    {
      id: "domain",
      label: "domain",
      state: "correct",
      detail: "Ce choix structurel garantit l'indépendance du modèle métier.",
    },
    {
      id: "presentation",
      label: "presentation",
      state: "none",
      detail: "Non retenu",
    },
  ],
  explanation:
    "Les Data Transfer Objects (DTO) appartiennent à la couche domaine ou à la passerelle de mapping de données selon l'architecture en couches étudiée. La couche data ne stocke que les entités brutes et DAO.",
  lesson: "Consulter la leçon 4 (PDF) · Diapo 12 · Architecture App",
};
