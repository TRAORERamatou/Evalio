import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  use: vi.fn(),
  on: vi.fn(),
  to: vi.fn(),
  ioEmit: vi.fn(),
}));

vi.mock('socket.io', () => ({
  Server: vi.fn().mockImplementation(function () {
    return { use: mocks.use, on: mocks.on, to: mocks.to };
  }),
}));

import { initLiveSocket } from '../src/modules/live/live.service.js';

type Handler = (...args: unknown[]) => void;

function createFakeSocket(auth: Record<string, unknown> = { token: 'jwt' }) {
  const handlers = new Map<string, Handler>();
  return {
    handlers,
    handshake: { auth },
    userId: undefined as string | undefined,
    role: undefined as string | undefined,
    quizId: undefined as string | undefined,
    on: vi.fn((event: string, handler: Handler) => {
      handlers.set(event, handler);
    }),
    emit: vi.fn(),
    join: vi.fn(),
  };
}

describe('Passerelle WebSocket live (B7)', () => {
  let middleware: (socket: unknown, next: (err?: unknown) => void) => void;
  let connection: (socket: unknown) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.to.mockReturnValue({ emit: mocks.ioEmit });
    initLiveSocket({} as never);
    middleware = mocks.use.mock.calls[0]?.[0] as typeof middleware;
    connection = mocks.on.mock.calls.find((call) => call[0] === 'connection')?.[1] as typeof connection;
  });

  function connect(socket: ReturnType<typeof createFakeSocket>) {
    const next = vi.fn();
    middleware(socket, next);
    expect(next).toHaveBeenCalledWith();
    connection(socket);
    return socket;
  }

  it('rejette une connexion sans jeton avec le code AUTH_ERROR', () => {
    const socket = createFakeSocket({});
    const next = vi.fn();

    middleware(socket, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ status: 401, code: 'AUTH_ERROR' }),
    );
  });

  it('accepte un jeton dans handshake.auth et positionne le rôle enseignant', () => {
    const socket = createFakeSocket({ authorization: 'Bearer jwt' });
    const next = vi.fn();

    middleware(socket, next);

    expect(socket.userId).toBe('temp-user-id');
    expect(socket.role).toBe('teacher');
    expect(next).toHaveBeenCalledWith();
  });

  it('émet l état de session et autorise un enseignant à ouvrir la question', () => {
    const socket = connect(createFakeSocket());
    const ack = vi.fn();

    socket.handlers.get('session:join')?.('quiz-1', ack);

    expect(socket.quizId).toBe('quiz-1');
    expect(socket.join).toHaveBeenCalledWith('quiz-1');
    expect(socket.emit).toHaveBeenCalledWith('session:state', {
      status: 'draft',
      participantCount: 0,
      currentQuestion: null,
    });
    expect(socket.emit).toHaveBeenCalledWith('question:open', { maxAttempts: 1 });
    expect(ack).toHaveBeenCalledWith();
  });

  it('refuse à un étudiant d avancer ou de terminer la session', () => {
    const socket = createFakeSocket();
    const next = vi.fn();
    middleware(socket, next);
    socket.role = 'student';
    connection(socket);
    const nextAck = vi.fn();
    const endAck = vi.fn();

    socket.handlers.get('session:next')?.(nextAck);
    socket.handlers.get('session:end')?.(endAck);

    expect(nextAck).toHaveBeenCalledWith('Only teachers can advance');
    expect(endAck).toHaveBeenCalledWith('Only teachers can end');
    expect(mocks.to).not.toHaveBeenCalled();
  });

  it('diffuse les événements session:next et session:end aux participants', () => {
    const socket = connect(createFakeSocket());
    socket.handlers.get('session:join')?.('quiz-1', vi.fn());
    const nextAck = vi.fn();
    const endAck = vi.fn();

    socket.handlers.get('session:next')?.(nextAck);
    expect(mocks.to).toHaveBeenCalledWith('quiz-1');
    expect(mocks.ioEmit).toHaveBeenCalledWith('session:next');
    expect(nextAck).toHaveBeenCalledWith();

    socket.handlers.get('session:end')?.(endAck);
    expect(mocks.ioEmit).toHaveBeenCalledWith('session:end');
    expect(socket.quizId).toBeUndefined();
    expect(endAck).toHaveBeenCalledWith();
  });

  it('refuse une réponse hors session', () => {
    const socket = connect(createFakeSocket());
    const ack = vi.fn();

    socket.handlers.get('answer:submit')?.({ questionId: 'q1', selectedOptionIds: [] }, ack);

    expect(ack).toHaveBeenCalledWith('Not in a quiz session');
    expect(mocks.to).not.toHaveBeenCalled();
  });

  it('accuse réception d une réponse et diffuse le décompte', () => {
    const socket = connect(createFakeSocket());
    socket.handlers.get('session:join')?.('quiz-1', vi.fn());
    const ack = vi.fn();

    socket.handlers.get('answer:submit')?.(
      { questionId: 'q1', selectedOptionIds: ['o1'] },
      ack,
    );

    expect(mocks.ioEmit).toHaveBeenCalledWith('answer:count', {
      questionId: 'q1',
      totalResponses: 0,
      correctCount: 0,
    });
    expect(mocks.ioEmit).toHaveBeenCalledWith('question:closed', {
      questionId: 'q1',
      correctOptionIds: [],
      distribution: { correct: false, selected: ['o1'] },
    });
    expect(ack).toHaveBeenCalledWith(undefined, { isCorrect: false, questionId: 'q1' });
  });

  it('nettoie la session à la déconnexion', () => {
    const socket = connect(createFakeSocket());
    socket.handlers.get('session:join')?.('quiz-1', vi.fn());

    socket.handlers.get('disconnect')?.();

    expect(socket.quizId).toBeUndefined();
  });
});
