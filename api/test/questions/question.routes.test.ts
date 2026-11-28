import express from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Attempt } from '../../src/modules/attempts/attempt.model.js';
import { Course } from '../../src/modules/courses/courses.model.js';
import { Question } from '../../src/modules/questions/question.model.js';
import { questionRouter } from '../../src/modules/questions/question.routes.js';
import { Quiz } from '../../src/modules/quizzes/quiz.model.js';

const JWT_SECRET = 'test-access-secret';
const teacherId = new Types.ObjectId();
const otherTeacherId = new Types.ObjectId();
const studentId = new Types.ObjectId();
const courseId = new Types.ObjectId();
const quizId = new Types.ObjectId();
const questionId = new Types.ObjectId();

function authToken(userId: Types.ObjectId, role: string) {
  return jwt.sign({ _id: userId.toString(), email: `${role}@evalio.test`, role }, JWT_SECRET);
}

const course = { _id: courseId, teacherId };
const quiz = { _id: quizId, courseId, status: 'draft' };
const app = express();
app.use(express.json());
app.use('/api/v1', questionRouter);

describe('T20 question routes', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires authentication', async () => {
    const response = await request(app).get(`/api/v1/quizzes/${quizId}/questions`);
    expect(response.status).toBe(401);
  });

  it('allows only the owning teacher to list questions and explicitly selects private fields', async () => {
    const question = {
      _id: questionId,
      quizId,
      position: 1,
      type: 'single',
      text: 'Question?',
      points: 200,
      options: [{ id: new Types.ObjectId(), text: 'A', isCorrect: true }],
      correctOptionIds: [new Types.ObjectId()],
      gradingNotes: 'Teacher note',
    };
    const query = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue([question]),
    };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const findQuestions = vi.spyOn(Question, 'find').mockReturnValue(query as never);

    const response = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0].gradingNotes).toBe('Teacher note');
    expect(query.select).toHaveBeenCalledWith('+correctOptionIds +gradingNotes');
    expect(findQuestions).toHaveBeenCalledWith({ quizId });
  });

  it('returns 404 for students', async () => {
    const studentResponse = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(studentId, 'student')}`);
    expect(studentResponse.status).toBe(404);
  });

  it('returns 404 for non-owning teachers', async () => {
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue({
      ...course,
      teacherId: otherTeacherId,
    } as never);
    vi.spyOn(Question, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: questionId, quizId }),
    } as never);
    const teacherResponse = await request(app)
      .get(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);
    expect(teacherResponse.status).toBe(404);
  });

  it('creates a choice question with server-generated option ids and matching correct ids', async () => {
    const positionQuery = {
      sort: vi.fn().mockReturnThis(),
      select: vi.fn().mockResolvedValue(null),
    };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);
    vi.spyOn(Question, 'findOne').mockReturnValue(positionQuery as never);
    const createQuestion = vi.spyOn(Question, 'create').mockResolvedValue({
      _id: questionId,
      position: 1,
      type: 'single',
    } as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({
        type: 'single',
        text: 'Question?',
        points: 250,
        options: [
          { text: 'Correct', isCorrect: true },
          { text: 'Incorrect', isCorrect: false },
        ],
      });

    expect(response.status).toBe(201);
    expect(positionQuery.sort).toHaveBeenCalledWith({ position: -1 });
    const created = createQuestion.mock.calls[0]?.[0];
    if (!created || !created.options) {
      throw new Error('Question.create was not called with options');
    }
    expect(created.position).toBe(1);
    expect(created.options).toHaveLength(2);
    expect(created.options[0]?.id).toBeInstanceOf(Types.ObjectId);
    expect(created.correctOptionIds).toEqual([created.options[0]?.id]);
  });

  it('creates written questions without options', async () => {
    const positionQuery = {
      sort: vi.fn().mockReturnThis(),
      select: vi.fn().mockResolvedValue(null),
    };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);
    vi.spyOn(Question, 'findOne').mockReturnValue(positionQuery as never);
    const createQuestion = vi.spyOn(Question, 'create').mockResolvedValue({
      _id: questionId,
      type: 'written',
    } as never);

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ type: 'written', text: 'Explain.', points: 500 });

    expect(response.status).toBe(201);
    const created = createQuestion.mock.calls[0]?.[0];
    if (!created) {
      throw new Error('Question.create was not called');
    }
    expect(created.options).toEqual([]);
    expect(created.correctOptionIds).toEqual([]);
  });

  it('rejects invalid choice and written question options and non-integer points', async () => {
    const headers = { Authorization: `Bearer ${authToken(teacherId, 'teacher')}` };
    const invalidSingle = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set(headers)
      .send({
        type: 'single',
        text: 'Question?',
        points: 200,
        options: [{ text: 'Only one', isCorrect: true }],
      });
    expect(invalidSingle.status).toBe(422);

    const invalidWritten = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set(headers)
      .send({
        type: 'written',
        text: 'Explain.',
        points: 200,
        options: [{ text: 'Not allowed', isCorrect: false }],
      });
    expect(invalidWritten.status).toBe(422);

    const invalidPoints = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set(headers)
      .send({
        type: 'written',
        text: 'Explain.',
        points: 1.5,
      });
    expect(invalidPoints.status).toBe(422);

    const invalidMultiple = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set(headers)
      .send({
        type: 'multiple',
        text: 'Select all correct.',
        points: 200,
        options: [
          { text: 'A', isCorrect: false },
          { text: 'B', isCorrect: false },
        ],
      });
    expect(invalidMultiple.status).toBe(422);
  });

  it('validates a PATCH against the complete merged question', async () => {
    const save = vi.fn();
    const currentQuestion = {
      _id: questionId,
      quizId,
      position: 1,
      type: 'single',
      text: 'Question?',
      points: 200,
      options: [
        { id: new Types.ObjectId(), text: 'A', isCorrect: true },
        { id: new Types.ObjectId(), text: 'B', isCorrect: false },
      ],
      correctOptionIds: [new Types.ObjectId()],
      save,
    };
    const questionQuery = { select: vi.fn().mockResolvedValue(currentQuestion) };
    vi.spyOn(Question, 'findById').mockReturnValue(questionQuery as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/v1/questions/${questionId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ type: 'written' });

    expect(response.status).toBe(422);
    expect(save).not.toHaveBeenCalled();
  });

  it('returns 409 when updating a closed quiz or deleting its last published question', async () => {
    const currentQuestion = {
      _id: questionId,
      quizId,
      position: 1,
      type: 'written',
      text: 'Question?',
      points: 200,
      options: [],
      correctOptionIds: [],
      save: vi.fn(),
      deleteOne: vi.fn(),
    };
    const questionQuery = { select: vi.fn().mockResolvedValue(currentQuestion) };
    vi.spyOn(Question, 'findById').mockReturnValue(questionQuery as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue({ ...quiz, status: 'closed' } as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);

    const updateResponse = await request(app)
      .patch(`/api/v1/questions/${questionId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ text: 'Updated' });
    expect(updateResponse.status).toBe(409);

    vi.restoreAllMocks();
    const publishedQuiz = { ...quiz, status: 'published' };
    const deleteOne = vi.fn();
    const publishedQuestion = { ...currentQuestion, deleteOne };
    vi.spyOn(Question, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue(publishedQuestion),
    } as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue(publishedQuiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);
    vi.spyOn(Question, 'countDocuments').mockResolvedValue(1 as never);

    const deleteResponse = await request(app)
      .delete(`/api/v1/questions/${questionId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);
    expect(deleteResponse.status).toBe(409);
    expect(deleteOne).not.toHaveBeenCalled();
  });

  it('deletes a question from a mutable draft quiz', async () => {
    const deleteOne = vi.fn().mockResolvedValue(undefined);
    const currentQuestion = {
      _id: questionId,
      quizId,
      position: 1,
      type: 'written',
      text: 'Question?',
      points: 200,
      options: [],
      correctOptionIds: [],
      deleteOne,
    };
    vi.spyOn(Question, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue(currentQuestion),
    } as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);

    const response = await request(app)
      .delete(`/api/v1/questions/${questionId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`);

    expect(response.status).toBe(204);
    expect(deleteOne).toHaveBeenCalledOnce();
  });

  it('returns 409 when adding a question to a frozen quiz', async () => {
    const frozenQuiz = { ...quiz, firstAttemptAt: new Date() };
    vi.spyOn(Quiz, 'findById').mockResolvedValue(frozenQuiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    const attemptCheck = vi.spyOn(Attempt, 'exists');
    const createQuestion = vi.spyOn(Question, 'create');

    const response = await request(app)
      .post(`/api/v1/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({ type: 'written', text: 'Explain.', points: 500 });

    expect(response.status).toBe(409);
    expect(attemptCheck).not.toHaveBeenCalled();
    expect(createQuestion).not.toHaveBeenCalled();
  });

  it('regenerates option ids and correctOptionIds when options are patched', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const currentQuestion = {
      _id: questionId,
      quizId,
      position: 1,
      type: 'single',
      text: 'Question?',
      points: 200,
      options: [
        { id: new Types.ObjectId(), text: 'Old A', isCorrect: true },
        { id: new Types.ObjectId(), text: 'Old B', isCorrect: false },
      ],
      correctOptionIds: [],
      save,
    };
    vi.spyOn(Question, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue(currentQuestion),
    } as never);
    vi.spyOn(Quiz, 'findById').mockResolvedValue(quiz as never);
    vi.spyOn(Course, 'findById').mockResolvedValue(course as never);
    vi.spyOn(Attempt, 'exists').mockResolvedValue(null);

    const response = await request(app)
      .patch(`/api/v1/questions/${questionId}`)
      .set('Authorization', `Bearer ${authToken(teacherId, 'teacher')}`)
      .send({
        options: [
          { text: 'New correct', isCorrect: true },
          { text: 'New incorrect', isCorrect: false },
        ],
      });

    expect(response.status).toBe(200);
    expect(currentQuestion.options[0]?.id).not.toEqual(response.body.data.options[0].id);
    expect(currentQuestion.correctOptionIds).toEqual([currentQuestion.options[0]?.id]);
    expect(save).toHaveBeenCalledOnce();
  });

  it('keeps correctness fields hidden by default in the question model', () => {
    expect(Question.schema.path('correctOptionIds').options.select).toBe(false);
    expect(Question.schema.path('gradingNotes').options.select).toBe(false);
    const hasUniquePositionIndex = Question.schema.indexes().some(([fields, options]) => {
      return fields.quizId === 1 && fields.position === 1 && options.unique === true;
    });
    expect(hasUniquePositionIndex).toBe(true);
  });
});
