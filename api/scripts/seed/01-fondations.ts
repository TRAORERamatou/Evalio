// Comptes, cours, inscriptions.
import { Course } from '../../src/modules/courses/courses.model.js';
import { Enrollment } from '../../src/modules/enrollments/enrollment.model.js';
import { User } from '../../src/modules/users/users.model.js';
import { DAY, at, courseId, id, userId } from './shared.js';

export const USERS = [
  { key: 'super', role: 'super_admin', lastName: 'Plateforme', firstName: 'Admin', email: 'super.admin@example.org' },
  { key: 'admin', role: 'admin', lastName: 'Zongo', firstName: 'Awa', email: 'admin.lycee@example.org' },
  { key: 'salif', role: 'teacher', lastName: 'Ouedraogo', firstName: 'Salif', email: 't.ouedraogo@example.org' },
  { key: 'aminata', role: 'student', lastName: 'Sawadogo', firstName: 'Aminata', email: 'amina.test@example.org', studentId: '2024-0412' },
  { key: 'ibrahim', role: 'student', lastName: 'Kone', firstName: 'Ibrahim', email: 'ibrahim.kone@example.org', studentId: '2024-0388' },
  { key: 'fatoumata', role: 'student', lastName: 'Bance', firstName: 'Fatoumata', email: 'fatoumata.bance@example.org', studentId: '2024-0401' },
  { key: 'esther', role: 'student', lastName: 'Kabore', firstName: 'Mariam', email: 'mariam.demo@example.org', studentId: '2024-0420' },
  // Sans aucun cours : sert à montrer l'écran vide.
  { key: 'awa', role: 'student', lastName: 'Traore', firstName: 'Awa', email: 'awa.traore@example.org', studentId: '2024-0431' },
];

export const COURSES = [
  { key: 'mobile', title: 'Développement mobile', code: 'MD301', joinCode: 'K7M2Q9XD', age: 60 },
  { key: 'bdd', title: 'Bases de données', code: 'DB210', joinCode: 'B4TQ8ZLM', age: 70 },
  { key: 'algo', title: 'Algorithmique', code: 'AL101', joinCode: 'ALG7M3PX', age: 80 },
];

export async function seedFondations(password: string, hash: (value: string) => Promise<string>) {
  // Hash once per account so each demo user gets its own salt even though
  // they intentionally share the same SEED_PASSWORD.
  const users = await Promise.all(
    USERS.map(async ({ key, ...user }) => ({
      _id: userId(key),
      ...user,
      isActive: true,
      passwordHash: await hash(password),
    })),
  );
  await User.insertMany(users);

  await Course.insertMany(COURSES.map(({ key, age, ...course }) => ({
    _id: courseId(key), ...course, teacherId: userId('salif'), isArchived: false,
    description: `Cours de démonstration : ${course.title}`, createdAt: at(-age * DAY),
  })));

  // Aminata n'est pas inscrite en Algorithmique : démonstration de « Rejoindre un cours ».
  const members = [
    ['aminata', 'mobile'], ['ibrahim', 'mobile'], ['fatoumata', 'mobile'], ['esther', 'mobile'],
    ['aminata', 'bdd'], ['ibrahim', 'algo'],
  ] as const;
  await Enrollment.insertMany(members.map(([student, course]) => ({
    _id: id(`enrollment:${course}:${student}`), courseId: courseId(course), studentId: userId(student),
    status: 'active', joinedAt: at(-30 * DAY), createdAt: at(0), updatedAt: at(0),
  })));
}
