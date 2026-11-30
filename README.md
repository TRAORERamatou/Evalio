# Evalio

Evalio is an assessment platform for class quizzes and online assignments (topic T17 - QuizArena). The native Flutter app is for **students**; teachers use the **Next.js web PWA** (`web/`) for authoring, monitoring, grading and deliberation. Timed, server-enforced quizzes and traceable results are shared by both clients.

**Status:** design phase.

## Team
| Member | Role |
|---|---|
| Ramatou TRAORE | Team Lead |
| Israël Wa Nzambi NKUNA | API Lead |
| Zangafigué Mathias TRAORE | App Lead |
| KABORE Tegwende Odiane Elia Aziliz | Quality Lead |
| OUEDRAOGO Bowend-yaam Esther | Product / UX Lead |

## Links
Deployed API, release APK and demo video: to come. [Documentation](docs/README.md)

## Run locally
Needs Node.js 24, MongoDB (local or Atlas) and Flutter stable.
```bash
cd api && cp .env.example .env   # fill in the values
npm ci && npm run dev
# second terminal, Android emulator
cd app && flutter pub get && flutter run
# third terminal, teacher PWA
cd web && npm install && npm run dev
```
On a real phone, pass `--dart-define=API_URL=<reachable API URL>`. Use HTTPS (release builds block plain HTTP).

### With Docker (API + MongoDB, no local install)
```bash
cp .env.docker.example .env      # set JWT_ACCESS_SECRET
docker compose up --build        # API on http://localhost:3000/api/v1/health
docker compose down -v           # stop and wipe the database
```
Source changes in `api/src` reload automatically. MongoDB runs as a single-node replica set (transactions). From a tool on your machine (Compass, mongosh) use `mongodb://127.0.0.1:27017/?directConnection=true`. The Flutter app still runs on the host or an emulator; the Android emulator reaches the API at `http://10.0.2.2:3000`.

Production image: `docker build --target runtime -t evalio-api api` (non-root, built-in health check, reads the same environment variables as `.env.example`).

## Endpoints
See the [API contract](docs/06-api-contract.md).

## Demo seed (T30)
From `api/`, configure these variables in the untracked `api/.env` file:

```dotenv
NODE_ENV=development
MONGODB_URI=<local MongoDB URI>
ALLOW_SEED=true
SEED_PASSWORD=DemoSeed2026!
```

Run the seed from `api/`:

```bash
npm run seed
```

`SEED_PASSWORD` must be at least 10 characters; **every demo account uses that same password** (`DemoSeed2026!` above is only a local example, not a real secret). The seed is idempotent and recreates 8 accounts, 3 courses, 5 quizzes, 19 questions, 8 attempts and grading revisions. Passwords are hashed with Argon2id on every run. Re-running the seed is the migration path for an existing local demo database; other environments must recreate accounts or reset passwords manually until a dedicated migration task exists. Details and verification commands: [api/scripts/seed/README.md](api/scripts/seed/README.md).

### Test accounts
| Role | Email | Scenario |
|---|---|---|
| Super administrator | super.admin@example.org | Platform administration |
| Admin | admin.lycee@example.org | School administration |
| Teacher | t.ouedraogo@example.org | Owns all demo courses, grading and release |
| Student | amina.test@example.org | Can start Devoir 1, has a released result, can join `ALG7M3PX` |
| Student | ibrahim.kone@example.org | Ejected from Devoir 1 after 3 exits |
| Student | fatoumata.bance@example.org | Devoir 1 submitted, awaiting grading |
| Student | mariam.demo@example.org | Attempt in progress |
| Student | awa.traore@example.org | No courses (empty state) |

Software cannot prevent the use of a second device.
