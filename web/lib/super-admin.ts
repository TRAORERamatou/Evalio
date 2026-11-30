/**
 * Données et accès API du dashboard super-administrateur.
 *
 * Les routes /super sont encore en cours d'implémentation côté backend (PR #28).
 * Chaque lecture tente donc l'API via apiFetch, puis replie sur des données de
 * démonstration avec un message d'erreur explicite. Les mutations suivent le
 * même principe : elles sont envoyées à l'API quand c'est possible et
 * enregistrées dans un store local (localStorage) en mode démonstration.
 * Aucune note ni donnée d'évaluation individuelle n'est exposée ici.
 */

import { apiFetch, errorMessage } from "./api";

export type SchoolStatus = "active" | "suspended";
export type SchoolType = "collège" | "lycée" | "supérieur";
export type AccountRole = "student" | "teacher" | "admin" | "super_admin";

export interface SuperSchool {
  id: string;
  name: string;
  rne: string;
  city: string;
  type: SchoolType;
  status: SchoolStatus;
  teachers: number;
  students: number;
  courses: number;
  adminName: string;
  adminEmail: string;
  adminRole: string;
  adminLastSeen: string;
  sso: boolean;
  gradingScale: string;
  quotaUsed: number;
  quotaTotal: number;
}

export interface UserSession {
  device: string;
  place: string;
  ip: string;
  started: string;
}

export interface SuperUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: AccountRole;
  roleLabel: string;
  schoolId: string;
  schoolName: string;
  schoolRne: string;
  schoolRegion: string;
  isActive: boolean;
  lastConnection: string;
  deactivatedNote: string;
  cycle: string;
  ssoProvider: string;
  sessions: UserSession[];
}

export interface SuperAuditLog {
  id: string;
  action: string;
  badge: string;
  category: "governance" | "access";
  target: string;
  actor: string;
  description: string;
  date: string;
  time: string;
}

export interface SuperStats {
  schools: number;
  schoolsDelta: string;
  usersTotal: number;
  usersDirectory: number;
  activeUsers: number;
  inactiveUsers: number;
  admins: number;
  teachers: number;
  students: number;
  teachersDirectory: number;
  studentsDirectory: number;
  courses: number;
  sessionsPerWeek: number;
  sessionsTrend: string;
  availability: string;
  latencyMs: number;
  compliance: string;
  status: string;
}

/** Valeurs des frames SA-01 à SA-09 (écrans live Flutter équivalents). */
export const DEMO_STATS: SuperStats = {
  schools: 4,
  schoolsDelta: "+1 ce mois",
  usersTotal: 128,
  usersDirectory: 129,
  activeUsers: 122,
  inactiveUsers: 6,
  admins: 8,
  teachers: 32,
  students: 88,
  teachersDirectory: 26,
  studentsDirectory: 94,
  courses: 37,
  sessionsPerWeek: 214,
  sessionsTrend: "Stable",
  availability: "99.98%",
  latencyMs: 28,
  compliance: "RGPD • ISO/EC 27001",
  status: "OPTIMAL",
};

export const DEMO_SCHOOLS: SuperSchool[] = [
  {
    id: "school-lycee-demo",
    name: "Lycée Demo",
    rne: "0751234X",
    city: "Paris, France",
    type: "lycée",
    status: "active",
    teachers: 12,
    students: 86,
    courses: 14,
    adminName: "Mme Zongo",
    adminEmail: "zongo.admin@lycee-demo.example.org",
    adminRole: "Proviseure Adjointe • Admin Principal",
    adminLastSeen: "Connecté il y a 2h",
    sso: true,
    gradingScale: "Standard national français",
    quotaUsed: 2,
    quotaTotal: 3,
  },
  {
    id: "school-college-test",
    name: "Collège Test",
    rne: "0699876Y",
    city: "Lyon, France",
    type: "collège",
    status: "active",
    teachers: 8,
    students: 54,
    courses: 9,
    adminName: "M. Diop",
    adminEmail: "diop.admin@college-test.example.org",
    adminRole: "Principal • Admin Principal",
    adminLastSeen: "Connecté il y a 1j",
    sso: true,
    gradingScale: "Standard national français",
    quotaUsed: 1,
    quotaTotal: 3,
  },
  {
    id: "school-ecole-pilote",
    name: "École Pilote",
    rne: "0334521Z",
    city: "Bordeaux, France",
    type: "collège",
    status: "suspended",
    teachers: 4,
    students: 22,
    courses: 3,
    adminName: "M. Traoré",
    adminEmail: "traore.admin@ecole-pilote.example.org",
    adminRole: "Directeur • Admin Principal",
    adminLastSeen: "Dernière connexion le 3 nov.",
    sso: false,
    gradingScale: "Barème local",
    quotaUsed: 1,
    quotaTotal: 3,
  },
];

export const DEMO_USERS: SuperUser[] = [
  {
    id: "user-amiata-sawadogo",
    firstName: "Aminata",
    lastName: "Sawadogo",
    email: "a.sawadogo@lycee-demo.org",
    role: "student",
    roleLabel: "Étudiante",
    schoolId: "school-lycee-demo",
    schoolName: "Lycée Demo",
    schoolRne: "0751234X",
    schoolRegion: "Académie de Paris",
    isActive: true,
    lastConnection: "10 déc. 2024 à 08:55",
    deactivatedNote: "",
    cycle: "Cycle Terminal",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [
      {
        device: "Android Pixel 7",
        place: "Paris, FR",
        ip: "194.214.120.45",
        started: "Démarrée il y a 2h",
      },
    ],
  },
  {
    id: "user-salif-ouedraogo",
    firstName: "Salif",
    lastName: "Ouedraogo",
    email: "s.ouedraogo@lycee-demo.org",
    role: "teacher",
    roleLabel: "Enseignant",
    schoolId: "school-lycee-demo",
    schoolName: "Lycée Demo (Term)",
    schoolRne: "0751234X",
    schoolRegion: "Académie de Paris",
    isActive: true,
    lastConnection: "hier à 14h20",
    deactivatedNote: "",
    cycle: "Terminale",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-compte-test",
    firstName: "Compte",
    lastName: "Test",
    email: "compte.demo@lycee-demo.org",
    role: "admin",
    roleLabel: "Compte de démonstration",
    schoolId: "school-lycee-demo",
    schoolName: "Lycée Demo",
    schoolRne: "0751234X",
    schoolRegion: "Académie de Paris",
    isActive: false,
    lastConnection: "1 nov. 2024 à 09:42",
    deactivatedNote: "Désactivé le 1 nov. par Super Admin",
    cycle: "—",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-mme-zongo",
    firstName: "Mme",
    lastName: "Zongo",
    email: "zongo.admin@lycee-demo.example.org",
    role: "admin",
    roleLabel: "Administratrice d'établissement",
    schoolId: "school-lycee-demo",
    schoolName: "Lycée Demo",
    schoolRne: "0751234X",
    schoolRegion: "Académie de Paris",
    isActive: true,
    lastConnection: "il y a 2h",
    deactivatedNote: "",
    cycle: "—",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-ibrahim-kone",
    firstName: "Ibrahim",
    lastName: "Koné",
    email: "i.kone@lycee-demo.org",
    role: "teacher",
    roleLabel: "Enseignant",
    schoolId: "school-lycee-demo",
    schoolName: "Lycée Demo",
    schoolRne: "0751234X",
    schoolRegion: "Académie de Paris",
    isActive: true,
    lastConnection: "8 déc. 2024 à 16h10",
    deactivatedNote: "",
    cycle: "Mathématiques",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-fatou-diallo",
    firstName: "Fatou",
    lastName: "Diallo",
    email: "f.diallo@college-test.org",
    role: "student",
    roleLabel: "Étudiante",
    schoolId: "school-college-test",
    schoolName: "Collège Test",
    schoolRne: "0699876Y",
    schoolRegion: "Académie de Lyon",
    isActive: true,
    lastConnection: "6 déc. 2024 à 11h05",
    deactivatedNote: "",
    cycle: "Cycle Central",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-m-diop",
    firstName: "M.",
    lastName: "Diop",
    email: "diop.admin@college-test.example.org",
    role: "admin",
    roleLabel: "Administrateur d'établissement",
    schoolId: "school-college-test",
    schoolName: "Collège Test",
    schoolRne: "0699876Y",
    schoolRegion: "Académie de Lyon",
    isActive: true,
    lastConnection: "hier à 09h12",
    deactivatedNote: "",
    cycle: "—",
    ssoProvider: "Fédération Nationale EduConnect",
    sessions: [],
  },
  {
    id: "user-jean-ouedraogo",
    firstName: "Jean",
    lastName: "Ouédraogo",
    email: "j.ouedraogo@ecole-pilote.org",
    role: "student",
    roleLabel: "Étudiant",
    schoolId: "school-ecole-pilote",
    schoolName: "École Pilote",
    schoolRne: "0334521Z",
    schoolRegion: "Académie de Bordeaux",
    isActive: false,
    lastConnection: "3 nov. 2024 à 14h15",
    deactivatedNote: "Accès suspendu avec l'établissement",
    cycle: "Cycle Central",
    ssoProvider: "—",
    sessions: [],
  },
];

export const DEMO_LOGS: SuperAuditLog[] = [
  {
    id: "AUD-9842",
    action: "Suspension École Pilote",
    badge: "SUSPENSION",
    category: "governance",
    target: "École Pilote",
    actor: "Par Super Admin (Console)",
    description: "Accès restreint temporaire • 22 étudiants et 4 enseignants déconnectés",
    date: "3 nov. 2024",
    time: "14:15",
  },
  {
    id: "AUD-9839",
    action: "Invitation Lycée Demo",
    badge: "INVITATION",
    category: "governance",
    target: "Lycée Demo",
    actor: "Par Super Admin (Console)",
    description: "Invitation administrateur envoyée à admin2@lycee-demo.example.org",
    date: "2 nov. 2024",
    time: "11:30",
  },
  {
    id: "AUD-9831",
    action: "Désactivation Compte Test",
    badge: "DÉSACTIVATION",
    category: "access",
    target: "Compte Test",
    actor: "Par Super Admin (Console)",
    description: "Fermeture de session immédiate du compte démo • RNE 0334521Z",
    date: "1 nov. 2024",
    time: "09:42",
  },
];

/** État local des démonstrations : persiste les créations/suspensions/invitations. */
interface DemoState {
  schools: SuperSchool[];
  users: SuperUser[];
  logs: SuperAuditLog[];
}

const DEMO_STATE_KEY = "evalio.superAdmin.demoState";

function cloneDefaults(): DemoState {
  return {
    schools: DEMO_SCHOOLS.map((item) => ({ ...item })),
    users: DEMO_USERS.map((item) => ({ ...item, sessions: item.sessions.map((s) => ({ ...s })) })),
    logs: DEMO_LOGS.map((item) => ({ ...item })),
  };
}

export function readDemoState(): DemoState {
  if (typeof window === "undefined") return cloneDefaults();
  try {
    const raw = window.localStorage.getItem(DEMO_STATE_KEY);
    if (raw === null) return cloneDefaults();
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    return {
      schools: Array.isArray(parsed.schools) ? parsed.schools : DEMO_SCHOOLS.map((item) => ({ ...item })),
      users: Array.isArray(parsed.users) ? parsed.users : DEMO_USERS.map((item) => ({ ...item })),
      logs: Array.isArray(parsed.logs) ? parsed.logs : DEMO_LOGS.map((item) => ({ ...item })),
    };
  } catch {
    return cloneDefaults();
  }
}

export function updateDemoState(change: (state: DemoState) => DemoState): DemoState {
  const next = change(readDemoState());
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(next));
    } catch {
      // Stockage indisponible (navigation privée) : la session en mémoire reste utilisable.
    }
  }
  return next;
}

export function demoSchools(): SuperSchool[] {
  return readDemoState().schools;
}

export function demoUsers(): SuperUser[] {
  return readDemoState().users;
}

export function demoLogs(): SuperAuditLog[] {
  return readDemoState().logs;
}

export function makeDemoLog(action: string, badge: string, target: string, description: string, category: SuperAuditLog["category"] = "governance"): SuperAuditLog {
  const now = new Date();
  const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(now);
  const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(now);
  return {
    id: `AUD-${now.getTime().toString().slice(-6)}`,
    action,
    badge,
    category,
    target,
    actor: "Par Super Admin (Console)",
    description,
    date: day,
    time,
  };
}

/* -------------------------------------------------------------------------- */
/* Normalisation des réponses API (champs acceptés larges, aucun secret lu).   */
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
    if (typeof found === "string" && found.trim() !== "" && Number.isFinite(Number(found))) {
      return Number(found);
    }
  }
  return 0;
}

function listOf(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (isRecord(raw)) {
    for (const key of ["items", "data", "results", "schools", "users", "logs"]) {
      if (Array.isArray(raw[key])) return raw[key] as unknown[];
    }
  }
  return null;
}

export function normalizeSchool(raw: unknown): SuperSchool | null {
  if (!isRecord(raw)) return null;
  const name = textOf(raw, "name", "schoolName", "label");
  if (name === "") return null;
  const status = textOf(raw, "status", "state").toLowerCase();
  const type = textOf(raw, "type", "schoolType").toLowerCase();
  const schoolType: SchoolType = type.startsWith("sup") ? "supérieur" : type.startsWith("col") ? "collège" : "lycée";
  const admin = isRecord(raw.admin) ? raw.admin : null;
  const counts = isRecord(raw.counts) ? raw.counts : raw;
  return {
    id: textOf(raw, "id", "_id", "schoolId") || name,
    name,
    rne: textOf(raw, "rne", "code", "identifier", "identifiant"),
    city: textOf(raw, "city", "location", "address", "ville"),
    type: schoolType,
    status: status.includes("suspend") ? "suspended" : "active",
    teachers: numberOf(counts, "teachers", "teachersCount", "enseignants"),
    students: numberOf(counts, "students", "studentsCount", "eleves", "étudiants"),
    courses: numberOf(counts, "courses", "coursesCount", "cours"),
    adminName: admin ? textOf(admin, "name", "firstName") : textOf(raw, "adminName", "administrator"),
    adminEmail: admin ? textOf(admin, "email") : textOf(raw, "adminEmail"),
    adminRole: admin ? textOf(admin, "roleLabel", "role") : textOf(raw, "adminRole"),
    adminLastSeen: textOf(raw, "adminLastSeen", "lastSeen"),
    sso: typeof raw.sso === "boolean" ? raw.sso : true,
    gradingScale: textOf(raw, "gradingScale", "scale") || "Standard national français",
    quotaUsed: numberOf(raw, "quotaUsed", "adminsCount"),
    quotaTotal: numberOf(raw, "quotaTotal", "adminsLimit") || 3,
  };
}

export function normalizeSchools(raw: unknown): SuperSchool[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  const schools: SuperSchool[] = [];
  for (const item of list) {
    const school = normalizeSchool(item);
    if (school !== null) schools.push(school);
  }
  return schools;
}

function roleOf(raw: Record<string, unknown>): AccountRole {
  const role = textOf(raw, "role", "academicRole").toLowerCase();
  if (role.includes("student") || role.includes("étud") || role.includes("etud")) return "student";
  if (role.includes("teacher") || role.includes("enseign")) return "teacher";
  if (role.includes("super")) return "super_admin";
  return "admin";
}

export function normalizeUser(raw: unknown): SuperUser | null {
  if (!isRecord(raw)) return null;
  const email = textOf(raw, "email");
  const firstName = textOf(raw, "firstName", "firstname", "prenom");
  const lastName = textOf(raw, "lastName", "lastname", "nom");
  if (email === "" && firstName === "" && lastName === "") return null;
  const school = isRecord(raw.school) ? raw.school : null;
  const role = roleOf(raw);
  const roleLabel = textOf(raw, "roleLabel") ||
    (role === "student" ? "Étudiant" : role === "teacher" ? "Enseignant" : role === "super_admin" ? "Super Admin" : "Administrateur");
  const isActive = typeof raw.isActive === "boolean" ? raw.isActive : textOf(raw, "status").toLowerCase() !== "suspended";
  const sessions: UserSession[] = Array.isArray(raw.sessions)
    ? (raw.sessions as unknown[]).filter(isRecord).map((item) => ({
        device: textOf(item, "device", "platform"),
        place: textOf(item, "place", "location"),
        ip: textOf(item, "ip"),
        started: textOf(item, "started", "startedAt"),
      }))
    : [];
  return {
    id: textOf(raw, "id", "_id", "userId") || email,
    firstName,
    lastName,
    email,
    role,
    roleLabel,
    schoolId: textOf(raw, "schoolId") || (school ? textOf(school, "id", "_id") : ""),
    schoolName: textOf(raw, "schoolName") || (school ? textOf(school, "name") : "—"),
    schoolRne: textOf(raw, "schoolRne") || (school ? textOf(school, "rne", "code") : ""),
    schoolRegion: textOf(raw, "schoolRegion"),
    isActive,
    lastConnection: textOf(raw, "lastConnection", "lastLoginAt", "lastSeen"),
    deactivatedNote: textOf(raw, "deactivatedNote"),
    cycle: textOf(raw, "cycle", "cohort"),
    ssoProvider: textOf(raw, "ssoProvider"),
    sessions,
  };
}

export function normalizeUsers(raw: unknown): SuperUser[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  const users: SuperUser[] = [];
  for (const item of list) {
    const user = normalizeUser(item);
    if (user !== null) users.push(user);
  }
  return users;
}

export function normalizeLogs(raw: unknown): SuperAuditLog[] | null {
  const list = listOf(raw);
  if (list === null) return null;
  const logs: SuperAuditLog[] = [];
  for (const item of list) {
    if (!isRecord(item)) continue;
    const action = textOf(item, "action", "event", "type");
    if (action === "") continue;
    const category = textOf(item, "category", "group").toLowerCase();
    const when = textOf(item, "createdAt", "timestamp", "date");
    logs.push({
      id: textOf(item, "id", "_id", "auditId"),
      action,
      badge: textOf(item, "badge", "label", "type").toUpperCase(),
      category: category.includes("access") || category.includes("accès") || category.includes("connexion") ? "access" : "governance",
      target: textOf(item, "target", "resource"),
      actor: textOf(item, "actorLabel", "actor") || "Par Super Admin (Console)",
      description: textOf(item, "description", "message", "detail"),
      date: when !== "" ? when : textOf(item, "date"),
      time: textOf(item, "time"),
    });
  }
  return logs;
}

export function normalizeStats(raw: unknown): SuperStats | null {
  if (!isRecord(raw)) return null;
  const counters = isRecord(raw.counters) ? raw.counters : raw;
  return {
    ...DEMO_STATS,
    schools: numberOf(counters, "schools", "schoolsCount", "établissements") || DEMO_STATS.schools,
    usersTotal: numberOf(counters, "users", "usersTotal", "accounts") || DEMO_STATS.usersTotal,
    activeUsers: numberOf(counters, "activeUsers", "active") || DEMO_STATS.activeUsers,
    inactiveUsers: numberOf(counters, "inactiveUsers", "inactive") || DEMO_STATS.inactiveUsers,
    admins: numberOf(counters, "admins", "adminCount") || DEMO_STATS.admins,
    teachers: numberOf(counters, "teachers", "teacherCount") || DEMO_STATS.teachers,
    students: numberOf(counters, "students", "studentCount") || DEMO_STATS.students,
    courses: numberOf(counters, "courses", "coursesCount") || DEMO_STATS.courses,
    sessionsPerWeek: numberOf(counters, "sessionsPerWeek", "sessions") || DEMO_STATS.sessionsPerWeek,
    availability: textOf(raw, "availability", "uptime") || DEMO_STATS.availability,
    latencyMs: numberOf(raw, "latencyMs", "latency") || DEMO_STATS.latencyMs,
    status: textOf(raw, "status", "health") || DEMO_STATS.status,
  };
}

/* -------------------------------------------------------------------------- */
/* Accès API avec repli démonstration et message explicite.                   */
/* -------------------------------------------------------------------------- */

export interface SuperResult<T> {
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
export async function fetchSuper<T>(
  path: string,
  normalize: (raw: unknown) => T | null,
  demo: () => T,
): Promise<SuperResult<T>> {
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
export async function mutateSuper<T>(
  path: string,
  init: RequestInit,
  applyDemo: () => T,
  readBack?: (raw: unknown) => T | null,
): Promise<SuperResult<T>> {
  try {
    const raw = await apiFetch<unknown>(path, withTimeout(init));
    if (readBack !== undefined) {
      const value = readBack(raw);
      if (value !== null) return { value, source: "api", notice: "" };
    }
    // L'API a accepté la mutation : on rafraîchit quand même l'état local de démo.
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
