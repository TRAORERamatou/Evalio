/* global __ENV, __VU */
/**
 * T53 — Load test: live quiz session with 50 simultaneous students (NFR-02).
 *
 * PREREQUISITE (BLOCKING):
 *   This script targets the live quiz REST endpoints and Socket.IO `/live`
 *   gateway (T40: POST /quizzes/:quizId/live-sessions, POST /live-sessions/join,
 *   POST /live-sessions/:sessionId/end, and Socket.IO events). Those endpoints
 *   are NOT YET IMPLEMENTED in `api/src/` (see docs/16-inventaire-ecarts.md §3.4).
 *   Run this script only after T40 is merged and deployed.
 *
 * Required environment variables (no credentials are hardcoded):
 *   BASE_URL              e.g. https://your-api.onrender.com (default http://localhost:3000)
 *   TEACHER_EMAIL         teacher account email
 *   TEACHER_PASSWORD      teacher account password
 *   STUDENT_EMAIL_PREFIX  prefix for load-test students (default: loadstudent)
 *   STUDENT_EMAIL_DOMAIN  domain for load-test students (default: evalio.test)
 *   STUDENT_PASSWORD      password for load-test students (min 8/10 chars)
 *   QUIZ_ID               id of an existing choice-only quiz
 *
 * Run (requires k6 >= 0.49):
 *   k6 run \
 *     -e BASE_URL=https://your-api.onrender.com \
 *     -e TEACHER_EMAIL=... -e TEACHER_PASSWORD=... \
 *     -e STUDENT_PASSWORD=... -e QUIZ_ID=... \
 *     api/test/load/quiz-session.k6.js
 */

import http from 'k6/http';
import ws from 'k6/ws';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const API = `${BASE_URL}/api/v1`;

const TEACHER_EMAIL = __ENV.TEACHER_EMAIL || '';
const TEACHER_PASSWORD = __ENV.TEACHER_PASSWORD || '';
const STUDENT_EMAIL_PREFIX = __ENV.STUDENT_EMAIL_PREFIX || 'loadstudent';
const STUDENT_EMAIL_DOMAIN = __ENV.STUDENT_EMAIL_DOMAIN || 'evalio.test';
const STUDENT_PASSWORD = __ENV.STUDENT_PASSWORD || '';
const QUIZ_ID = __ENV.QUIZ_ID || '';
const STUDENT_COUNT = 50;

const wsConnectTime = new Trend('ws_connect_time_ms', true);
const wsAnswerAckTime = new Trend('ws_answer_ack_time_ms', true);
const lateAnswers = new Counter('late_answers_rejected');

export const options = {
  scenarios: {
    live_quiz: {
      executor: 'shared-iterations',
      vus: STUDENT_COUNT,
      iterations: STUDENT_COUNT,
      maxDuration: '3m',
    },
  },
  thresholds: {
    // NFR-01: 95% of REST requests < 800 ms
    http_req_duration: ['p(95)<800'],
    // Error rate < 1%
    http_req_failed: ['rate<0.01'],
    // NFR-03: server ack round-trip latency < 2 s
    ws_answer_ack_time_ms: ['p(95)<2000'],
  },
};

export function setup() {
  for (const [name, val] of [
    ['TEACHER_EMAIL', TEACHER_EMAIL],
    ['TEACHER_PASSWORD', TEACHER_PASSWORD],
    ['STUDENT_PASSWORD', STUDENT_PASSWORD],
    ['QUIZ_ID', QUIZ_ID],
  ]) {
    if (!val) {
      throw new Error(`Missing required env variable: ${name}`);
    }
  }

  const teacherLogin = http.post(
    `${API}/auth/login`,
    JSON.stringify({ email: TEACHER_EMAIL, password: TEACHER_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(teacherLogin, { 'teacher login 200': (r) => r.status === 200 });
  const teacherToken = teacherLogin.json('data.accessToken');

  const sessionRes = http.post(
    `${API}/quizzes/${QUIZ_ID}/live-sessions`,
    '{}',
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
    },
  );
  check(sessionRes, { 'live session created 201': (r) => r.status === 201 });
  const sessionId = sessionRes.json('data.id');
  const pin = sessionRes.json('data.pin');

  const tokens = [];
  for (let i = 1; i <= STUDENT_COUNT; i++) {
    const email = `${STUDENT_EMAIL_PREFIX}${i}@${STUDENT_EMAIL_DOMAIN}`;

    let loginRes = http.post(
      `${API}/auth/login`,
      JSON.stringify({ email, password: STUDENT_PASSWORD }),
      { headers: { 'Content-Type': 'application/json' } },
    );

    if (loginRes.status !== 200) {
      // Matches api-validation.ts validateRegister: firstName, lastName, email, password
      const regRes = http.post(
        `${API}/auth/register`,
        JSON.stringify({
          firstName: 'Load',
          lastName: `Student${i}`,
          email,
          password: STUDENT_PASSWORD,
        }),
        { headers: { 'Content-Type': 'application/json' } },
      );
      check(regRes, { [`student ${i} registered 201`]: (r) => r.status === 201 });

      loginRes = http.post(
        `${API}/auth/login`,
        JSON.stringify({ email, password: STUDENT_PASSWORD }),
        { headers: { 'Content-Type': 'application/json' } },
      );
    }
    check(loginRes, { [`student ${i} login 200`]: (r) => r.status === 200 });
    tokens.push(loginRes.json('data.accessToken'));
    sleep(0.05);
  }

  return { teacherToken, sessionId, pin, studentTokens: tokens };
}

export default function (data) {
  const { sessionId, pin, studentTokens } = data;
  const myToken = studentTokens[(__VU - 1) % studentTokens.length];

  const joinRes = http.post(
    `${API}/live-sessions/join`,
    JSON.stringify({ pin }),
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${myToken}`,
      },
    },
  );
  check(joinRes, { 'student joined 200': (r) => r.status === 200 });

  const wsUrl = `${BASE_URL.replace(/^http/, 'ws')}/socket.io/?EIO=4&transport=websocket`;
  const connectStart = Date.now();

  const res = ws.connect(
    wsUrl,
    { headers: { Authorization: `Bearer ${myToken}` } },
    function (socket) {
      wsConnectTime.add(Date.now() - connectStart);

      // EIO4: open `/live` namespace with auth token
      socket.send(`40/live,${JSON.stringify({ token: myToken })}`);

      let nextAckId = 1;
      const pendingAcks = {};

      socket.on('message', (msg) => {
        // Socket.IO ack frame on `/live`: "43/live,<ackId>[...]"
        const ackMatch = msg.match(/^43\/live,(\d+)/);
        if (ackMatch) {
          const id = ackMatch[1];
          if (pendingAcks[id]) {
            wsAnswerAckTime.add(Date.now() - pendingAcks[id]);
            delete pendingAcks[id];
          }
          return;
        }

        // Socket.IO event frame on `/live`: "42/live,[event,payload]"
        if (!msg.startsWith('42/live,')) return;

        let parsed;
        try {
          parsed = JSON.parse(msg.slice('42/live,'.length));
        } catch {
          return;
        }

        const [event, payload] = parsed;

        if (event === 'question:open') {
          const questionId = payload?.question?.id;
          const optionId = payload?.question?.options?.[0]?.id;
          if (!questionId || !optionId) return;

          const ackId = nextAckId++;
          pendingAcks[String(ackId)] = Date.now();
          const body = JSON.stringify([
            'answer:submit',
            { sessionId, questionId, selectedOptionIds: [optionId] },
          ]);
          socket.send(`42/live,${ackId}${body}`);
        }

        if (event === 'session:state' && payload?.status === 'ended') {
          socket.close();
        }

        if (event === 'error' && payload?.code === 'LATE_ANSWER') {
          lateAnswers.add(1);
        }
      });

      socket.setInterval(() => {
        socket.send('3');
      }, 25000);

      socket.setTimeout(() => {
        socket.close();
      }, 120000);
    },
  );

  check(res, { 'websocket status 101': (r) => r && r.status === 101 });
  sleep(1);
}

export function teardown(data) {
  if (!data) return;
  const { teacherToken, sessionId } = data;
  const endRes = http.post(
    `${API}/live-sessions/${sessionId}/end`,
    '{}',
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
    },
  );
  check(endRes, { 'session ended': (r) => r.status === 200 || r.status === 204 });
}
