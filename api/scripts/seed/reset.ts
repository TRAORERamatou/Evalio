// Efface UNIQUEMENT les données de démonstration (et ce qui a été créé dessus pendant les tests).
import { Attempt } from '../../src/modules/attempts/attempt.model.js';
import { Course } from '../../src/modules/courses/courses.model.js';
import { Enrollment } from '../../src/modules/enrollments/enrollment.model.js';
import { GradeRevision } from '../../src/modules/grading/grade-revision.model.js';
import { Question } from '../../src/modules/questions/question.model.js';
import { Quiz } from '../../src/modules/quizzes/quiz.model.js';
import { User } from '../../src/modules/users/users.model.js';
import { COURSES, USERS } from './01-fondations.js';
import { courseId, userId } from './shared.js';

export async function reset() {
  const keys = USERS.map((u) => userId(u.key));
  const existing = await User.find({ $or: [{ _id: { $in: keys } }, { email: { $in: USERS.map((u) => u.email) } }] }, { _id: 1 });
  const users = [...keys, ...existing.map((u) => u._id)];

  const courseKeys = COURSES.map((c) => courseId(c.key));
  const found = await Course.find({
    $or: [{ _id: { $in: courseKeys } }, { teacherId: { $in: users } }, { joinCode: { $in: COURSES.map((c) => c.joinCode) } }],
  }, { _id: 1 });
  const courses = [...courseKeys, ...found.map((c) => c._id)];
  const quizzes = (await Quiz.find({ courseId: { $in: courses } }, { _id: 1 })).map((q) => q._id);

  const attemptFilter = { $or: [{ courseId: { $in: courses } }, { studentId: { $in: users } }] };
  const attempts = (await Attempt.find(attemptFilter, { _id: 1 })).map((a) => a._id);
  // Via la collection : les révisions sont en ajout seul dans l'application.
  await GradeRevision.collection.deleteMany({ attemptId: { $in: attempts } });
  await Attempt.deleteMany(attemptFilter);
  await Question.deleteMany({ quizId: { $in: quizzes } });
  await Quiz.deleteMany({ _id: { $in: quizzes } });
  await Enrollment.deleteMany({ $or: [{ courseId: { $in: courses } }, { studentId: { $in: users } }] });
  await Course.deleteMany({ _id: { $in: courses } });
  await User.deleteMany({ _id: { $in: users } });
}
