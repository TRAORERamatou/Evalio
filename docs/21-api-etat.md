# 21 — API Evalio : état réel des routes (30 novembre 2026)

**Source vérifiée :** `api/src/routes/api.routes.ts`, `api/src/modules/*/*.routes.ts`, `api/src/server.ts`, `docs/06-api-contract.md`.

## Résumé

| Domaine | Implémenté | Manquant |
|---|---|---|
| Auth | register, login, me, refresh, logout | `POST /invitations/accept` (dépend PR #28) |
| Courses | create, list, get by id | PATCH, join-code regenerate, members GET/DELETE, quizzes imbriqués (partiel via module) |
| Enrollments | POST `/enrollments` (module) | — |
| Quizzes (module) | create, list, get, PATCH, DELETE, publish, unpublish, close | GET by id complet selon contrat (à vérifier), stats, leaderboard |
| Questions (module) | GET/POST by quiz, PATCH/DELETE by id | — |
| Attempts | create, save answer, submit, detail | list `/quizzes/:id/attempts`, exits, heartbeat, grants, result |
| Grading (module) | PATCH grade, GET revisions, deliberate, release | auto-grading QCM (FR-GRD-01) |
| Admin / Super | — | toutes les routes C1/C2 (stubs dans PR #28 non mergée) |
| Appeals | — | toutes |
| Live WebSocket | gateway dans PR #28 (non mergée, JWT partiel) | 9 événements opérationnels |
| Health | GET `/health` | — |

## 1. Routes réellement en place dans `dev` (HEAD 2aded1a)

### `api/src/routes/api.routes.ts` (inline)
| Méthode | Route | Notes |
|---|---|---|
| GET | `/api/v1/health` | 200 `{"data":{"status":"ok"}}` |
| POST | `/auth/register` | force `role: student` |
| POST | `/auth/login` | renvoie `{user, accessToken, refreshToken, token}` |
| GET | `/me` | Bearer, renvoie l'utilisateur |
| POST | `/auth/refresh` | renvoie de nouveaux tokens |
| POST | `/auth/logout` | clear côté serveur (session mémoire) |
| POST | `/courses` | teacher/admin/super |
| GET | `/courses` | filtrage par rôle |
| GET | `/courses/:courseId` | 404 si absent |
| POST | `/attempts` | renvoie les questions (sans champs de correction) |
| POST | `/attempts/:attemptId/answers` | questionId conservé, remplace un doublon, 403/409 |
| POST | `/attempts/:attemptId/submit` | statut `submitted` |
| GET | `/attempts/:attemptId` | détail tentative |

### Modules montés dans `server.ts`
| Module | Routes |
|---|---|
| `enrollments` | `POST /enrollments` (join code) |
| `quizzes` | `GET/POST /courses/:courseId/quizzes`, `GET/PATCH/DELETE /quizzes/:quizId`, `POST /quizzes/:quizId/{publish,unpublish,close}` |
| `questions` | `GET/POST /quizzes/:quizId/questions`, `PATCH/DELETE /questions/:questionId` |
| `grading` | `PATCH /attempts/:attemptId/grades/:questionId`, `GET /attempts/:attemptId/revisions`, `POST /quizzes/:quizId/{deliberate,release}` |

## 2. Endpoints MUST du contrat absents de `dev` (24)

| # | Endpoint | Rôle | Priorité |
|---|---|---|---|
| 1 | `PATCH /courses/{courseId}` | teacher owner | haute |
| 2 | `POST /courses/{courseId}/join-code` (régénération) | teacher owner | moyenne |
| 3 | `GET /courses/{courseId}/members` | teacher owner | moyenne |
| 4 | `DELETE /courses/{courseId}/members/{studentId}` | teacher owner | moyenne |
| 5 | `GET /courses/{courseId}/quizzes` | teacher/student | présent via module — à confirmer filtres |
| 6 | `GET /quizzes/{quizId}` | teacher/student | présent via module — à confirmer masquage questions |
| 7 | `GET /quizzes/{quizId}/attempts` | teacher owner | haute (bloque PWA grading/live) |
| 8 | `POST /quizzes/{quizId}/grants` | teacher owner | moyenne |
| 9 | `POST /attempts/{attemptId}/exits` | student, idempotent | haute (focus guard) |
| 10 | `POST /attempts/{attemptId}/heartbeat` | student | haute |
| 11 | `GET /attempts/{attemptId}/result` | student/libéré ou teacher | haute (bloque PWA résultats) |
| 12 | `GET /quizzes/{quizId}/stats` | teacher | moyenne |
| 13 | `GET /quizzes/{quizId}/leaderboard` | teacher | moyenne |
| 14 | `POST /quizzes/{quizId}/live-sessions` | teacher, choix seul | haute (bloque PWA live) |
| 15 | `POST /live-sessions/join` | student, PIN | haute |
| 16 | `GET /live-sessions/{sessionId}` | host/participant | haute |
| 17 | `POST /invitations/accept` | public, token single-use | haute (activation enseignant) |
| 18 | `/appeals` POST/GET/PATCH | student/teacher | moyenne |
| 19 | `/admin/*` (programmes, cohorts, classes, teachers, invitations, grading-scale, grade-sheets) | admin établissement | moyenne (PWA admin en démo) |
| 20 | `/super/*` (schools, users, stats, audit) | super_admin | moyenne (PWA super-admin en démo) |
| 21 | `/courses/{courseId}/gradebook` GET/PUT | teacher | moyenne |
| 22 | `/courses/{courseId}/grade-sheets*` | teacher/admin | basse |

## 3. Endpoints SHOULD — 0 implémenté (backlog)
Administration plateforme, super administration, appels/grades révisés, feuilles de notes et PDF, WebSocket `/live` opérationnel. La PR #28 (Kodek-10) tente de combler B3/B4/B6/B7/C1/C2 mais **n'est pas fusionnable** : stubs `temp-id`, JWT socket partiel, 404→500, tests WebSocket en échec, conflit avec `dev`. Dernier blocage documenté : https://github.com/TRAORERamatou/Evalio/pull/28#issuecomment-7275177614 .

## 4. Ce qui fonctionne réellement (vérifié)
- Seed : 8 comptes (dont `super.admin@example.org` / `DemoSeed2026!`), 3 cours avec joinCodes, 5 quiz, 19 questions, 8 tentatives, 3 révisions.
- Login étudiant/enseignant → 200 + token ; `GET /courses` → 3 cours ; `GET /courses/:id/quizzes` → 5 quiz ; `GET /quizzes/:id/questions` → 4 questions ; `GET /attempts/:id/revisions` → 200.
- Cycle tentative complet : `POST /attempts` (201 + questions) → `POST /attempts/:id/answers` (200) → `POST /attempts/:id/submit` (200) → `GET /attempts/:id` (statut, réponses).
- CI : typecheck, lint, 84 tests API verts ; app Flutter 171 tests verts ; web build 41 pages.

## 5. Priorité de complétion recommandée
1. PR #28 : corriger les 4 points + tests + conflit `dev` (Israël) → endpoints B3/B4/B6/B7/C1/C2.
2. `POST /invitations/accept` (activation enseignant — dépend 1).
3. `GET /quizzes/:id/attempts`, `GET /attempts/:id/result` (débloque PWA grading/résultats).
4. `exits`/`heartbeat` (débloque focus guard complet T25).
5. WebSocket live + events (débloque PWA live).
6. Auto-grading QCM (FR-GRD-01).
