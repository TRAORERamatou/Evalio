# 18 — Security Review & Load Test (T53)

**Task:** T53  
**Date:** 2026-11-29  
**Reviewer:** Aziliz KABORE (Quality Lead)  
**References:** `docs/08-security.md`, `docs/02-srs.md` §4, `docs/06-api-contract.md`, `docs/16-inventaire-ecarts.md`

---

## 1. Security Review — Verified Code Status

> [!IMPORTANT]
> Statuses below reflect the **actual code currently in `api/src/`**, not the target design. Items marked ❌ or ⚠️ must be resolved before production/defence.

### 1.1 OWASP API Security Top 10 (2023)

| Risk | Target control (`docs/08-security.md`) | Verified state in code | Status | Finding / ref |
|------|----------------------------------------|------------------------|--------|---------------|
| **API1** Broken object level authorization | Policy check on every object; 404 when not visible | `grading.policy.ts` (`assertCourseOwner` → 404) and `/attempts/:id/submit` (`Self` check → 403) exist; **`GET /courses/:courseId` and `GET /courses/:courseId/quizzes` have no Own/Enr check** (`api/src/routes/api.routes.ts:247-304`) | ⚠️ | Complete ownership/enrolment policies across all routes (see `docs/16-inventaire-ecarts.md` §3.5 #10). |
| **API2** Broken authentication | Argon2id, 15 min access token, rotating refresh with reuse detection, rate limit | **`api/src/routes/api.routes.ts:36-37,100` stores and compares passwords in plaintext** (`// MVP: stockage en clair`), issues 24 h access tokens, uses the same `JWT_ACCESS_SECRET` for refresh tokens with **no rotation/revocation**, and `POST /auth/logout` (`:196-198`) is a no-op | ❌ | Critical blocker before production: hash with Argon2id, shorten access token to 15 min, implement refresh token rotation/revocation. |
| **API3** Broken object property level authorization | Response mappers per role; solutions `select:false`; unknown fields stripped | `question.model.ts` sets `correct: { select: false }`, and `api-validation.ts` picks explicit fields in `validateRegister`/`validateLogin`/`validateCreateCourse`/`validateCreateQuiz`/`validateSubmitAnswer`, **but `GET /courses/:id`, `GET /courses/:id/quizzes`, and `GET /attempts/:id` return raw Mongoose documents** without response mappers | ⚠️ | Add explicit response mappers per role on all GET endpoints. |
| **API4** Unrestricted resource consumption | Page cap (50), body limit, answer length limit, socket event rate limit | `server.ts:17` sets `express.json({ limit: '10kb' })`; `rate-limit.middleware.ts` applies a general limiter; **pagination is missing on `GET /courses` and `GET /quizzes`**, and **no Socket.IO gateway or socket rate limiter exists yet** | ⚠️ | Add pagination caps on list routes and add socket event rate limiting in T40 (see F-01). |
| **API5** Broken function level authorization | Role middleware on every route; `/admin` and `/super` scoped | `authorize('teacher', 'admin', 'super_admin')` is applied on `POST /courses`, `POST /quizzes`, and `grading.routes.ts`; other routes in `api.routes.ts` only check `authenticate` | ⚠️ | Apply explicit `authorize(...)` / policy checks on every route; `/admin` and `/super` not implemented yet. |
| **API6** Unrestricted access to sensitive business flows | Server timer & deadline checks; rate limits on join code and PIN | `POST /attempts` (`api.routes.ts:352-377`) does not compute `deadline` or check `maxAttempts`/window; `POST /attempts/:id/answers` (`:379-418`) does not check `deadline + 5s`; live PIN endpoint does not exist yet | ❌ | Enforce server-side window, `maxAttempts`, `deadline`, and PIN rate limit (T22/T24/T40). |
| **API7** SSRF | No user-supplied URL fetched | No server-side `fetch`/`axios` call using user input found | ✅ | — |
| **API8** Security misconfiguration | helmet, validated env, HTTPS, no stack traces in production | `server.ts:15` enables `helmet()`; `env.ts` validates env vars with Zod; `api-validation.ts:241` returns `err.message` on 500 | ⚠️ | Suppress internal `err.message` in `NODE_ENV=production`; restrict `cors()` origin (see F-03). |
| **API9** Improper inventory management | Versioned base path `/api/v1`, no debug routes | All routes mounted under `/api/v1`; 3 routes differ in path/verb from `docs/06-api-contract.md` | ⚠️ | Align `POST /quizzes`, `POST /attempts`, `POST /attempts/:id/answers` with contract. |
| **API10** Unsafe consumption | Third-party responses validated | No external third-party HTTP calls yet | ℹ️ | Validate and timeout future email/SMTP integrations. |

### 1.2 Cheating threat model & NFRs

| Item | Status | Notes |
|------|--------|-------|
| `FLAG_SECURE` (`AttemptActivity` / `MainActivity.kt`) | ✅ | Present in `app/android/.../MainActivity.kt` (T04). |
| Focus exit channel (`FocusGuardCubit`) | ⚠️ | Native channel tested, **not yet wired to `POST /attempts/:id/exits`** (T24/T25). |
| Server-authoritative timer (`AD1`) | ❌ | `deadline` and expiry job (`api/src/jobs/`) not yet implemented in API. |
| NFR-01 / NFR-02 / NFR-03 (latency & 50 live users) | ❌ | **Blocked on T40** — live REST endpoints and Socket.IO gateway do not exist yet. |
| NFR-07 (no secrets/passwords in logs) | ⚠️ | `api.routes.ts` does not log request bodies, but `console.error(err.message)` should avoid leaking sensitive data. |

---

## 2. Recommendations

### F-01 — Socket.IO event rate limit (Medium, for T40)
Add per-socket rate limiting on `answer:submit` in the future `live.gateway.ts`.  
> **Dependency note:** `rate-limiter-flexible` is **not** currently in `api/package.json` and must be installed (`npm install rate-limiter-flexible`) when implementing T40.

### F-02 — Live PIN brute-force protection (Medium, for T40)
Apply a strict rate limiter (e.g. 5 attempts / IP / minute) to `POST /api/v1/live-sessions/join`.

### F-03 — Restrict CORS in production (Low)
`server.ts:16` uses `app.use(cors())` with no origin filter. In production, restrict `origin` via `ALLOWED_ORIGINS` (or `[]` for mobile-only deployments).

### F-04 — Exclude `/api/v1/health` from rate limiter (Low)
`rate-limit.middleware.ts` applies the general limiter to `/api/v1/`, including `/health` used by Render health checks. Skip `/api/v1/health` in the general limiter.

---

## 3. Load Test (`api/test/load/quiz-session.k6.js`)

- **Tool:** [k6](https://k6.io) >= 0.49
- **Scenario:** 50 simultaneous student VUs join a live quiz session (`POST /live-sessions/join`), connect to `/live` over Socket.IO WebSocket, answer `question:open` events, and measure server acknowledgement round-trip latency (`ws_answer_ack_time_ms`).
- **Blocking prerequisite:** Endpoints `/quizzes/:quizId/live-sessions`, `/live-sessions/join`, `/live-sessions/:sessionId/end` and the `/live` Socket.IO gateway (**T40**) are **not yet implemented**. Therefore this script **cannot pass yet**.

### How to run (once T40 is deployed)

```powershell
# No credentials are stored in the script — pass them via environment variables
k6 run `
  -e BASE_URL=https://your-api.onrender.com `
  -e TEACHER_EMAIL=<teacher-email> `
  -e TEACHER_PASSWORD=<teacher-password> `
  -e STUDENT_PASSWORD=<student-password> `
  -e QUIZ_ID=<choice-only-quiz-id> `
  api/test/load/quiz-session.k6.js
```

### Results

| Run date | Base URL | p95 REST | p95 WS ack | Error rate | Status |
|----------|----------|----------|------------|------------|--------|
| — | — | — | — | — | Blocked on T40 (live gateway not yet implemented) |
