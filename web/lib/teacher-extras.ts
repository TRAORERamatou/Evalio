/**
 * Données de démonstration et accès API pour les écrans complémentaires
 * de l'espace enseignant (réclamations, barème, relevés et sessions live).
 *
 * Le contrat prévoit ces endpoints mais plusieurs ne sont pas encore
 * implémentés côté API. Chaque lecture tente donc l'API, puis replie sur un
 * jeu de données local avec une mention explicite affichée à l'utilisateur.
 * Les états modifiables sont conservés dans localStorage pour rester
 * cohérents d'un écran à l'autre pendant une démonstration.
 */

import { apiFetch, errorMessage } from "./api";

export interface TeacherExtraResult<T> {
  value: T;
  source: "api" | "demo";
  /** Vide quand l'API a répondu ; sinon raison du repli sur la démo. */
  notice: string;
}

function withTimeout(init: RequestInit): RequestInit {
  const factory = (AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal }).timeout;
  if (typeof factory !== "function") return init;
  return { ...init, signal: factory(3500) };
}

/** Lecture : API d'abord, démonstration ensuite avec mention du motif. */
export async function fetchTeacherExtra<T>(
  path: string,
  normalize: (raw: unknown) => T | null,
  demo: () => T,
): Promise<TeacherExtraResult<T>> {
  try {
    const raw = await apiFetch<unknown>(path, withTimeout({}));
    const value = normalize(raw);
    if (value === null) {
      return {
        value: demo(),
        source: "demo",
        notice: "Réponse API inattendue : affichage des données de démonstration.",
      };
    }
    return { value, source: "api", notice: "" };
  } catch (caught) {
    return {
      value: demo(),
      source: "demo",
      notice: `${errorMessage(caught)} Affichage des données de démonstration.`,
    };
  }
}

/** Mutation : API si disponible, sinon effet local en mode démonstration. */
export async function mutateTeacherExtra<T>(
  path: string,
  init: RequestInit,
  applyDemo: () => T,
  readBack?: (raw: unknown) => T | null,
): Promise<TeacherExtraResult<T>> {
  try {
    const raw = await apiFetch<unknown>(path, withTimeout(init));
    if (readBack !== undefined) {
      const value = readBack(raw);
      if (value !== null) return { value, source: "api", notice: "" };
    }
    return {
      value: applyDemo(),
      source: "api",
      notice: "Mutation envoyée à l'API. Affichage local actualisé.",
    };
  } catch (caught) {
    return {
      value: applyDemo(),
      source: "demo",
      notice: `API indisponible (${errorMessage(caught)}) — changement enregistré en mode démonstration.`,
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Normalisation tolérante des réponses API.                                  */
/* -------------------------------------------------------------------------- */

export function recordOf(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function listOf(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  const record = recordOf(value);
  if (!record) return null;
  for (const key of ["items", "data", "results", "appeals", "components"]) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return null;
}

export function textOf(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;
}

export function numberOf(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/** État local versionné : incompatible ou corrompu, on repart des valeurs de base. */
export function readLocalState<T>(key: string, defaults: T): T {
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Record<string, unknown>) } as T;
  } catch {
    return defaults;
  }
}

export function writeLocalState<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Stockage indisponible : la démo reste utilisable pendant la session. */
  }
}

/** Remet un jeu de données démo à son état initial. */
export function resetLocalState<T>(key: string, defaults: T): T {
  writeLocalState(key, defaults);
  return defaults;
}

/* -------------------------------------------------------------------------- */
/* Constantes de démonstration (Lycée Demo / MD301).                          */
/* -------------------------------------------------------------------------- */

export const TEACHER_DEMO_COURSE = {
  id: "MD301",
  label: "Mathématiques L1 · Semestre 1",
  sessionLabel: "Mathématiques L1 · Session normale",
  quizLabel: "Devoir 1",
  quizId: "devoir-1",
};

export const APPEALS_STATE_KEY = "evalio.teacherExtras.appeals";
export const GRADEBOOK_STATE_KEY = "evalio.teacherExtras.gradebook";
export const DRAFT_STATE_KEY = "evalio.teacherExtras.gradeSheetDraft";
export const VERSIONS_STATE_KEY = "evalio.teacherExtras.gradeSheetVersions";
export const LIVE_STATE_KEY = "evalio.teacherExtras.live";

/* --- Réclamations (TE-23 / TE-24) ---------------------------------------- */

export type AppealStatus = "new" | "reviewing" | "accepted" | "rejected";

export interface AppealDecision {
  accepted: boolean;
  response: string;
  newScore: number;
  decidedAt: string;
}

export interface Appeal {
  id: string;
  student: string;
  initials: string;
  promo: string;
  group: string;
  ref: string;
  quizLabel: string;
  question: string;
  /** Notes en centièmes, comme dans le contrat API. */
  score: number;
  maxScore: number;
  argument: string;
  attachment: string;
  receivedLabel: string;
  status: AppealStatus;
  decision?: AppealDecision;
}

export const DEFAULT_APPEALS: Appeal[] = [
  {
    id: "TE-24",
    student: "Aminata Sawadogo",
    initials: "AS",
    promo: "Promo 2025",
    group: "Groupe A",
    ref: "ETU-2024-8841",
    quizLabel: "Devoir 1 · Q9",
    question: "Pattern BLOC & Architecture globale",
    score: 350,
    maxScore: 500,
    argument:
      "Ma réponse couvre bien les trois couches architecturales : Source de données, Bloc intermédiaire avec StreamController, et l'interface réactive via StreamBuilder. La pénalité appliquée sur la 3e couche semble omettre le schéma annoté en page 2.",
    attachment: "reclamation_aminata_q9.pdf",
    receivedLabel: "Reçue il y a 2h",
    status: "new",
  },
  {
    id: "appeal-ibrahim-q2",
    student: "Ibrahim Koné",
    initials: "IK",
    promo: "Promo 2024",
    group: "Groupe B",
    ref: "ETU-2024-0388",
    quizLabel: "Devoir 1 · Q2",
    question: "Cycle de vie asynchrone & Streams",
    score: 100,
    maxScore: 200,
    argument:
      "Je conteste sur l'ambiguïté de l'option Teleport(). Selon la doc officielle V3, l'annulation éteint le flux avant la résolution du Future.",
    attachment: "justificatif_ibrahim_q2.pdf",
    receivedLabel: "Reçue hier",
    status: "reviewing",
  },
  {
    id: "appeal-fatoumata-q4",
    student: "Fatoumata Bance",
    initials: "FB",
    promo: "Promo 2025",
    group: "Groupe A",
    ref: "ETU-2024-0412",
    quizLabel: "Devoir 1 · Q4",
    question: "Gestion des erreurs réseau",
    score: 450,
    maxScore: 500,
    argument: "Le barème valorise la reprise automatique, démontrée dans le schéma en annexe.",
    attachment: "justificatif_fatoumata_q4.pdf",
    receivedLabel: "Traitée le 15 déc.",
    status: "accepted",
    decision: {
      accepted: true,
      response: "Schéma pris en compte, 1 point supplémentaire accordé.",
      newScore: 450,
      decidedAt: "2026-12-15T10:12:00.000Z",
    },
  },
  {
    id: "appeal-esther-q7",
    student: "Esther Ouattara",
    initials: "EO",
    promo: "Promo 2024",
    group: "Groupe C",
    ref: "ETU-2024-0519",
    quizLabel: "Devoir 1 · Q7",
    question: "Isolation des widgets",
    score: 250,
    maxScore: 400,
    argument: "La réponse ne distingue pas les widgets purement déclaratifs.",
    attachment: "justificatif_esther_q7.pdf",
    receivedLabel: "Traitée le 14 déc.",
    status: "rejected",
    decision: {
      accepted: false,
      response: "La distinction demandée n'apparaît pas dans la copie.",
      newScore: 250,
      decidedAt: "2026-12-14T16:40:00.000Z",
    },
  },
  {
    id: "appeal-alexandre-q1",
    student: "Alexandre M.",
    initials: "AM",
    promo: "Promo 2025",
    group: "Groupe B",
    ref: "ETU-2024-0721",
    quizLabel: "Devoir 1 · Q1",
    question: "Modèle MVC",
    score: 400,
    maxScore: 500,
    argument: "Le contrôleur est décrit mais son rôle dans la validation manque.",
    attachment: "justificatif_alexandre_q1.pdf",
    receivedLabel: "Traitée le 13 déc.",
    status: "accepted",
    decision: {
      accepted: true,
      response: "Validation explicite détectée dans la seconde partie.",
      newScore: 400,
      decidedAt: "2026-12-13T09:05:00.000Z",
    },
  },
  {
    id: "appeal-sarah-q6",
    student: "Sarah L.",
    initials: "SL",
    promo: "Promo 2024",
    group: "Groupe A",
    ref: "ETU-2024-0633",
    quizLabel: "Devoir 1 · Q6",
    question: "Tests unitaires asynchrones",
    score: 200,
    maxScore: 400,
    argument: "Les tests présentés sont des tests d'intégration.",
    attachment: "justificatif_sarah_q6.pdf",
    receivedLabel: "Traitée le 12 déc.",
    status: "rejected",
    decision: {
      accepted: false,
      response: "Le barème porte uniquement sur les tests unitaires isolés.",
      newScore: 200,
      decidedAt: "2026-12-12T14:25:00.000Z",
    },
  },
  {
    id: "appeal-lucas-q8",
    student: "Lucas D.",
    initials: "LD",
    promo: "Promo 2025",
    group: "Groupe C",
    ref: "ETU-2024-0902",
    quizLabel: "Devoir 1 · Q8",
    question: "Persistance locale",
    score: 350,
    maxScore: 500,
    argument: "La stratégie de cache est explicitée dans le commentaire final.",
    attachment: "justificatif_lucas_q8.pdf",
    receivedLabel: "Traitée le 11 déc.",
    status: "accepted",
    decision: {
      accepted: true,
      response: "Commentaire pris en compte, note maintenue.",
      newScore: 350,
      decidedAt: "2026-12-11T11:30:00.000Z",
    },
  },
];

export function demoAppeals(): Appeal[] {
  return readLocalState(APPEALS_STATE_KEY, { items: DEFAULT_APPEALS }).items.map((item) => ({
    ...item,
    decision: item.decision ? { ...item.decision } : undefined,
  }));
}

export function saveDemoAppeals(items: Appeal[]): void {
  writeLocalState(APPEALS_STATE_KEY, { items });
}

export function normalizeAppeals(raw: unknown): Appeal[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  return list.map((entry, index) => {
    const item = recordOf(entry) ?? {};
    const score = numberOf(item.score ?? item.newScore ?? item.grade, 0);
    const maxScore = numberOf(item.maxScore ?? item.maxPoints, 500);
    const statusText = textOf(item.status, "new");
    const status: AppealStatus =
      statusText === "accepted" || statusText === "rejected" || statusText === "reviewing"
        ? statusText
        : "new";
    const studentRecord = recordOf(item.student) ?? recordOf(item.studentId) ?? {};
    const student =
      textOf(item.studentName) ||
      `${textOf(studentRecord.firstName)} ${textOf(studentRecord.lastName)}`.trim() ||
      "Étudiant";
    const initials = textOf(item.initials, student.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase());
    return {
      id: textOf(item.id ?? item._id, `appeal-${index}`),
      student,
      initials,
      promo: textOf(item.promo, "Promo 2025"),
      group: textOf(item.group, "Groupe A"),
      ref: textOf(item.ref, "—"),
      quizLabel: textOf(item.quizLabel, textOf(item.context, "Devoir 1")),
      question: textOf(item.question, "Question écrite"),
      score,
      maxScore,
      argument: textOf(item.argument ?? item.reason, ""),
      attachment: textOf(item.attachment, "justificatif.pdf"),
      receivedLabel: textOf(item.receivedLabel, "Reçue récemment"),
      status,
      decision: recordOf(item.decision)
        ? {
            accepted: (item.decision as Record<string, unknown>).accepted === true,
            response: textOf((item.decision as Record<string, unknown>).response),
            newScore: numberOf((item.decision as Record<string, unknown>).newScore, score),
            decidedAt: textOf((item.decision as Record<string, unknown>).decidedAt, new Date().toISOString()),
          }
        : undefined,
    };
  });
}

export function formatPoints(value: number): string {
  return (value / 100).toFixed(1).replace(".", ",");
}

/* --- Barème et relevés (TE-25 / TE-26 / TE-27) --------------------------- */

export interface GradeComponent {
  id: string;
  name: string;
  description: string;
  /** Pourcentage entier. */
  weight: number;
}

export interface Gradebook {
  courseId: string;
  courseLabel: string;
  components: GradeComponent[];
}

export const DEFAULT_GRADEBOOK: Gradebook = {
  courseId: TEACHER_DEMO_COURSE.id,
  courseLabel: TEACHER_DEMO_COURSE.label,
  components: [
    { id: "attendance", name: "Assiduité", description: "Présence obligatoire en TD", weight: 15 },
    { id: "participation", name: "Participation", description: "Interactions orales & TD", weight: 15 },
    { id: "devoir-1", name: "Devoir 1", description: "Contrôle continu mi-semestre", weight: 30 },
    { id: "devoir-2", name: "Devoir 2", description: "Examen terminal de synthèse", weight: 40 },
  ],
};

export function demoGradebook(): Gradebook {
  return readLocalState(GRADEBOOK_STATE_KEY, DEFAULT_GRADEBOOK);
}

export function saveDemoGradebook(value: Gradebook): void {
  writeLocalState(GRADEBOOK_STATE_KEY, value);
}

export function normalizeGradebook(raw: unknown): Gradebook | null {
  const record = recordOf(raw) ?? (Array.isArray(raw) ? { components: raw } : null);
  if (!record) return null;
  const list = listOf(record.components ?? record);
  if (list === null) return null;
  return {
    courseId: textOf(record.courseId, TEACHER_DEMO_COURSE.id),
    courseLabel: textOf(record.courseLabel, TEACHER_DEMO_COURSE.label),
    components: list.map((entry, index) => {
      const item = recordOf(entry) ?? {};
      return {
        id: textOf(item.id ?? item._id, `component-${index}`),
        name: textOf(item.name ?? item.label, "Composante"),
        description: textOf(item.description, ""),
        weight: numberOf(item.weight ?? item.percentage, 0),
      };
    }),
  };
}

export interface DraftGrade {
  componentId: string;
  value: number | null;
  status: "saisie" | "absent" | "attente";
}

export interface DraftStudent {
  id: string;
  initials: string;
  name: string;
  matricule: string;
  /** Moyenne officielle du brouillon, fournie par l'API ou le seed de démo. */
  average?: number;
  grades: DraftGrade[];
}

export interface GradeSheetDraft {
  courseId: string;
  sessionLabel: string;
  componentIds: string[];
  students: DraftStudent[];
}

export const DEFAULT_DRAFT: GradeSheetDraft = {
  courseId: TEACHER_DEMO_COURSE.id,
  sessionLabel: TEACHER_DEMO_COURSE.sessionLabel,
  componentIds: ["attendance", "devoir-1"],
  students: [
    {
      id: "MT-2024-041",
      initials: "BF",
      name: "Bance F.",
      matricule: "MT-2024-041",
      average: 16.4,
      grades: [
        { componentId: "attendance", value: 16, status: "saisie" },
        { componentId: "devoir-1", value: 19, status: "saisie" },
      ],
    },
    {
      id: "MT-2024-089",
      initials: "SA",
      name: "Sawadogo A.",
      matricule: "MT-2024-089",
      average: 15.0,
      grades: [
        { componentId: "attendance", value: 16, status: "saisie" },
        { componentId: "devoir-1", value: 14, status: "saisie" },
      ],
    },
    {
      id: "MT-2024-112",
      initials: "KI",
      name: "Kone I.",
      matricule: "MT-2024-112",
      grades: [
        { componentId: "attendance", value: null, status: "absent" },
        { componentId: "devoir-1", value: null, status: "attente" },
      ],
    },
  ],
};

export function demoDraft(): GradeSheetDraft {
  const state = readLocalState(DRAFT_STATE_KEY, DEFAULT_DRAFT);
  return {
    ...state,
    students: state.students.map((student) => ({
      ...student,
      grades: student.grades.map((grade) => ({ ...grade })),
    })),
  };
}

export function saveDemoDraft(value: GradeSheetDraft): void {
  writeLocalState(DRAFT_STATE_KEY, value);
}

export function normalizeDraft(raw: unknown): GradeSheetDraft | null {
  const record = recordOf(raw);
  if (!record) return null;
  const students = listOf(record.students ?? record.enrollments);
  if (students === null) return null;
  return {
    courseId: textOf(record.courseId, TEACHER_DEMO_COURSE.id),
    sessionLabel: textOf(record.sessionLabel, TEACHER_DEMO_COURSE.sessionLabel),
    componentIds: Array.isArray(record.componentIds)
      ? record.componentIds.map((item) => textOf(item))
      : DEFAULT_DRAFT.componentIds,
    students: students.map((entry, index) => {
      const student = recordOf(entry) ?? {};
      const matricule = textOf(student.matricule ?? student.studentNumber, `MT-2024-${index}`);
      const rawGrades = listOf(student.grades ?? student.components) ?? [];
      return {
        id: textOf(student.id ?? student._id, matricule),
        initials: textOf(student.initials, matricule.slice(-2).toUpperCase()),
        name: textOf(student.name, "Étudiant"),
        matricule,
        ...(student.average === undefined || student.average === null
          ? {}
          : { average: numberOf(student.average) }),
        grades: DEFAULT_DRAFT.componentIds.map((componentId) => {
          const found = rawGrades
            .map(recordOf)
            .find((grade) => grade !== null && textOf(grade.componentId ?? grade.id) === componentId);
          if (!found) return { componentId, value: null, status: "attente" as const };
          const value = found.value === null || found.value === undefined ? null : numberOf(found.value);
          const statusText = textOf(found.status);
          return {
            componentId,
            value,
            status: statusText === "absent" || statusText === "attente" || statusText === "saisie"
              ? statusText
              : value === null ? ("attente" as const) : ("saisie" as const),
          };
        }),
      };
    }),
  };
}

/** Moyenne /20 : toutes les notes doivent être renseignées (absent = 0). */
export function draftAverage(student: DraftStudent): number | null {
  if (student.grades.length === 0 || student.grades.some((grade) => grade.value === null)) return null;
  const total = student.grades.reduce((sum, grade) => sum + (grade.value ?? 0), 0);
  return Math.round((total / student.grades.length) * 10) / 10;
}

export type SheetVersionStatus = "sent" | "expired" | "ready";

export interface GradeSheetVersion {
  id: string;
  label: string;
  transmittedLabel: string;
  status: SheetVersionStatus;
  students: number;
  average: number;
  hash: string;
  note?: string;
}

export interface GradeSheetVersions {
  courseId: string;
  versions: GradeSheetVersion[];
}

export const DEFAULT_VERSIONS: GradeSheetVersions = {
  courseId: TEACHER_DEMO_COURSE.id,
  versions: [
    {
      id: "v2",
      label: "Version 2",
      transmittedLabel: "Transmise le 16 déc. à 17:42",
      status: "expired",
      students: 32,
      average: 14.8,
      hash: "BF42...C91D",
      note: "Note modifiée après envoi : Devoir 2 corrigé pour Bance F. (+1,5 pt réévalué le 17 déc.)",
    },
    {
      id: "v1",
      label: "Version 1",
      transmittedLabel: "Transmise le 11 déc. à 10:15",
      status: "sent",
      students: 32,
      average: 14.6,
      hash: "3B19...40A2",
    },
    {
      id: "v3",
      label: "Version 3",
      transmittedLabel: "Intègre la note corrigée de Bance F.",
      status: "ready",
      students: 32,
      average: 14.9,
      hash: "7A02...D5E8",
    },
  ],
};

export function demoVersions(): GradeSheetVersions {
  return readLocalState(VERSIONS_STATE_KEY, DEFAULT_VERSIONS);
}

export function saveDemoVersions(value: GradeSheetVersions): void {
  writeLocalState(VERSIONS_STATE_KEY, value);
}

export function normalizeVersions(raw: unknown): GradeSheetVersions | null {
  const record = recordOf(raw);
  if (!record) return null;
  const versions = listOf(record.versions);
  if (versions === null) return null;
  return {
    courseId: textOf(record.courseId, TEACHER_DEMO_COURSE.id),
    versions: versions.map((entry, index) => {
      const item = recordOf(entry) ?? {};
      const statusText = textOf(item.status, "sent");
      return {
        id: textOf(item.id ?? item._id, `version-${index}`),
        label: textOf(item.label, `Version ${index + 1}`),
        transmittedLabel: textOf(item.transmittedLabel ?? item.transmittedAt, ""),
        status: statusText === "expired" || statusText === "ready" ? statusText : "sent",
        students: numberOf(item.students, 0),
        average: numberOf(item.average, 0),
        hash: textOf(item.hash, "—"),
        note: textOf(item.note) || undefined,
      };
    }),
  };
}

/* --- Sessions live (TE-20 / TE-21 / TE-22) -------------------------------- */

export interface LiveParticipant {
  id: string;
  initials: string;
  name: string;
  status: string;
  connected: boolean;
}

export interface LiveOption {
  id: string;
  label: string;
  detail: string;
  votes: number;
}

export interface LiveQuestion {
  index: number;
  total: number;
  text: string;
  topic: string;
  points: number;
  options: LiveOption[];
  correctIds: string[];
}

export interface LivePodiumEntry {
  rank: number;
  initials: string;
  name: string;
  points: number;
  detail: string;
}

export interface LiveState {
  sessionId: string;
  pin: string;
  courseLabel: string;
  questionIndex: number;
  secondsLeft: number;
  participants: LiveParticipant[];
  connectedCount: number;
  totalCount: number;
  questions: LiveQuestion[];
  podium: LivePodiumEntry[];
  showCorrection: boolean;
  showTrends: boolean;
  timePerQuestion: number;
  agilityPoints: boolean;
}

export const DEFAULT_LIVE: LiveState = {
  sessionId: "live-devoir-1",
  pin: "482 917",
  courseLabel: "MD301 · Promotion 2024",
  questionIndex: 3,
  secondsLeft: 11,
  connectedCount: 31,
  totalCount: 42,
  participants: [
    { id: "amina", initials: "AS", name: "Aminata Sow", status: "Connectée il y a 5s", connected: true },
    { id: "ibrahim", initials: "IK", name: "Ibrahim Koné", status: "Prêt · Débit stable", connected: true },
    { id: "fatoumata", initials: "FB", name: "Fatoumata Barry", status: "Connectée il y a 24s", connected: true },
    { id: "esther", initials: "EO", name: "Esther Ouattara", status: "Prête · Débit stable", connected: true },
    { id: "arthur", initials: "AM", name: "Arthur M.", status: "Connecté il y a 41s", connected: true },
    { id: "sarah", initials: "SL", name: "Sarah L.", status: "Prête · Débit stable", connected: true },
  ],
  questions: [
    {
      index: 1,
      total: 10,
      text: "Quel est le rôle du widget StreamBuilder ?",
      topic: "Architecture réactive",
      points: 100,
      options: [
        { id: "A", label: "Écouter un flux", detail: "Reconstruit l'arbre à chaque événement", votes: 27 },
        { id: "B", label: "Stocker un état", detail: "Persistance locale", votes: 3 },
        { id: "C", label: "Injecter un service", detail: "Inversion de dépendance", votes: 1 },
        { id: "D", label: "Compresser un flux", detail: "Optimisation réseau", votes: 0 },
      ],
      correctIds: ["A"],
    },
    {
      index: 2,
      total: 10,
      text: "Quelle méthode ferme proprement un StreamController ?",
      topic: "Cycle de vie asynchrone",
      points: 100,
      options: [
        { id: "A", label: "dispose()", detail: "Libère les ressources", votes: 25 },
        { id: "B", label: "close()", detail: "Ferme le contrôleur", votes: 4 },
        { id: "C", label: "cancel()", detail: "Annule un timer", votes: 2 },
        { id: "D", label: "reset()", detail: "Réinitialise l'état", votes: 0 },
      ],
      correctIds: ["B"],
    },
    {
      index: 3,
      total: 10,
      text: "Que signifie DI dans une architecture logicielle moderne ?",
      topic: "Révision BLOC en direct",
      points: 100,
      options: [
        { id: "A", label: "Dependency Injection", detail: "Majorité actuelle", votes: 26 },
        { id: "B", label: "Direct Interface", detail: "Couplage direct", votes: 3 },
        { id: "C", label: "Data Integration", detail: "Flux de données", votes: 2 },
        { id: "D", label: "Dynamic Instantiation", detail: "Création dynamique", votes: 0 },
      ],
      correctIds: ["A"],
    },
    {
      index: 4,
      total: 10,
      text: "Quel principe limite la reconstruction des widgets ?",
      topic: "Performance",
      points: 100,
      options: [
        { id: "A", label: "Const & keys", detail: "Widgets constants", votes: 18 },
        { id: "B", label: "Hot reload", detail: "Rechargement à chaud", votes: 5 },
        { id: "C", label: "Global state", detail: "État global", votes: 4 },
        { id: "D", label: "Rebuild forcé", detail: "Mise à jour manuelle", votes: 4 },
      ],
      correctIds: ["A"],
    },
  ],
  podium: [
    { rank: 1, initials: "FB", name: "automata B.", points: 3180, detail: "+920 pts" },
    { rank: 2, initials: "IK", name: "Ibrahim K.", points: 3060, detail: "+880 pts" },
    { rank: 3, initials: "AS", name: "Aminata S.", points: 2950, detail: "+740 pts" },
    { rank: 4, initials: "AM", name: "Arthur M.", points: 2810, detail: "+690 pts" },
  ],
  showCorrection: false,
  showTrends: true,
  timePerQuestion: 30,
  agilityPoints: true,
};

export const LIVE_FINAL_RANKING: LivePodiumEntry[] = [
  { rank: 2, initials: "IK", name: "Ibrahim K.", points: 3060, detail: "Excellente régularité" },
  { rank: 1, initials: "FB", name: "Fatoumata B.", points: 3180, detail: "Session terminée" },
  { rank: 3, initials: "EO", name: "Esther O.", points: 2990, detail: "Dernière remontée" },
  { rank: 4, initials: "AM", name: "Alexandre M.", points: 2650, detail: "Précision 91%" },
  { rank: 5, initials: "VS", name: "Vous", points: 2340, detail: "Top 15% · 4m12s" },
  { rank: 6, initials: "SL", name: "Sarah L.", points: 2210, detail: "Précision 84%" },
  { rank: 7, initials: "LD", name: "Lucas D.", points: 2150, detail: "Précision 80%" },
];

export function demoLive(): LiveState {
  const state = readLocalState(LIVE_STATE_KEY, DEFAULT_LIVE);
  return {
    ...state,
    participants: state.participants.map((participant) => ({ ...participant })),
    questions: state.questions.map((question) => ({
      ...question,
      options: question.options.map((option) => ({ ...option })),
    })),
    podium: state.podium.map((entry) => ({ ...entry })),
  };
}

export function saveDemoLive(value: LiveState): void {
  writeLocalState(LIVE_STATE_KEY, value);
}

export function currentLiveQuestion(state: LiveState): LiveQuestion {
  return (
    state.questions.find((question) => question.index === state.questionIndex) ??
    state.questions[0] ??
    DEFAULT_LIVE.questions[0]
  );
}

/** Données injectées sans appel réseau quand le contrat ne prévoit pas de lecture. */
export function demoResult<T>(
  value: T,
  reason = "Données de démonstration injectées : cet écran n'est pas encore branché à l'API.",
): TeacherExtraResult<T> {
  return { value, source: "demo", notice: reason };
}

/* --- Surveillance et dérogations ----------------------------------------- */

export interface AttemptEvent {
  id: string;
  time: string;
  label: string;
  duration: string;
  tone: "tolerated" | "warning" | "critical";
  detail: string;
}

export interface AttemptDetail {
  id: string;
  student: string;
  initials: string;
  matricule: string;
  group: string;
  quizLabel: string;
  score: number;
  maxScore: number;
  status: "excluded" | "submitted" | "in_progress";
  startedAt: string;
  questionsDone: number;
  questionsTotal: number;
  exits: number;
  maxExits: number;
  note: string;
  declaration: string;
  events: AttemptEvent[];
}

export const DEFAULT_ATTEMPT_DETAIL: AttemptDetail = {
  id: "attempt-ibrahim",
  student: "Ibrahim Kone",
  initials: "IK",
  matricule: "2024-0388",
  group: "Groupe B",
  quizLabel: "Tentative 1 · Devoir surveillé 1",
  score: 1400,
  maxScore: 2000,
  status: "excluded",
  startedAt: "09:03",
  questionsDone: 9,
  questionsTotal: 12,
  exits: 3,
  maxExits: 3,
  note: "Épreuve interrompue automatiquement à 09:23:03 suite à l'atteinte du seuil critique d'infractions.",
  declaration:
    "L'étudiant a signalé un appel téléphonique entrant imprévu ayant forcé la mise en arrière-plan du navigateur.",
  events: [
    {
      id: "incident-1",
      time: "09:11:04",
      label: "Perte de focus / sortie écran",
      duration: "4,2 s (Toléré)",
      tone: "tolerated",
      detail: "Avertissement pédagogique 1/3 notifié à l'étudiant.",
    },
    {
      id: "incident-2",
      time: "09:17:30",
      label: "Bascule vers application externe",
      duration: "2,0 s (Toléré)",
      tone: "warning",
      detail: "Avertissement sonore 2/3 envoyé sur le terminal.",
    },
    {
      id: "incident-3",
      time: "09:22:51",
      label: "Sortie prolongée hors environnement",
      duration: "12,0 s (Dépassement)",
      tone: "critical",
      detail:
        "Verrouillage automatique : tolérance de 10 s dépassée et 3e infraction atteinte. Épreuve close avec statut Exclu.",
    },
  ],
};

export type MonitoredStatus = "active" | "submitted" | "excluded";

export interface MonitoredAttempt {
  id: string;
  student: string;
  initials: string;
  matricule: string;
  status: MonitoredStatus;
  progress: number;
  progressLabel: string;
  signal: string;
  note?: string;
}

export interface MonitorState {
  courseLabel: string;
  quizLabel: string;
  activeCount: number;
  submittedCount: number;
  excludedCount: number;
  integrity: number;
  alerts: number;
  attempts: MonitoredAttempt[];
}

export const DEFAULT_MONITOR: MonitorState = {
  courseLabel: "Devoir 1 · MD301 · Promotion 2024",
  quizLabel: "Devoir 1",
  activeCount: 3,
  submittedCount: 18,
  excludedCount: 1,
  integrity: 96,
  alerts: 1,
  attempts: [
    {
      id: "attempt-aminata",
      student: "Aminata Sawadogo",
      initials: "AS",
      matricule: "2024-0412",
      status: "active",
      progress: 60,
      progressLabel: "Q12/20 · 60 %",
      signal: "En ligne · Signal optimal (28 ms)",
    },
    {
      id: "attempt-ibrahim",
      student: "Ibrahim Koné",
      initials: "IK",
      matricule: "2024-0388",
      status: "excluded",
      progress: 45,
      progressLabel: "Q9/20 · 45 %",
      signal: "Connecté · Chrome Mobile",
      note: "2 sorties [Alerte]",
    },
    {
      id: "attempt-esther",
      student: "Esther Ouattara",
      initials: "EO",
      matricule: "2024-0202",
      status: "active",
      progress: 25,
      progressLabel: "Q5/20 · 25 %",
      signal: "Tentative de reconnexion auto...",
      note: "sans signal 40 s [Coupure]",
    },
    {
      id: "attempt-fatoumata",
      student: "Fatoumata Bance",
      initials: "FB",
      matricule: "2024-0401",
      status: "submitted",
      progress: 100,
      progressLabel: "20/20 · Remise 09:58",
      signal: "Copie en attente de correction",
    },
  ],
};

export interface CourseMember {
  id: string;
  name: string;
  initials: string;
  matricule: string;
  group: string;
  status: "active" | "pending";
  detail: string;
  average?: string;
  badge?: string;
}

export const DEFAULT_MEMBERS: CourseMember[] = [
  {
    id: "amina",
    name: "Aminata Sawadogo",
    initials: "AS",
    matricule: "2024-0412",
    group: "Groupe A",
    status: "active",
    detail: "Actif · Présente aux 3 quiz",
    average: "18,5/20",
  },
  {
    id: "ibrahim",
    name: "Ibrahim Kone",
    initials: "IK",
    matricule: "2024-0388",
    group: "Groupe B",
    status: "active",
    detail: "Actif · 2 quiz complétés",
  },
  {
    id: "fatoumata",
    name: "Fatoumata Bance",
    initials: "FB",
    matricule: "2024-0401",
    group: "Groupe A",
    status: "active",
    detail: "Actif · 3 quiz complétés",
    badge: "Top 5 %",
  },
  {
    id: "souleymane",
    name: "Souleyamane Ouedraogo",
    initials: "SO",
    matricule: "2024-0395",
    group: "Groupe C",
    status: "active",
    detail: "Actif · 1 évaluation en cours",
  },
  {
    id: "aicha",
    name: "Aicha Diallo",
    initials: "AD",
    matricule: "2024-0420",
    group: "Groupe B",
    status: "pending",
    detail: "En attente de validation",
  },
];

export function normalizeMembers(raw: unknown): CourseMember[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  return list.map((entry, index) => {
    const item = recordOf(entry) ?? {};
    const name = textOf(item.name, "Étudiant");
    return {
      id: textOf(item.id ?? item._id, `member-${index}`),
      name,
      initials: textOf(item.initials, name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()),
      matricule: textOf(item.matricule ?? item.studentNumber, "—"),
      group: textOf(item.group, "Groupe A"),
      status: textOf(item.status) === "pending" ? "pending" : "active",
      detail: textOf(item.detail, "Actif"),
      average: textOf(item.average) || undefined,
      badge: textOf(item.badge) || undefined,
    };
  });
}

export interface QuizQuestion {
  id: string;
  type: string;
  points: number;
  text: string;
  detail: string;
  duration: string;
}

export const DEFAULT_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    type: "Choix unique",
    points: 200,
    text: "Quelle couche contient l'architecture de navigation et les composants de présentation ?",
    detail: "4 options configurées",
    duration: "~ 1 min",
  },
  {
    id: "q2",
    type: "Choix multiple",
    points: 200,
    text: "Sélectionnez les états valides du cycle de vie d'un composant",
    detail: "3 réponses correctes requises",
    duration: "~ 1,5 min",
  },
  {
    id: "q9",
    type: "Question rédigée",
    points: 500,
    text: "Expliquez le rôle architectural d'un Bloc ou d'un ViewModel",
    detail: "Grille d'évaluation textuelle activée",
    duration: "~ 5 min",
  },
];

export function normalizeQuestions(raw: unknown): QuizQuestion[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  return list.map((entry, index) => {
    const item = recordOf(entry) ?? {};
    return {
      id: textOf(item.id ?? item._id, `question-${index}`),
      type: textOf(item.type, "Question"),
      points: numberOf(item.points, 0),
      text: textOf(item.text, "Énoncé de la question"),
      detail: textOf(item.detail, "Options configurées"),
      duration: textOf(item.duration, "~ 1 min"),
    };
  });
}

export interface SessionSummary {
  courseLabel: string;
  quizLabel: string;
  code: string;
  startsAt: string;
  endsAt: string;
  duration: string;
  submitted: number;
  inProgress: number;
  waiting: number;
  total: number;
  successRate: number;
  average: number;
  incidents: number;
  incidentLabel: string;
}

export const DEFAULT_SESSION: SessionSummary = {
  courseLabel: "MD301 · Promo 2026 · Développement mobile",
  quizLabel: "Devoir 1",
  code: "#MOB-88",
  startsAt: "10 déc. 2026 · 09:00",
  endsAt: "11:00 (Durée : 2h00)",
  duration: "00:48:12 restant",
  submitted: 18,
  inProgress: 3,
  waiting: 20,
  total: 42,
  successRate: 78,
  average: 14.2,
  incidents: 1,
  incidentLabel: "Lucas Fontaine · Déconnexion suspecte",
};

export function normalizeLive(raw: unknown): LiveState | null {
  const record = recordOf(raw);
  if (!record) return null;
  const participants = listOf(record.participants);
  const questions = listOf(record.questions);
  if (participants === null && questions === null) return null;
  const defaults = demoLive();
  return {
    ...defaults,
    sessionId: textOf(record.id ?? record.sessionId, defaults.sessionId),
    pin: textOf(record.pin, defaults.pin),
    connectedCount: numberOf(record.connectedCount ?? record.participantsCount, defaults.connectedCount),
    totalCount: numberOf(record.totalCount, defaults.totalCount),
    ...(participants !== null
      ? {
          participants: participants.map((entry, index) => {
            const item = recordOf(entry) ?? {};
            return {
              id: textOf(item.id ?? item._id, `participant-${index}`),
              initials: textOf(item.initials, "??"),
              name: textOf(item.name, "Participant"),
              status: textOf(item.status, "Connecté"),
              connected: item.connected !== false,
            };
          }),
        }
      : {}),
    ...(questions !== null
      ? {
          questions: questions.map((entry, index) => {
            const item = recordOf(entry) ?? {};
            const options = listOf(item.options) ?? [];
            return {
              index: numberOf(item.index, index + 1),
              total: numberOf(item.total, questions.length),
              text: textOf(item.text, "Question en direct"),
              topic: textOf(item.topic, ""),
              points: numberOf(item.points, 100),
              correctIds: Array.isArray(item.correctOptionIds)
                ? item.correctOptionIds.map((value) => textOf(value))
                : [],
              options: options.map((option, optionIndex) => {
                const answer = recordOf(option) ?? {};
                return {
                  id: textOf(answer.id ?? answer._id, String.fromCharCode(65 + optionIndex)),
                  label: textOf(answer.label ?? answer.text, "Option"),
                  detail: textOf(answer.detail, ""),
                  votes: numberOf(answer.votes ?? answer.count, 0),
                };
              }),
            };
          }),
        }
      : {}),
  };
}
