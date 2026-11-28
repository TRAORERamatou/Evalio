# Prompt à transmettre à Claude — Reprise UI fidèle au design Figma Evalio

> Copie-colle **tout** le bloc ci-dessous dans Claude. Il est autonome : aucune connaissance préalable du projet n'est supposée.

---

## Contexte — à lire entièrement avant de coder

Tu rejoins le projet **Evalio**, une application académique de quizzes et évaluations pour les classes (projet de fin d'année, étudiants BIT Koudougou, Burkina Faso). Le dépôt est local :

```
/home/zangafigue/Desktop/CS27/Mobile_App_Development/evalio
```

L'équipe :
- Ramatou TRAORE — Team Lead
- Israël Wa Nzambi NKUNA — API Lead
- Zangafigué Mathias TRAORE — App Lead (celui qui te transmet ce prompt)
- KABORE Tegwende Odiane Elia Aziliz — Quality Lead
- OUEDRAOGO Bowend-yaam Esther — Product / UX Lead (peu disponible)

### Décisions produit à respecter
- L'**app mobile Flutter** est destinée aux **étudiants** et aux **enseignants** (ces derniers ont aussi un accès mobile).
- Les **enseignants** auront aussi un espace **PWA** (Next.js + TypeScript) sur le web — pas une app native séparée.
- Les rôles `admin` / `super_admin` sont **SHOULD** (backlog), pas dans le MVP.
- À la première connexion, l'app doit **lire le rôle** de l'utilisateur (retourné par `GET /me`) et fournir l'interface correspondante. Un élève peut s'inscrire directement sur mobile (`POST /auth/register` force `role: student`). Un enseignant est invité par e-mail, active son compte via la plateforme, puis se connecte sur mobile.
- Contexte Afrique de l'Ouest : connexions irrégulières, appareils modestes, Android dominant. Privilégier le hors-ligne et les petits payloads.

### Stack et état du dépôt (vérifié, ne pas supposer autre chose)
- **API** : Node/Express 5 + TypeScript, MongoDB/Mongoose, Zod, JWT. `api/src/routes/api.routes.ts` + `api/src/modules/grading/*`. Vérifications : `npm run typecheck`, `npm run lint`, `npm test`.
- **App** : Flutter 3.44 local, Material 3, `flutter_bloc`/`bloc`, `get_it`, `go_router`, `dio`, `flutter_secure_storage`, `shared_preferences`, `mocktail`, `bloc_test`. **La CI GitHub utilise Flutter 3.29** → n'utilise aucun widget API 3.32+ (ex. `RadioGroup` interdit ; utiliser `ListTile` + icônes).
- **Web** : `web/` = landing statique **Next.js App Router + TypeScript** (`web/app/page.tsx`, `web/app/layout.tsx`, `web/app/globals.css`), buildée avec `npm run build`.
- **Branches** : `app-lead`, `dev`, `main` alignées sur `0f78287`. Travaille sur **`app-lead`** (branche dédiée de Mathias) ; ne touche pas à `main`.
- **CI** : `.github/workflows/ci.yml` — jobs `api`, `app` (`dart format --set-exit-if-changed`, `flutter analyze --fatal-infos`, `flutter test`), `secrets`, `required`. Toute PR doit contenir des tests (`tests-present`).
- **Documentation de référence** (à lire) :
  - `docs/06-api-contract.md` — endpoints (43 MUST), format d'erreur, payloads, WebSocket `/live`.
  - `docs/07-ux.md` — navigation, blocs/cubits, états, accessibilité.
  - `docs/14-ui-design.md` — les **82 ID d'écrans** SH/ST/TE/AD/SA/STA avec wireframes et routes.
  - `docs/16-inventaire-ecarts.md` — inventaire vérifié de tout ce qui manque (API/app/web/PWA) avec recommandations.
  - `docs/15-guide-deploiement.md` — hébergement (Ramatou).
  - `designer/ASSETS.md` — checklist des assets.

## Sources du design — LA référence visuelle

1. **Figma** (accès en lecture, compte de Mathias connecté dans le navigateur) :
   `https://www.figma.com/design/J0jx4yPxiBLeb6vwdtkuep/rimeo?node-id=0-1&t=hZ7OCbGq8qoJIvqR-1`
2. **Overview locale** fidèle au Figma : `designer/Overview_firsts_screens_mobile.png` (1920×1026). Elle montre 5 frames : SH-01 Splash, SH-02 Connexion, SH-03 Inscription, SH-04 Invitation, SH-05 Profil, plus les frames ST.
3. **Node IDs Figma extraits** (pour ouvrir un frame directement : remplacer `node-id=0-1` par `node-id=X-Y`) :

| Écran | Node ID |
|---|---|
| SH-01 Splash Evalio | `1-412` |
| SH-02 Connexion | `1-348` |
| SH-03 Inscription | `1-177` |
| SH-04 Invitation | `1-265` |
| SH-05 Profil | `1-2` |
| ST-01 Mes cours | `2-769` |
| ST-02 Rejoindre un cours | `2-716` |
| ST-03 Cours | `2-452` et `2-105` |
| ST-04 Devoir 1 | `2-644` |
| ST-05 Avant de commencer | `3-1360` |
| ST-06 Question 4/20 | `3-1301` |
| ST-07 Question 9/20 | `3-1526` |
| ST-08 Grille 12/20 | `3-1154` |
| ST-09 Dialogue avertissement | `3-1875` |
| ST-10 Tentative terminée | `5-1953` |
| ST-11 Devoir remis | `3-1771` |
| ST-12 Résultats du devoir | `3-1584` |
| ST-13 Résultat pas encore disponible | `5-2309` |
| ST-14 Correction Q2 | `5-2393` |
| ST-15 Réclamation | `5-2035` |
| ST-16 Mes réclamations | `5-2140` |

### ⚠️ PROBLÈME CONSTATÉ — c'est la raison de ta mission

Les écrans actuellement codés **ne ressemblent pas au design** :
- **Couleurs fausses** : l'app utilise un thème **teal `#0F766E`** (issu de `docs/14-ui-design.md §3`), alors que le Figma utilise une palette **vert lime `#93FB11`** sur fond clair / texte sombre `#1A1C19`, `#000909`, gris `#5F5E5E`, blanc `#FFFFFF` (visibles dans le panneau Colors du Figma et dans les boutons des captures).
- **Typographie fausse** : le projet utilise Roboto générique ; le Figma a une identité visuelle propre (logo « evalio » en caractères ronds/gras, titres serrés, libellés uppercase pour les champs — ex. « MOT DE PASSE »).
- **Mise en page approximative** : les écrans ont été codés depuis les wireframes Markdown, pas depuis les frames Figma (ex. SH-02 : le Figma a le logo centré, « Content de vous revoir », sous-titre, bannière d'erreur rose, champs avec icônes @ / cadenas / œil, bouton lime pleine largeur, lien « Créer un compte étudiant »).

**Ta priorité absolue : la fidélité visuelle au Figma.** Tu dois :
1. Ouvrir les frames Figma (via les node IDs) ou regarder l'overview et ses recadrages, et **extraire les vraies valeurs** : couleurs exactes, tailles de police, poids, radius, espacements, icônes, libellés.
2. **Remplacer les tokens** dans `app/lib/core/theme/app_colors.dart` et `app_theme.dart` par la palette Figma (garde l'architecture des fichiers, zéro hex ailleurs). Mettre à jour `web/app/globals.css` (variables CSS) pour refléter la même palette.
3. **Réécrire les écrans existants** pour qu'ils collent au pixel près au design, sans casser la logique métier existante (cubits, blocs, repositories, tests).
4. Pour les écrans **non encore designer** dans le Figma, t'inspirer strictement des frames existants (mêmes couleurs, même typo, mêmes composants, mêmes radius) et des wireframes `docs/14-ui-design.md`.

## État réel du code — ce qui existe déjà (ne pas réécrire la logique inutilement)

**App (`app/lib/`)** :
- `core/` : `config.dart` (`apiUrl` via `--dart-define=API_URL`, **déjà suffixé `/api/v1`**), `network/dio_client.dart` (Bearer + mapping erreurs), `error/failure.dart`, `error/result.dart` (`Result`/`Success`/`FailureResult`), `di/get_it.dart`, `router/app_router.dart`, `theme/` (à corriger), `widgets/` (LoadingView, EmptyView, ErrorView, OfflineBanner, PendingBadge).
- `features/auth/` : données (User, AuthRepository, DTO, datasources) + `AuthBloc`, `LoginCubit`, `RegisterCubit` + écrans SH-02/03/04/05 + popup mot de passe oublié.
- `features/courses/` : cache-then-network, `CourseListBloc`, `JoinCourseCubit`, écrans ST-01/02.
- `features/quizzes/` + `features/attempts/` : quiz list, tentative (start/save/submit), ST-05 règles, ST-09 popup, ST-10 terminée, ST-11 soumise.
- `features/focus/` : spike native (FLAG_SECURE, MethodChannel/EventChannel) — **MainActivity.kt corrigé récemment** (`flutterEngine.dartExecutor.binaryMessenger`).
- Tests : 65 tests verts ; `flutter analyze --fatal-infos` vert ; format vert.

**Routes actuelles** (`app_router.dart`) : `/login`, `/register`, `/forgot-password`, `/invite/:token`, `/profile`, `/help`, `/history`, `/notifications`, `/appeals`, `/courses`, `/courses/join`, `/courses/:courseId/quizzes`, `/courses/:courseId/quizzes/:quizId/rules`, `/courses/:courseId/quizzes/:quizId/attempt`, `/attempt-ended`, `/submitted`, `/focus-test`. Garde auth via `isAuthenticated` + `refreshListenable` — **à rendre role-aware** (voir plus bas).

**API** : auth (register/login/me/refresh/logout), courses, enrollments, quizzes (create/list), attempts (start/answers/submit/detail), grading T26 (notes/délibération/release/révisions). **Manquant** : `POST /invitations/accept`, quiz/question CRUD complet, exits/heartbeat, results/stats/leaderboard, live WebSocket. Voir `docs/16-inventaire-ecarts.md`.

**Web** : landing statique Next.js + TS, aucun appel API, aucune auth, pas de PWA.

## Ta mission (par lots, dans cet ordre)

### Lot 1 — Refonte visuelle des écrans d'auth (commencer ici)
1. Extraire les vraies valeurs du Figma (frames SH-02 `1-348`, SH-03 `1-177`, SH-04 `1-265`, SH-05 `1-2`, SH-01 `1-412`).
2. Corriger `app_colors.dart` / `app_theme.dart` (palette lime Figma) et `web/app/globals.css`.
3. Réécrire `login_screen.dart`, `register_screen.dart`, `invitation_screen.dart`, `profile_screen.dart`, `forgot_password_screen.dart` pour une fidélité maximale : logo, titre, sous-titre, bannière d'erreur, champs avec icônes, libellés uppercase, boutons lime, liens, bottom nav, avatars, cartes.
4. Ajuster les tests widget existants (`app/test/features/auth/presentation/auth_screens_test.dart`) et garder `flutter analyze --fatal-infos` + `flutter test` verts.
5. Commit + push sur `app-lead`. **Puis t'arrête et préviens Mathias** : il relance l'app sur son téléphone et te fait un retour avant que tu continues.

### Lot 2 — Écrans du flux tentative
Réécrire ST-01/02, ST-05, ST-06/07 (question choix + rédaction), ST-08 (grille), ST-09 (popup avertissement), ST-10, ST-11 selon les frames Figma listées. Intégrer le focus guard (T25) dans la tentative : sur sortie, incrémenter `exitCount` via `POST /attempts/:id/exits` (endpoint à créer côté API si absent) et afficher ST-09.

### Lot 3 — Navigation par rôle + invitation
- `POST /invitations/accept` côté API (token single-use → crée un user avec rôle `teacher`/`admin` issu de l'invitation).
- Router role-aware : étudiant → `/courses` ; enseignant → espace enseignant mobile (monitoring des tentatives, grading rapide) ; admin/super → redirection ou message « non disponible sur mobile ».
- Brancher SH-04 sur l'endpoint réel.

### Lot 4 — Écrans manquants (s'inspirer de l'existant)
ST-03/04, ST-12/13/14, ST-15/16, ST-17..21, STA-xx — dans l'ordre de priorité du MVP (voir `docs/16-inventaire-ecarts.md`). Pour chaque nouvel écran : mêmes tokens, mêmes composants, tests widget.

### Lot 5 — PWA enseignants (web)
Dans `web/` (Next.js + TS), transformer la landing en espace enseignant : auth, dashboard, quiz editor, questions, attempts monitor, grading, délibération, stats. Design system aligné avec l'app (mêmes tokens CSS). PWA : `manifest.json`, service worker, icônes.

## Méthode de travail — IMPORTANT

- **Un lot à la fois.** À la fin de chaque lot : commit, push sur `app-lead`, vérifs vertes, puis **message à Mathias** : « Lot N terminé, relance l'app sur ton téléphone ». Tu attends son retour avant le lot suivant.
- **Avant de coder un lot**, présente un court plan (fichiers touchés → changements → vérifs) et attends l'accord de Mathias pour les lots 2+.
- **Vérifications obligatoires avant chaque commit** :
  ```bash
  cd app
  /opt/flutter/bin/dart format --output=none --set-exit-if-changed .
  /opt/flutter/bin/flutter analyze --fatal-infos
  /opt/flutter/bin/flutter test
  ```
  (Flutter binaire : `/opt/flutter/bin/flutter` — `flutter` seul n'est pas sur le PATH.)
- **Compatibilité CI Flutter 3.29** : pas de `RadioGroup`, pas d'API 3.32+.
- **Zéro secret** dans le dépôt. `.env` gitignoré.
- **Pas d'emojis** dans les livrables (Material Icons uniquement).
- **Commentaires en français**, code lisible et pédagogique (Mathias doit pouvoir reprendre seul).
- Ne modifie pas `main`. Ne supprime pas de branches sans accord.
- Si tu trouves un blocage (endpoint absent, accès Figma refusé, information manquante), **arrête-toi et demande** plutôt que d'improviser.
- Pour l'accès Figma : le navigateur de Mathias est connecté ; ouvre le lien avec le node-id du frame ciblé. Si le canvas met du temps à charger, utilise `designer/Overview_firsts_screens_mobile.png` et recadre-la avec PIL pour lire chaque frame.

## Définition de « terminé » pour un lot
- Fidélité visuelle conforme au Figma (couleurs, typo, spacing, icônes) — Mathias valide sur son téléphone.
- Logique métier conservée (cubits/blocs/repos existants non cassés).
- Tests existants + nouveaux tests verts.
- `analyze --fatal-infos` et `dart format --set-exit-if-changed` verts.
- Commit poussé sur `app-lead` + message à Mathias.

## Pour commencer
Réponds par un **plan court** pour le Lot 1 (fichiers touchés, valeurs Figma que tu vas extraire, vérifications), puis attends l'accord avant de coder.
