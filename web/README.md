# PWA Evalio — landing et espace enseignant

Next.js App Router + TypeScript. La landing (`app/page.tsx`) reste statique ;
l'espace enseignant (`app/teachers/`) consomme l'API REST.

## Configuration

```bash
cd web
cp .env.example .env.local
npm ci
npm run dev
```

`NEXT_PUBLIC_API_URL` est la base API **avec** le suffixe `/api/v1` :

- local : `http://localhost:3000/api/v1`
- production : `https://<service-api>/api/v1`

La variable est publique par construction (`NEXT_PUBLIC_`) : elle contient une
URL, jamais un secret. En HTTPS, l'URL API doit aussi être en HTTPS sinon le
navigateur bloque la requête (contenu mixte).

## Connexion

`/login` appelle `POST /auth/login` et accepte uniquement les rôles
`teacher`, `admin` et `super_admin`. Le token d'accès est conservé dans
`localStorage` (`evalio.accessToken`) et ajouté comme `Authorization: Bearer`
à chaque appel via `lib/api.ts`. Aucun token n'est exposé au serveur Next.js.

## Pages enseignant

| Route | Rôle |
|---|---|
| `/teachers` | Liste des cours (`GET /courses`) |
| `/teachers/courses/[courseId]` | Quizzes du cours (`GET /courses/:courseId/quizzes`) |
| `/teachers/quizzes/[quizId]/attempts` | Tentatives du quiz (`GET /quizzes/:quizId/attempts`) |
| `/teachers/quizzes/[quizId]/grading` | Correction des réponses écrites (`PATCH /attempts/:attemptId/grades/:questionId`) |
| `/teachers/quizzes/[quizId]/deliberation` | Délibération et publication (`POST .../deliberate`, `POST .../release`) |
| `/teachers/attempts/[attemptId]/revisions` | Historique immuable des notes (`GET /attempts/:attemptId/revisions`) |

Chaque page gère les états chargement, vide et erreur (avec bouton Réessayer).
Les notes sont saisies en points puis converties en centièmes avant envoi ;
le motif de révision est demandé après délibération, comme l'exige le contrat.

`GET /quizzes/:quizId/attempts` est documenté dans `docs/06-api-contract.md`
mais pas encore implémenté dans `api/src/routes/api.routes.ts` : tant qu'il
manque, les pages de tentatives, de correction et de délibération affichent
l'état erreur. Les quatre endpoints PATCH/POST/GET de T26, eux, sont implémentés.

## Design

Tokens Figma centralisés dans `app/globals.css` et `designer/DESIGN-TOKENS.md` :
lime `#93FB11`, fond `#F9FAF5`, police Liberation Sans. Les feuilles de style
de l'espace enseignant utilisent uniquement ces variables CSS.
