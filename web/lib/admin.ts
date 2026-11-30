/**
 * Données et accès API de l'espace administrateur d'établissement.
 *
 * Les routes /admin du contrat (docs/06-api-contract.md §SHOULD) ne sont pas
 * encore disponibles. Chaque lecture tente donc l'API via apiFetch, puis replie
 * sur les données de démonstration du Lycée Demo avec un message explicite.
 * Les mutations suivent le même principe : envoi à l'API quand c'est possible,
 * sinon application dans un store local (localStorage) clairement identifié.
 * Aucun secret ni identifiant réel n'est utilisé ici.
 */

import { apiFetch, errorMessage } from "./api";

export type TeacherStatus = "active" | "pending";
export type SheetStatus = "new" | "read" | "archived";
export type BandTone = "excellent" | "good" | "pass" | "fail";

export interface Programme {
  id: string;
  name: string;
  code: string;
  classes: number;
  students: number;
}

export interface Cohort {
  id: string;
  name: string;
  year: string;
  classes: number;
  students: number;
}

export interface AdminClass {
  id: string;
  name: string;
  programme: string;
  cohort: string;
  students: number;
  mainTeacher: string;
}

export interface AdminTeacher {
  id: string;
  name: string;
  email: string;
  status: TeacherStatus;
  subject: string;
  assignments: string[];
  lastConnection: string;
  invitedAt: string;
  expiresInDays: number;
}

export interface ScaleBand {
  id: string;
  min: number;
  grade: string;
  result: string;
  mention: string;
  tone: BandTone;
}

export interface SheetVersion {
  version: string;
  date: string;
  author: string;
  state: string;
}

export interface GradeSheet {
  id: string;
  courseCode: string;
  title: string;
  level: string;
  version: string;
  date: string;
  teacher: string;
  status: SheetStatus;
  validation: string;
  collectionRate: number;
  versions: SheetVersion[];
}

export interface AdminStats {
  school: string;
  teachers: number;
  classes: number;
  students: number;
  invitations: number;
  newSheets: number;
  collectionRate: number;
  cohort: string;
}

/**
 * Valeurs cohérentes avec les frames AD-05 et AD-07 : 14 enseignants actifs,
 * 4 invitations en attente, 6 classes et 2 relevés à vérifier. AD-01/AD-02
 * étant absentes des exports, leurs compteurs sont déduits de ces écrans.
 */
export const DEMO_PROGRAMMES: Programme[] = [
  { id: "prog-info", name: "Informatique", code: "INFO", classes: 4, students: 143 },
  { id: "prog-marketing", name: "Marketing Digital", code: "MKT", classes: 1, students: 28 },
  { id: "prog-bd", name: "Bases de Données", code: "BD", classes: 1, students: 31 },
];

export const DEMO_COHORTS: Cohort[] = [
  { id: "cohort-2026", name: "Promotion 2026", year: "2026", classes: 4, students: 149 },
  { id: "cohort-2025", name: "Promotion 2025", year: "2025", classes: 2, students: 53 },
];

export const DEMO_CLASSES: AdminClass[] = [
  { id: "class-l3-info", name: "L3 Informatique 2026", programme: "Informatique", cohort: "2026", students: 42, mainTeacher: "Salif Ouedraogo" },
  { id: "class-l2-info", name: "L2 Informatique 2026", programme: "Informatique", cohort: "2026", students: 38, mainTeacher: "Mariam Touré" },
  { id: "class-l1-info", name: "L1 Informatique 2026", programme: "Informatique", cohort: "2026", students: 34, mainTeacher: "Adama Kaboré" },
  { id: "class-l3-marketing", name: "L3 Marketing Digital 2026", programme: "Marketing Digital", cohort: "2026", students: 28, mainTeacher: "Prof. M. Laurent" },
  { id: "class-l2-bd", name: "L2 Bases de Données 2025", programme: "Bases de Données", cohort: "2025", students: 31, mainTeacher: "Karim Nasséré" },
  { id: "class-terminale-s1", name: "Terminale S1", programme: "Informatique", cohort: "2025", students: 22, mainTeacher: "Fatou Diallo" },
];

/** Noms burkinabè cohérents avec le contexte de démonstration (Lycée Demo). */
export const DEMO_TEACHERS: AdminTeacher[] = [
  {
    id: "teacher-salif",
    name: "Salif Ouedraogo",
    email: "salif.o@evalio.fr",
    status: "active",
    subject: "Informatique",
    assignments: ["MD301 - L3 CS", "MD201 - L2 CS"],
    lastConnection: "Aujourd'hui à 08h42",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-mariam",
    name: "Mariam Touré",
    email: "m.toure@evalio.fr",
    status: "active",
    subject: "Physique-Chimie",
    assignments: ["PC101 - Terminale S1", "PC201 - L2 Info", "PC301 - L3 Info", "PC102 - Terminale S2"],
    lastConnection: "Hier à 17h05",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-adama",
    name: "Adama Kaboré",
    email: "a.kabore@evalio.fr",
    status: "active",
    subject: "Mathématiques",
    assignments: ["MD101 - L1 Info", "MD201 - L2 CS"],
    lastConnection: "Il y a 2 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-fatou",
    name: "Fatou Diallo",
    email: "f.diallo@evalio.fr",
    status: "active",
    subject: "Bases de Données",
    assignments: ["DB210 - L2 CS"],
    lastConnection: "Il y a 3 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-karim",
    name: "Karim Nasséré",
    email: "k.nassere@evalio.fr",
    status: "active",
    subject: "Marketing Digital",
    assignments: ["MK301 - L3 Marketing"],
    lastConnection: "Il y a 4 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-jean",
    name: "Jean Sawadogo",
    email: "j.sawadogo@evalio.fr",
    status: "active",
    subject: "Informatique",
    assignments: ["MD301 - L3 CS"],
    lastConnection: "Il y a 5 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-amelie",
    name: "Amélie Kiendrebeogo",
    email: "a.kiendrebeogo@evalio.fr",
    status: "active",
    subject: "Mathématiques",
    assignments: ["MD101 - L1 Info", "MD301 - L3 CS"],
    lastConnection: "Il y a 6 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-moussa",
    name: "Moussa Koné",
    email: "m.kone@evalio.fr",
    status: "active",
    subject: "Physique-Chimie",
    assignments: ["PC101 - Terminale S1"],
    lastConnection: "Il y a 8 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-ramata",
    name: "Ramata Sanogo",
    email: "r.sanogo@evalio.fr",
    status: "active",
    subject: "Français",
    assignments: ["FR101 - L1 Info", "FR201 - L2 Info"],
    lastConnection: "Il y a 9 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-boubacar",
    name: "Boubacar Traoré",
    email: "b.traore@evalio.fr",
    status: "active",
    subject: "Informatique",
    assignments: ["MD201 - L2 CS", "MD301 - L3 CS"],
    lastConnection: "Il y a 11 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-znaga",
    name: "Zanga Ouedraogo",
    email: "z.ouedraogo@evalio.fr",
    status: "active",
    subject: "Bases de Données",
    assignments: ["DB210 - L2 CS"],
    lastConnection: "Il y a 12 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-aicha",
    name: "Aïcha Koffi",
    email: "a.koffi@evalio.fr",
    status: "active",
    subject: "Anglais",
    assignments: ["AN101 - L1 Info"],
    lastConnection: "Il y a 14 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-seydou",
    name: "Seydou Bambara",
    email: "s.bambara@evalio.fr",
    status: "active",
    subject: "Mathématiques",
    assignments: ["MD101 - L1 Info"],
    lastConnection: "Il y a 15 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "teacher-nadège",
    name: "Nadège Millogo",
    email: "n.millogo@evalio.fr",
    status: "active",
    subject: "Informatique",
    assignments: ["MD301 - L3 CS", "MD201 - L2 CS"],
    lastConnection: "Il y a 16 jours",
    invitedAt: "",
    expiresInDays: 0,
  },
  {
    id: "invite-diallo",
    name: "t.diallo@example.org",
    email: "t.diallo@example.org",
    status: "pending",
    subject: "Informatique",
    assignments: ["MD201 - L2 CS"],
    lastConnection: "",
    invitedAt: "Invitation envoyée il y a 2 jours",
    expiresInDays: 5,
  },
  {
    id: "invite-nassere",
    name: "k.nasser@sciences-bf.org",
    email: "k.nasser@sciences-bf.org",
    status: "pending",
    subject: "Mathématiques",
    assignments: ["MD301 - L3 CS"],
    lastConnection: "",
    invitedAt: "Invitation envoyée ce matin",
    expiresInDays: 7,
  },
  {
    id: "invite-ouattara",
    name: "s.ouattara@example.org",
    email: "s.ouattara@example.org",
    status: "pending",
    subject: "Physique-Chimie",
    assignments: ["PC101 - Terminale S1"],
    lastConnection: "",
    invitedAt: "Invitation envoyée hier",
    expiresInDays: 6,
  },
  {
    id: "invite-kaboré",
    name: "r.kabore@example.org",
    email: "r.kabore@example.org",
    status: "pending",
    subject: "Bases de Données",
    assignments: ["DB210 - L2 CS"],
    lastConnection: "",
    invitedAt: "Invitation envoyée il y a 3 jours",
    expiresInDays: 4,
  },
];

export const DEMO_SCALE: ScaleBand[] = [
  { id: "band-a", min: 17, grade: "A", result: "Réussi", mention: "Admis (Félicitations)", tone: "excellent" },
  { id: "band-b", min: 14, grade: "B", result: "Réussi", mention: "Admis avec Mention", tone: "good" },
  { id: "band-d", min: 10, grade: "D", result: "Réussi", mention: "Validation du module", tone: "pass" },
  { id: "band-f", min: 0, grade: "F", result: "Échec", mention: "Rattrapage requis", tone: "fail" },
];

export const DEMO_SHEETS: GradeSheet[] = [
  {
    id: "sheet-md301",
    courseCode: "MD301",
    title: "Marketing Digital",
    level: "Licence 3",
    version: "v2",
    date: "16 déc. 2024",
    teacher: "Prof. M. Laurent",
    status: "new",
    validation: "Validé partiellement",
    collectionRate: 85,
    versions: [
      { version: "v2", date: "16 déc. 2024", author: "Prof. M. Laurent", state: "Nouvelle version transmise" },
      { version: "v1", date: "9 déc. 2024", author: "Prof. M. Laurent", state: "Version initiale" },
    ],
  },
  {
    id: "sheet-db210",
    courseCode: "DB210",
    title: "Bases de Données",
    level: "Licence 2",
    version: "v1",
    date: "9 déc. 2024",
    teacher: "Fatou Diallo",
    status: "read",
    validation: "Validé partiellement",
    collectionRate: 72,
    versions: [
      { version: "v1", date: "9 déc. 2024", author: "Fatou Diallo", state: "Relevé consulté" },
    ],
  },
  {
    id: "sheet-md201",
    courseCode: "MD201",
    title: "Algorithmique",
    level: "Licence 2",
    version: "v1",
    date: "2 déc. 2024",
    teacher: "Salif Ouedraogo",
    status: "archived",
    validation: "Archivé",
    collectionRate: 100,
    versions: [
      { version: "v1", date: "2 déc. 2024", author: "Salif Ouedraogo", state: "Archivé après validation" },
    ],
  },
  {
    id: "sheet-pc101",
    courseCode: "PC101",
    title: "Physique-Chimie",
    level: "Terminale S1",
    version: "v3",
    date: "28 nov. 2024",
    teacher: "Mariam Touré",
    status: "archived",
    validation: "Archivé",
    collectionRate: 96,
    versions: [
      { version: "v3", date: "28 nov. 2024", author: "Mariam Touré", state: "Correction de la version v2" },
      { version: "v2", date: "21 nov. 2024", author: "Mariam Touré", state: "Deuxième transmission" },
      { version: "v1", date: "14 nov. 2024", author: "Mariam Touré", state: "Version initiale" },
    ],
  },
  {
    id: "sheet-fr101",
    courseCode: "FR101",
    title: "Français",
    level: "Licence 1",
    version: "v1",
    date: "20 nov. 2024",
    teacher: "Ramata Sanogo",
    status: "read",
    validation: "En attente du jury",
    collectionRate: 64,
    versions: [
      { version: "v1", date: "20 nov. 2024", author: "Ramata Sanogo", state: "Relevé consulté" },
    ],
  },
];

/** État local persistant des écrans administrateur (démonstration uniquement). */
export interface AdminState {
  programmes: Programme[];
  cohorts: Cohort[];
  classes: AdminClass[];
  teachers: AdminTeacher[];
  scale: ScaleBand[];
  sheets: GradeSheet[];
}

const DEMO_STATE_KEY = "evalio.admin.demoState";

function cloneDefaults(): AdminState {
  return {
    programmes: DEMO_PROGRAMMES.map((item) => ({ ...item })),
    cohorts: DEMO_COHORTS.map((item) => ({ ...item })),
    classes: DEMO_CLASSES.map((item) => ({ ...item })),
    teachers: DEMO_TEACHERS.map((item) => ({ ...item, assignments: [...item.assignments] })),
    scale: DEMO_SCALE.map((item) => ({ ...item })),
    sheets: DEMO_SHEETS.map((item) => ({ ...item, versions: item.versions.map((v) => ({ ...v })) })),
  };
}

export function readAdminState(): AdminState {
  if (typeof window === "undefined") return cloneDefaults();
  try {
    const raw = window.localStorage.getItem(DEMO_STATE_KEY);
    if (raw === null) return cloneDefaults();
    const parsed = JSON.parse(raw) as Partial<AdminState>;
    const defaults = cloneDefaults();
    return {
      programmes: Array.isArray(parsed.programmes) ? parsed.programmes : defaults.programmes,
      cohorts: Array.isArray(parsed.cohorts) ? parsed.cohorts : defaults.cohorts,
      classes: Array.isArray(parsed.classes) ? parsed.classes : defaults.classes,
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : defaults.teachers,
      scale: Array.isArray(parsed.scale) ? parsed.scale : defaults.scale,
      sheets: Array.isArray(parsed.sheets) ? parsed.sheets : defaults.sheets,
    };
  } catch {
    return cloneDefaults();
  }
}

export function updateAdminState(change: (state: AdminState) => AdminState): AdminState {
  const next = change(readAdminState());
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(next));
    } catch {
      // Stockage indisponible (navigation privée) : la session mémoire reste utilisable.
    }
  }
  return next;
}

export function demoProgrammes(): Programme[] {
  return readAdminState().programmes;
}

export function demoCohorts(): Cohort[] {
  return readAdminState().cohorts;
}

export function demoClasses(): AdminClass[] {
  return readAdminState().classes;
}

export function demoTeachers(): AdminTeacher[] {
  return readAdminState().teachers;
}

/** L'AD-05 sépare les enseignants validés des invitations en attente. */
export function demoActiveTeachers(): AdminTeacher[] {
  return demoTeachers().filter((item) => item.status === "active");
}

export function demoPendingTeachers(): AdminTeacher[] {
  return demoTeachers().filter((item) => item.status === "pending");
}

export function demoScale(): ScaleBand[] {
  return readAdminState().scale;
}

export function demoSheets(): GradeSheet[] {
  return readAdminState().sheets;
}

/** Compteurs agrégés de l'AD-01, calculés depuis le store pour rester cohérents. */
export function demoStats(): AdminStats {
  const state = readAdminState();
  return {
    school: "Lycée Demo",
    teachers: state.teachers.filter((item) => item.status === "active").length,
    classes: state.classes.length,
    students: state.classes.reduce((total, item) => total + item.students, 0),
    invitations: state.teachers.filter((item) => item.status === "pending").length,
    newSheets: state.sheets.filter((item) => item.status === "new").length,
    collectionRate: state.sheets.length === 0
      ? 0
      : Math.round(state.sheets.reduce((total, item) => total + item.collectionRate, 0) / state.sheets.length),
    cohort: "Collecte S1",
  };
}

/* -------------------------------------------------------------------------- */
/* Normalisation tolérante des réponses API (aucun secret lu ou stocké).        */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function textOf(value: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const found = value[key];
    if (typeof found === "string" && found.trim() !== "") return found.trim();
    if (typeof found === "number") return String(found);
  }
  return "";
}

function numberOf(value: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const found = value[key];
    if (typeof found === "number" && Number.isFinite(found)) return found;
    if (typeof found === "string" && found.trim() !== "" && Number.isFinite(Number(found))) return Number(found);
  }
  return 0;
}

function listOf(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (isRecord(raw)) {
    for (const key of ["items", "data", "results", "programmes", "cohorts", "classes", "teachers", "invitations", "scale", "bands", "gradeSheets", "sheets"]) {
      if (Array.isArray(raw[key])) return raw[key] as unknown[];
    }
  }
  return null;
}

/** Fabrique un normaliseur de liste à partir d'un normaliseur d'élément. */
export function normalizeList<T>(normalize: (raw: unknown) => T | null): (raw: unknown) => T[] | null {
  return (raw) => {
    const list = listOf(raw);
    if (list === null) return null;
    const values: T[] = [];
    for (const item of list) {
      const value = normalize(item);
      if (value !== null) values.push(value);
    }
    return values;
  };
}

function toneOf(raw: Record<string, unknown>): BandTone {
  const tone = textOf(raw, "tone", "result", "label").toLowerCase();
  if (tone.includes("échec") || tone.includes("echec") || tone.includes("fail") || tone.includes("rattrap")) return "fail";
  if (tone.includes("félicitation") || tone.includes("felicitation") || tone.includes("très bien") || tone.includes("excellent")) return "excellent";
  if (tone.includes("mention") || tone.includes("bien")) return "good";
  return "pass";
}

export function normalizeProgramme(raw: unknown): Programme | null {
  if (!isRecord(raw)) return null;
  const name = textOf(raw, "name", "label", "title");
  if (name === "") return null;
  return {
    id: textOf(raw, "id", "_id", "programmeId") || name,
    name,
    code: textOf(raw, "code", "shortName") || name.slice(0, 3).toUpperCase(),
    classes: numberOf(raw, "classes", "classesCount"),
    students: numberOf(raw, "students", "studentsCount", "eleves"),
  };
}

export function normalizeCohort(raw: unknown): Cohort | null {
  if (!isRecord(raw)) return null;
  const name = textOf(raw, "name", "label", "title");
  if (name === "") return null;
  return {
    id: textOf(raw, "id", "_id", "cohortId") || name,
    name,
    year: textOf(raw, "year", "promotion", "cohort") || name,
    classes: numberOf(raw, "classes", "classesCount"),
    students: numberOf(raw, "students", "studentsCount", "eleves"),
  };
}

export function normalizeClass(raw: unknown): AdminClass | null {
  if (!isRecord(raw)) return null;
  const name = textOf(raw, "name", "label", "title");
  if (name === "") return null;
  const programme = isRecord(raw.programme) ? raw.programme : null;
  const cohort = isRecord(raw.cohort) ? raw.cohort : null;
  return {
    id: textOf(raw, "id", "_id", "classId") || name,
    name,
    programme: textOf(raw, "programmeName") || (programme ? textOf(programme, "name", "label") : "") || textOf(raw, "filiere", "track"),
    cohort: textOf(raw, "cohortName") || (cohort ? textOf(cohort, "name", "year") : "") || textOf(raw, "promotion"),
    students: numberOf(raw, "students", "studentsCount", "eleves"),
    mainTeacher: textOf(raw, "mainTeacher", "teacherName", "professeur"),
  };
}

export function normalizeTeacher(raw: unknown): AdminTeacher | null {
  if (!isRecord(raw)) return null;
  const email = textOf(raw, "email");
  const name = textOf(raw, "name", "fullName") ||
    `${textOf(raw, "firstName", "prenom")} ${textOf(raw, "lastName", "nom")}`.trim();
  if (email === "" && name === "") return null;
  const statusRaw = textOf(raw, "status", "state").toLowerCase();
  const assignments = Array.isArray(raw.assignments)
    ? (raw.assignments as unknown[]).map((item) => {
        if (typeof item === "string") return item;
        return isRecord(item)
          ? `${textOf(item, "courseCode", "code", "label")} - ${textOf(item, "className", "class", "classLabel")}`.trim()
          : "";
      }).filter((item) => item !== "")
    : [];
  return {
    id: textOf(raw, "id", "_id", "teacherId", "invitationId") || email,
    name: name || email,
    email,
    status: statusRaw.includes("pending") || statusRaw.includes("attente") ? "pending" : "active",
    subject: textOf(raw, "subject", "discipline", "specialty"),
    assignments,
    lastConnection: textOf(raw, "lastConnection", "lastLoginAt", "lastSeen"),
    invitedAt: textOf(raw, "invitedAt", "createdAt", "sentAt"),
    expiresInDays: numberOf(raw, "expiresInDays", "daysLeft"),
  };
}

export function normalizeScale(raw: unknown): ScaleBand[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  const bands: ScaleBand[] = [];
  for (const item of list) {
    if (!isRecord(item)) continue;
    const grade = textOf(item, "grade", "letter", "code");
    if (grade === "") continue;
    bands.push({
      id: textOf(item, "id", "_id") || grade,
      min: numberOf(item, "min", "minScore", "threshold", "seuil"),
      grade,
      result: textOf(item, "result", "outcome", "Decision", "decision") || "Réussi",
      mention: textOf(item, "mention", "label", "description", "appreciation"),
      tone: toneOf(item),
    });
  }
  return bands.length === 0 ? null : bands;
}

export function normalizeSheets(raw: unknown): GradeSheet[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  const sheets: GradeSheet[] = [];
  for (const item of list) {
    if (!isRecord(item)) continue;
    const courseCode = textOf(item, "courseCode", "code", "course", "courseLabel");
    if (courseCode === "") continue;
    const statusRaw = textOf(item, "status", "state").toLowerCase();
    const versions: SheetVersion[] = Array.isArray(item.versions)
      ? (item.versions as unknown[]).filter(isRecord).map((entry) => ({
          version: textOf(entry, "version", "label"),
          date: textOf(entry, "date", "createdAt", "sentAt"),
          author: textOf(entry, "author", "teacher", "by"),
          state: textOf(entry, "state", "label", "status"),
        }))
      : [];
    sheets.push({
      id: textOf(item, "id", "_id", "sheetId") || courseCode,
      courseCode,
      title: textOf(item, "title", "courseTitle", "name") || courseCode,
      level: textOf(item, "level", "cohort", "promotion"),
      version: textOf(item, "version", "currentVersion") || versions[0]?.version || "v1",
      date: textOf(item, "date", "sentAt", "createdAt", "transmittedAt"),
      teacher: textOf(item, "teacher", "teacherName", "author", "by"),
      status: statusRaw.includes("archiv") ? "archived" : statusRaw.includes("read") || statusRaw.includes("lu") ? "read" : "new",
      validation: textOf(item, "validation", "validationState", "state"),
      collectionRate: numberOf(item, "collectionRate", "rate", "completion"),
      versions,
    });
  }
  return sheets;
}

export function normalizeStats(raw: unknown): AdminStats | null {
  if (!isRecord(raw)) return null;
  const counters = isRecord(raw.counters) ? raw.counters : raw;
  const defaults = demoStats();
  return {
    ...defaults,
    teachers: numberOf(counters, "teachers", "teachersCount", "enseignants") || defaults.teachers,
    classes: numberOf(counters, "classes", "classesCount") || defaults.classes,
    students: numberOf(counters, "students", "studentsCount", "eleves") || defaults.students,
    invitations: numberOf(counters, "invitations", "pendingInvitations") || defaults.invitations,
    newSheets: numberOf(counters, "newSheets", "sheetsToReview") || defaults.newSheets,
    collectionRate: numberOf(counters, "collectionRate", "rate") || defaults.collectionRate,
  };
}

/* -------------------------------------------------------------------------- */
/* Accès API avec repli démonstration et message explicite.                    */
/* -------------------------------------------------------------------------- */

export interface AdminResult<T> {
  value: T;
  source: "api" | "demo";
  /** Vide quand l'API a répondu ; sinon raison du repli sur les données de démo. */
  notice: string;
}

function withTimeout(init: RequestInit): RequestInit {
  const factory = (AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal }).timeout;
  if (typeof factory !== "function") return init;
  return { ...init, signal: factory(3500) };
}

/** Lecture : tente l'API, normalise, puis replie sur la démo si besoin. */
export async function fetchAdmin<T>(
  path: string,
  normalize: (raw: unknown) => T | null,
  demo: () => T,
): Promise<AdminResult<T>> {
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

/** Mutation : envoi à l'API quand c'est possible, sinon application locale. */
export async function mutateAdmin<T>(
  path: string,
  init: RequestInit,
  applyDemo: () => T,
  readBack?: (raw: unknown) => T | null,
): Promise<AdminResult<T>> {
  try {
    const raw = await apiFetch<unknown>(path, withTimeout(init));
    if (readBack !== undefined) {
      const value = readBack(raw);
      if (value !== null) return { value, source: "api", notice: "" };
    }
    return {
      value: applyDemo(),
      source: "api",
      notice: "Mutation envoyée à l'API. Détail local actualisé.",
    };
  } catch (caught) {
    return {
      value: applyDemo(),
      source: "demo",
      notice: `API indisponible (${errorMessage(caught)}) — changement enregistré en mode démonstration.`,
    };
  }
}
