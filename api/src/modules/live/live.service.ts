import type { Server as HttpServer } from 'node:http';
import { Server, type ExtendedError, type Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AppError } from '../../core/errors.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  role?: string;
  quizId?: string;
}

type SessionAck = (error?: string) => void;
type AnswerAck = (error?: string, ack?: { isCorrect: boolean; questionId: string }) => void;

const quizSessions = new Map<string, Map<string, unknown>>();

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Internal error';
}

export function initLiveSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket'],
  });

  io.use((socket: AuthenticatedSocket, next: (err?: ExtendedError) => void) => {
    try {
      const authSocket = socket as AuthenticatedSocket;
      const auth = socket.handshake.auth || {};
      const token = auth.token || auth.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new AppError(401, 'AUTH_ERROR', 'Token required'));
      }

try {
        const decoded: unknown = jwt.verify(token, process.env.JWT_ACCESS_SECRET as string);
        authSocket.userId = (decoded as { _id: string })._id;
        authSocket.role = (decoded as { role: string }).role;
      }
      catch {
        return next(new AppError(401, 'AUTH_ERROR', 'Invalid or expired token'));
      }

      next();
    }
    catch {
      next(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Middleware error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const authSocket = socket as AuthenticatedSocket;
    const role = authSocket.role;

    // Client joins a quiz session
    authSocket.on('session:join', (sessionId: string, callback: SessionAck) => {
      try {
        authSocket.quizId = sessionId;
        authSocket.join(sessionId);

        const sessionData = quizSessions.get(sessionId) || new Map<string, unknown>();
        quizSessions.set(sessionId, sessionData);

        const state = {
          status: 'draft',
          participantCount: sessionData.size,
          currentQuestion: null,
        };

        authSocket.emit('session:state', state);

        if (role === 'teacher' || role === 'admin') {
          authSocket.emit('question:open', { maxAttempts: 1 });
        }

        callback();
      }
      catch (callbackErr: unknown) {
        callback(errorMessage(callbackErr));
        authSocket.emit('error', {
          code: 'INTERNAL_SERVER_ERROR',
          message: errorMessage(callbackErr),
        });
      }
    });

    // Host advances to next question
    authSocket.on('session:next', (callback: SessionAck) => {
      try {
        if (role !== 'teacher' && role !== 'admin') {
          return callback('Only teachers can advance');
        }
        if (authSocket.quizId) {
          io.to(authSocket.quizId).emit('session:next');
        }
        callback();
      }
      catch (callbackErr: unknown) {
        callback(errorMessage(callbackErr));
      }
    });

    // Host ends the session
    authSocket.on('session:end', (callback: SessionAck) => {
      try {
        if (role !== 'teacher' && role !== 'admin') {
          return callback('Only teachers can end');
        }
        if (authSocket.quizId) {
          io.to(authSocket.quizId).emit('session:end');
          quizSessions.delete(authSocket.quizId);
          authSocket.quizId = undefined;
        }
        callback();
      }
      catch (callbackErr: unknown) {
        callback(errorMessage(callbackErr));
      }
    });

    // Student submits answer
    authSocket.on(
      'answer:submit',
      (data: { questionId: string; selectedOptionIds: string[] }, callback: AnswerAck) => {
        try {
          if (!authSocket.quizId) return callback('Not in a quiz session');

          io.to(authSocket.quizId).emit('answer:count', {
            questionId: data.questionId,
            totalResponses: 0,
            correctCount: 0,
          });

          io.to(authSocket.quizId).emit('question:closed', {
            questionId: data.questionId,
            correctOptionIds: [],
            distribution: { correct: false, selected: data.selectedOptionIds },
          });

          callback(undefined, { isCorrect: false, questionId: data.questionId });
        }
        catch (callbackErr: unknown) {
          callback(errorMessage(callbackErr));
          authSocket.emit('error', {
            code: 'INTERNAL_SERVER_ERROR',
            message: errorMessage(callbackErr),
          });
        }
      },
    );

    // Disconnect
    authSocket.on('disconnect', () => {
      if (authSocket.quizId) {
        quizSessions.delete(authSocket.quizId);
        authSocket.quizId = undefined;
      }
    });
  });

  return io;
}