import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AppError } from '../../core/errors.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  role?: string;
  quizId?: string;
}

const quizSessions = new Map<string, Map<string, any>>();

export function initLiveSocket(httpServer: any) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket'],
  });

  io.use((socket: AuthenticatedSocket, next: any) => {
    try {
      const auth = socket.handshake.auth || {};
      const token = auth.token || auth.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new AppError(401, 'AUTH_ERROR', 'Token required'));
      }

      try {
        const decoded: any = jwt.verify(token, process.env.JWT_ACCESS_SECRET as string);
        socket.userId = decoded._id;
        socket.role = decoded.role;
      }
      catch (err) {
        return next(new AppError(401, 'AUTH_ERROR', 'Invalid or expired token'));
      }

      next();
    }
    catch (err) {
      next(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Middleware error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    const role = socket.role!;

    // Client joins a quiz session
    socket.on('session:join', (sessionId: string, callback: (error?: string) => void) => {
      try {
        socket.quizId = sessionId;
        socket.join(sessionId);

        const sessionData = quizSessions.get(sessionId) || new Map();
        quizSessions.set(sessionId, sessionData);

        const state = {
          status: 'draft',
          participantCount: sessionData.size,
          currentQuestion: null,
        };

        socket.emit('session:state', state);

        if (role === 'teacher' || role === 'admin') {
          socket.emit('question:open', { maxAttempts: 1 });
        }

        callback();
      }
      catch (callbackErr: any) {
        callback(callbackErr.message);
        socket.emit('error', { code: 'INTERNAL_SERVER_ERROR', message: callbackErr.message });
      }
    });

    // Host advances to next question
    socket.on('session:next', (callback: (error?: string) => void) => {
      try {
        if (role !== 'teacher' && role !== 'admin') {
          return callback('Only teachers can advance');
        }
        if (socket.quizId) {
          io.to(socket.quizId).emit('session:next');
        }
        callback();
      }
      catch (callbackErr: any) {
        callback(callbackErr.message);
      }
    });

    // Host ends the session
    socket.on('session:end', (callback: (error?: string) => void) => {
      try {
        if (role !== 'teacher' && role !== 'admin') {
          return callback('Only teachers can end');
        }
        if (socket.quizId) {
          io.to(socket.quizId).emit('session:end');
          quizSessions.delete(socket.quizId);
          socket.quizId = undefined;
        }
        callback();
      }
      catch (callbackErr: any) {
        callback(callbackErr.message);
      }
    });

    // Student submits answer
    socket.on('answer:submit', (data: { questionId: string; selectedOptionIds: string[] }, callback: (error?: string, ack?: any) => void) => {
      try {
        if (!socket.quizId) return callback('Not in a quiz session');

        io.to(socket.quizId).emit('answer:count', {
          questionId: data.questionId,
          totalResponses: 0,
          correctCount: 0,
        });

        io.to(socket.quizId).emit('question:closed', {
          questionId: data.questionId,
          correctOptionIds: [],
          distribution: { correct: false, selected: data.selectedOptionIds },
        });

        callback(undefined, { isCorrect: false, questionId: data.questionId });
      }
      catch (callbackErr: any) {
        callback(callbackErr.message);
        socket.emit('error', { code: 'INTERNAL_SERVER_ERROR', message: callbackErr.message });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.quizId) {
        quizSessions.delete(socket.quizId);
        socket.quizId = undefined;
      }
    });
  });

  return io;
}