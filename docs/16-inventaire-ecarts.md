# 16 — Inventaire des écarts : API, app Flutter, web/PWA

**Date :** 28 novembre 2026  
**Destinataires :** Ramatou (Team Lead), Israël (API Lead), Mathias (App Lead), Odiane (Quality Lead), Esther (Product / UX Lead).  
**Destination :** document de répartition de travail, à partager tel quel avec l'équipe.  
**Branche :** `dev`. **État vérifié :** `07afd66` (worktree `/tmp/opencode/inventaire-worktree`). La publication a intégré la PR #20 (`b5b9498`), qui ne modifie que `api/tsconfig.json` : aucun constat du document n'est affecté.

## 1. Objet

### Règle de lecture

Chaque constat de ce document a été vérifié dans un fichier du dépôt à cet HEAD. Les chemins cités sont relatifs à la racine du dépôt et les numéros de ligne se rapportent au fichier à `07afd66`. Aucune affirmation n'est reprise d'une note ancienne sans confrontation au code. Lorsqu'une information n'existe ni dans le code ni dans les documents (par exemple un identifiant de nœud Figma), elle est écrite explicitement `[À CONFIRMER]`.

| Domaine | Cible vérifiable | État vérifié | Écart net |
|---|---|---|---|
| API, endpoints MUST (`docs/06-api-contract.md` §2) | 43 opérations | 19 présentes, dont 3 avec un chemin ou un verbe différent du contrat ; 24 absentes | 24 absentes + 3 à aligner + durcissements transverses |
| API, endpoints SHOULD (§3) | 23 lignes de tableau, 29 opérations | 0 opération | 29 opérations, backlog |
| WebSocket `/live` (§5) | 9 événements | 0 gateway, aucune dépendance socket côté API | 9 événements |
| App Flutter, écrans (`docs/14-ui-design.md`) | 82 écrans SH/ST/TE/AD/SA/STA | 13 fichiers d'écran Dart, dont 1 écran de spike et 1 écran-invitation non fonctionnel ; 4 routes placeholder | 69 écrans absents ou non conformes |
| Web / PWA | Espace enseignant complet | 1 landing statique Next.js + TypeScript, 0 requête API, 0 authentification, 0 manifest, 0 service worker | Espace PWA entier à construire |
| Tests | Un test par logique et une autorisation par ressource (SRS A12, F11) | 34 cas `it()` côté API, 37 cas `test()`/`it()` côté app | Couverture limitée au health, aux modèles, à l'auth UI, aux cours, à l'attempt submit et au grading |

## 2. Périmètre produit et rôles

### 2.1 Qui utilise quoi

Décision de Mathias (App Lead) à intégrer dans la répartition : **l'application Flutter couvre les étudiants et les enseignants** ; les enseignants ont un accès mobile pour le suivi et les actions rapides. **L'espace complet des enseignants est une PWA web**, pas une seconde application native. Les rôles `admin` et `super_admin` restent au niveau SHOULD côté web, sans application mobile dédiée.

| Code | Rôle | Mobile Flutter | Web / PWA | Niveau | Fondement vérifiable |
|---|---|---|---|---|---|
| P | Public | Routes `/login`, `/register`, `/invite/:token` (`app/lib/core/router/app_router.dart:39-56`) | Landing public, puis écran de connexion PWA à créer | MUST | `docs/02-srs.md:24`, `docs/06-api-contract.md:30-33,83` |
| S | `student` | Cible principale : cours, tentative, résultats, appel | Non prévu | MUST | `docs/02-srs.md:9`, `docs/14-ui-design.md:34-57` |
| T | `teacher` | Accès mobile retenu : monitoring, correction rapide, délibération à confirmer | Espace complet retenu par l'App Lead : éditeur de quiz, questions, suivi, statistiques, bulletins | MUST (mobile + PWA) | Décision App Lead ; `docs/14-ui-design.md:59-88` (TE-01..27) |
| A | `admin` établissement | Aucun écran mobile prévu | SHOULD, écrans AD-01..07 | SHOULD | `docs/02-srs.md:87-95`, `docs/14-ui-design.md:90-99` |
| SA | `super_admin` | Aucun écran mobile prévu | SHOULD, écrans SA-01..09 | SHOULD | `docs/02-srs.md:113-122`, `docs/14-ui-design.md:101-112` |

Conséquence documentaire : `docs/01-prd.md:4` classe explicitement le « web client » parmi les non-objectifs. Le choix PWA enseignant inverse cette décision. Il faut mettre à jour le PRD, sinon la PWA sera livrée hors périmètre déclaré (voir §8, décision 5).

### 2.2 Prise en compte du rôle à la première connexion

| Étape | Comportement attendu | État vérifié |
|---|---|---|
| Élève | S'inscrit directement sur mobile ; `POST /auth/register` force `role: 'student'` | Conforme dans `api/src/routes/api.routes.ts:39-46`. Le DTO lit le rôle (`app/lib/features/auth/data/models/user_dto.dart:99-110`) mais le routeur ne s'en sert pas. |
| Enseignant invité | Active son compte via la plateforme, puis se connecte sur mobile | Bloqué : `POST /invitations/accept` n'existe pas côté API. L'écran SH-04 (`app/lib/features/auth/presentation/screens/invitation_screen.dart:111-129`) affiche uniquement un dialogue « Activation à venir ». Le contrat range cet endpoint en SHOULD (`docs/06-api-contract.md:83`) alors qu'il est MUST fonctionnel pour ce flux. |
| Enseignant connecté | Arrivée sur l'espace enseignant mobile/PWA selon le rôle | Non fait : le redirect du routeur est binaire authentifié/non authentifié vers `/courses` (`app/lib/core/router/app_router.dart:29-37`). Aucune route TE-xx n'est enregistrée. |
| Admin / super-admin | Routage SHOULD vers AD-01 / SA-01 | Non fait, acceptable au titre du SHOULD. La table de navigation cible existe dans `docs/14-ui-design.md:132-140`. |

### 2.3 Répartition des exigences par domaine

| Domaine | Exigences | Niveau | Surface cible |
|---|---|---|---|
| Auth | FR-AUTH-01..04 | MUST | API + mobile + PWA |
| Cours et inscriptions | FR-CRS-01..04 | MUST | API + mobile + PWA |
| Quiz et questions | FR-QZ-01..05 | MUST | API + PWA (édition) + mobile (lecture) |
| Tentatives | FR-ATT-01..09 | MUST | API + mobile |
| Protection focus | FR-FOC-01..09 | MUST | API + mobile |
| Correction, délibération, résultats | FR-GRD-01..08 | MUST | API + mobile + PWA |
| Quiz en direct | FR-LIV-01..07 | MUST avancé | API WebSocket + mobile + PWA |
| Administration établissement | FR-ADM-01..06 | SHOULD | API + PWA |
| Bulletins et appels | FR-SHT-01..06, FR-APL-01..06 | SHOULD | API + PWA + mobile (lecture) |
| Administration plateforme | FR-SUP-01..07 | SHOULD | API + PWA |

## 3. API — routes implémentées et manquantes

Sources d'état : `api/src/routes/api.routes.ts`, `api/src/modules/grading/*`, `api/src/server.ts`, `api/src/app.ts`, `api/src/middleware/rate-limit.middleware.ts`, `api/test/*`. Référence contractuelle : `docs/06-api-contract.md`.

### 3.1 Tableau A — endpoints MUST présents dans le code

La colonne « Conformité » distingue la simple présence d'une route de sa conformité au contrat. Les trois lignes notées « Chemin/verbe à aligner » sont comptées comme présentes dans le bilan, mais restent des écarts d'interface.

| # | Méthode | Chemin du contrat | Implémentation vérifiée | Rôle / règle | Conformité | Tâche |
|---|---|---|---|---|---|---|
| 1 | POST | `/auth/register` | `api/src/routes/api.routes.ts:21-83` | P | Partiel : mot de passe stocké en clair, 8 caractères minimum au lieu de 10, token 24 h au lieu de 15 min | T11 |
| 2 | POST | `/auth/login` | `api/src/routes/api.routes.ts:85-144` | P | Partiel : comparaison en clair (`:100`), token 24 h, `isActive` non vérifié | T11 |
| 3 | POST | `/auth/refresh` | `api/src/routes/api.routes.ts:172-194` | P, refresh token | Partiel : aucun rotate, aucune révocation, même secret que l'access token | T11 |
| 4 | POST | `/auth/logout` | `api/src/routes/api.routes.ts:196-198` | Self | Partiel : `204` immédiat, aucune révocation de session | T11 |
| 5 | GET | `/me` | `api/src/routes/api.routes.ts:147-170` | any | Présent ; `isActive` non contrôlé | T11 |
| 6 | GET | `/courses?search=` | `api/src/routes/api.routes.ts:233-245` | S: Enr, T: Own | Partiel : `Course.find({isArchived:false})` sans pagination, recherche ni filtre par utilisateur | T14 |
| 7 | POST | `/courses` | `api/src/routes/api.routes.ts:204-231` | T | Présent ; `joinCode` généré par `Math.random()` (`:206`), uniquement 8 caractères | T14 |
| 8 | GET | `/courses/{courseId}` | `api/src/routes/api.routes.ts:247-269` | Own ou Enr | Partiel : aucun contrôle Own/Enr | T14 |
| 9 | POST | `/enrollments` | `api/src/routes/api.routes.ts:272-292` | S, `joinCode` | Partiel : valide le code mais ne crée aucune inscription persistée | T14 |
| 10 | GET | `/courses/{courseId}/quizzes` | `api/src/routes/api.routes.ts:295-304` | Own (tout), Enr (non-draft) | Partiel : aucun filtre de statut ni de rôle | T14 |
| 11 | POST | `/courses/{courseId}/quizzes` | `POST /quizzes` dans `api/src/routes/api.routes.ts:309-333` | Own | **Chemin/verbe à aligner** : `courseId` est dans le corps, pas dans le chemin | T20 |
| 12 | POST | `/quizzes/{quizId}/attempts` | `POST /attempts` dans `api/src/routes/api.routes.ts:352-377` | Enr | **Chemin/verbe à aligner** ; aucune vérification d'inscription, de fenêtre, de tentatives restantes, ni calcul de `deadline`/`serverTime` | T22 |
| 13 | GET | `/attempts/{attemptId}` | `api/src/routes/api.routes.ts:465-496` | Self ou Own | Partiel : seul `Self` est accepté, un enseignant propriétaire reçoit 403 (`:478-485`) | T22 |
| 14 | PUT | `/attempts/{attemptId}/answers/{questionId}` | `POST /attempts/:attemptId/answers` dans `api/src/routes/api.routes.ts:379-418` | Self, en cours | **Chemin/verbe à aligner** ; pas d'idempotence, pas de contrôle `deadline + 5 s`, pas de contrôle de propriété | T22 |
| 15 | POST | `/attempts/{attemptId}/submit` | `api/src/routes/api.routes.ts:421-462` | Self, idempotent | Partiel : contrôle de propriété (`:435`), mais aucune idempotence, aucun `endReason`, aucun contrôle de deadline | T22 |
| 16 | PATCH | `/attempts/{attemptId}/grades/{questionId}` | `api/src/modules/grading/grading.routes.ts:13-18`, service `:35-124` | Own ; `reason` requis après délibération | Le plus conforme : contrôle d'appartenance via `assertCourseOwner` (`grading.policy.ts:8-12`), limite `awarded <= points` (`:57-61`), raison obligatoire (`:63-68`), révision ajoutée (`:97-104`). Rôles autorisés élargis à admin et super_admin. | T26 |
| 17 | GET | `/attempts/{attemptId}/revisions` | `api/src/modules/grading/grading.routes.ts:20-25`, service `:126-135` | Own | Présent, avec contrôle d'appartenance | T26 |
| 18 | POST | `/quizzes/{quizId}/deliberate` | `api/src/modules/grading/grading.routes.ts:27-32`, service `:137-171` | Own | Partiel : vérifie `in_progress` et réponses non corrigées, mais accepte un quiz `published` non clos (voir §3.5) | T26 |
| 19 | POST | `/quizzes/{quizId}/release` | `api/src/modules/grading/grading.routes.ts:34-39`, service `:173-218` | Own | Partiel : libération immédiate possible sans contrôle de fenêtre ; dates d'appel non validées | T26 |

### 3.2 Tableau B — endpoints MUST absents, par domaine

Total : 24 opérations contractuelles absentes. La colonne « Dépendances » indique l'état réel vérifié des prerequisites, pas une estimation.

#### B1. Auth et invitations

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| POST | `/invitations/accept` | P, jeton à usage unique, 7 jours | **Bloquant pour le flux enseignant** bien que classé SHOULD au contrat (`docs/06-api-contract.md:83`) | À créer [À CONFIRMER] : T11 étendu ou nouvelle tâche | Modèle User présent (`api/src/modules/users/users.model.ts`) ; aucun modèle d'invitation dans `api/src/modules/` ; écran SH-04 en place mais inactif |

#### B2. Cours et inscriptions

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| PATCH | `/courses/{courseId}` | Own, archive inclus | MUST | T14 | Modèle Course présent ; schemas `validateUpdateCourse` déjà écrit mais non branché (`api/src/modules/api-validation.ts:91-115`) |
| POST | `/courses/{courseId}/join-code` | Own, régénération | MUST | T14 | `course.joinCode` existe et possède un index unique (`courses.model.ts:27-32,44`) |
| GET | `/courses/{courseId}/members` | Own | MUST | T14 | Aucun modèle d'inscription dans `api/src/modules/` : à créer |
| DELETE | `/courses/{courseId}/members/{studentId}` | Own | MUST | T14 | Idem |

#### B3. Quiz et questions

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| GET | `/quizzes/{quizId}` | Own ou Enr, sans questions pour S | MUST | T20 | `Quiz` et `Question` présents ; aucune route GET par id |
| PATCH | `/quizzes/{quizId}` | Own, non gelé | MUST | T20 | `firstAttemptAt` présent dans le modèle (`quiz.model.ts:28,102`) mais non exploité dans les routes |
| DELETE | `/quizzes/{quizId}` | Own, brouillon seulement | MUST | T20 | Idem |
| POST | `/quizzes/{quizId}/publish` | Own | MUST | T20 | `validateCreateQuiz` accepte `status: published` à la création (`api-validation.ts:127`) : publication non contrôlée |
| POST | `/quizzes/{quizId}/unpublish` | Own, aucune tentative | MUST | T20 | Aucun contrôle de tentative dans les routes présentes |
| POST | `/quizzes/{quizId}/close` | Own | MUST | T20 | Aucune transition automatique `published` → `closed` dans le code |
| GET | `/quizzes/{quizId}/questions` | Own | MUST | T20 | `Question` présent (`question.model.ts`), aucune route |
| POST | `/quizzes/{quizId}/questions` | Own, non gelé | MUST | T20 | Idem |
| PATCH | `/questions/{questionId}` | Own, non gelé | MUST | T20 | Idem |
| DELETE | `/questions/{questionId}` | Own, non gelé | MUST | T20 | Idem |

#### B4. Tentatives et focus

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| POST | `/attempts/{attemptId}/exits` | Self, idempotent par `clientEventId` | MUST | T24 | `IAttemptExit`, `exitCount`, `lastHeartbeatAt` présents dans `attempt.model.ts:17-19,37-42,90-105` ; aucune route. Le canal native `bf.evalio/focus/events` existe côté app (`app/android/.../MainActivity.kt:33-43`) mais n'est pas branché sur une tentative. |
| POST | `/attempts/{attemptId}/heartbeat` | Self | MUST | T24 | `lastHeartbeatAt` présent, aucune route |
| GET | `/quizzes/{quizId}/attempts` | Own | MUST | T22 | `AttemptSchema` possède les index par quiz (`attempt.model.ts:131-135`) ; aucune route de liste |
| POST | `/quizzes/{quizId}/grants` | Own | MUST | T22, T24 | Aucun champ de tentative supplémentaire dans le modèle ; `maxAttempts` présent dans `quiz.model.ts:14,57-61` mais non appliqué |

#### B5. Correction

Aucune ligne de la table MUST concernant la correction n'est absente : les quatre routes sont présentes (tableau A, lignes 16 à 19). L'écart est **interne à la logique**, pas dans la table de routes : FR-GRD-01 (notation automatique des questions à choix) n'est pas implémenté. `computeAttemptScore` (`api/src/modules/grading/grading.service.ts:10-12`) additionne uniquement les champs `awarded` saisis manuellement ; `correctOptionIds` n'est lu nulle part hors du modèle (`api/src/modules/questions/question.model.ts:11,66-68`). Voir §3.5, point 5.

#### B6. Résultats, statistiques, classement

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| GET | `/attempts/{attemptId}/result` | Self après libération, ou Own | MUST | T28 | `score` et `maxScore` présents (`attempt.model.ts:21-22,114-123`) ; `appealDeadline` et `appealAnswersAt` présents (`quiz.model.ts:100-101`) ; aucune route de résultat |
| GET | `/quizzes/{quizId}/stats` | Own, par question et par étudiant | MUST | T28 | Index `quizId + score` présent ; aucune route |
| GET | `/quizzes/{quizId}/leaderboard` | Own ; Enr si activé et libéré | MUST | T28 | `settings.leaderboard` présent (`quiz.model.ts:87-90`) ; aucune route |

#### B7. Quiz en direct et WebSocket

| Verbe | Chemin | Rôle / règle | Priorité | Tâche | Dépendances |
|---|---|---|---|---|---|
| POST | `/quizzes/{quizId}/live-sessions` | Own, choix uniquement | MUST avancé | T40 | Aucun modèle de session live dans `api/src/modules/` |
| POST | `/live-sessions/join` | Enr, corps `pin` | MUST avancé | T40 | Idem ; aucune limite de débit dédiée |
| GET | `/live-sessions/{sessionId}` | Hôte ou participant | MUST avancé | T40 | Idem |

### 3.3 Tableau C — endpoints SHOULD manquants (backlog)

Aucune de ces opérations n'est implémentée. Elles sont à traiter uniquement après les MUST, conformément à `docs/11-task-distribution.md:71-72`. L'endpoint `/invitations/accept` est signalé à part car il débloque le flux enseignant retenu.

#### C1. Administration établissement (A)

| Verbe | Chemin | Tâche de référence | Priorité |
|---|---|---|---|
| GET, POST | `/admin/programmes`, `/admin/cohorts`, `/admin/classes` (6 opérations) | Backlog, hors T01–T53 | Backlog |
| PATCH, DELETE | `/admin/{resource}/{id}` | Backlog | Backlog |
| PUT | `/admin/grading-scale` | Backlog | Backlog |
| POST, GET | `/admin/invitations` | Backlog, mais nécessaire pour activer un prof invité | Backlog, à réévaluer |
| PUT | `/admin/teachers/{teacherId}/assignments` | Backlog | Backlog |

#### C2. Administration plateforme (SA)

| Verbe | Chemin | Tâche de référence | Priorité |
|---|---|---|---|
| GET, POST | `/super/schools` | Backlog | Backlog |
| PATCH | `/super/schools/{schoolId}` | Backlog | Backlog |
| POST | `/super/schools/{schoolId}/admins` | Backlog | Backlog |
| GET | `/super/users?search=&role=&schoolId=` | Backlog | Backlog |
| PATCH | `/super/users/{userId}` | Backlog | Backlog |
| GET | `/super/stats` | Backlog | Backlog |
| GET | `/super/audit-logs?actorId=&action=&from=&to=` | Backlog | Backlog |

Aucun modèle `School`, `Programme`, `Cohort`, `ClassGroup` ni `AuditLog` n'existe dans `api/src/modules/` ; les champs `schoolId` et `classGroupId` ne sont que des références dans `User` et `Course`.

#### C3. Invitation

| Verbe | Chemin | Tâche de référence | Priorité |
|---|---|---|---|
| POST | `/invitations/accept` | À créer [À CONFIRMER] | **Bloquant pour l'enseignant** ; arbitrage à prendre en §8 |

#### C4. Bulletins et feuilles de notes (T, A, S)

| Verbe | Chemin | Tâche de référence | Priorité |
|---|---|---|---|
| GET, PUT | `/courses/{courseId}/gradebook` | Backlog | Backlog |
| PUT | `/courses/{courseId}/components/{componentId}/grades/{studentId}` | Backlog | Backlog |
| GET | `/courses/{courseId}/grade-sheet` | Backlog | Backlog |
| POST | `/courses/{courseId}/grade-sheets` | Backlog | Backlog |
| GET | `/grade-sheets/{sheetId}` | Backlog | Backlog |
| GET | `/grade-sheets/{sheetId}/pdf` | Backlog | Backlog |
| GET | `/admin/grade-sheets` | Backlog | Backlog |

#### C5. Appels (appeals)

| Verbe | Chemin | Tâche de référence | Priorité |
|---|---|---|---|
| POST | `/attempts/{attemptId}/appeals` | Backlog | Backlog |
| GET | `/appeals` | Backlog | Backlog |
| PATCH | `/appeals/{appealId}` | Backlog | Backlog |

### 3.4 WebSocket `/live` — gateway absente

Le contrat définit neuf événements dans `docs/06-api-contract.md:115-128`. Aucun n'est implémenté : aucune dépendance WebSocket n'est déclarée dans `api/package.json` (Express, Mongoose, Zod, jsonwebtoken, helmet, cors uniquement) et le dossier `api/src/modules/` ne contient aucun module live. Côté client, `socket_io_client: ^3.1.6` est bien déclaré dans `app/pubspec.yaml`, mais `app/lib/features/live/` ne contient que trois fichiers `.gitkeep`.

| Direction | Événement | Payload contractuel | État | Tâche |
|---|---|---|---|---|
| Client → serveur | `session:join` | `sessionId` | Absent | T40 |
| Hôte → serveur | `session:next` | `sessionId` | Absent | T40, T41 |
| Hôte → serveur | `session:end` | `sessionId` | Absent | T40, T41 |
| Étudiant → serveur | `answer:submit` (ack) | `sessionId`, `questionId`, `selectedOptionIds` | Absent | T40, T42 |
| Serveur → tous | `session:state` | statut, nombre de participants, question courante | Absent | T40 |
| Serveur → tous | `question:open` | question sans solution, `closesAt` | Absent | T40 |
| Serveur → hôte | `answer:count` | nombre de réponses reçues | Absent | T40 |
| Serveur → tous | `question:closed` | `correctOptionIds`, distribution | Absent | T40 |
| Serveur → tous | `leaderboard:update` | classement | Absent | T40 |
| Serveur → appelant | `error` | `code`, `message` | Absent | T40 |

Exigences transverse à couvrir en même temps : handshake avec token d'accès valide, vérification d'appartenance à chaque événement, reconnexion avec état courant (FR-LIV-07), 50 participants simultanés (NFR-02), latence inférieure à 2 s (NFR-03).

### 3.5 Points d'attention API à traiter avant l'intégration

| # | Constat vérifié | Preuve dans le repo | Exigence impactée | Action minimale |
|---|---|---|---|---|
| 1 | **Mot de passe en clair.** Le commentaire « MVP : stockage en clair (TODO: Argon2id en production) » précède l'affectation directe du mot de passe à `passwordHash` ; la connexion compare deux chaînes en clair. | `api/src/routes/api.routes.ts:36-37,100` ; contrainte contradictoire dans `api/src/modules/users/users.model.ts:8` | SRS A6, NFR-07 | Hacher avec Argon2id, migrer les comptes de démonstration, masquer le champ dans les logs. |
| 2 | **Longueur de mot de passe et durée de session divergentes.** Le validateur accepte 8 caractères ; le SRS en exige 10. Les tokens d'accès durent 24 h au lieu de 15 min. | `api/src/modules/api-validation.ts:16`, `api/src/modules/auth/auth.schemas.ts:7-10`, `api/src/routes/api.routes.ts:50-59,111-120` | FR-AUTH-01, FR-AUTH-02 | Aligner validateurs et `expiresIn`. |
| 3 | **Refresh non rotatif et non révoqué.** Le refresh est un simple JWT signé avec le même secret, réémis à l'identique ; aucun stockage de session, aucun hash de refresh, aucune révocation de famille. `POST /auth/logout` ne révoque rien. | `api/src/routes/api.routes.ts:172-198` | FR-AUTH-03, FR-AUTH-04, A6 | Introduire une collection de sessions, rotate + révocation de famille. |
| 4 | **Refresh single-flight absent côté app.** `AuthRepository.refreshToken()` existe mais n'est appelé nulle part ; le client Dio n'a pas d'intercepteur 401 → refresh → retry et aucune mise en file des appels concurrents. | `app/lib/features/auth/data/repositories/auth_repository_impl.dart:98-117`, `app/lib/core/network/dio_client.dart:46-70` | SRS F6, NFR-01 | Intercepteur Dio avec `Future` partagé et rejeu de la requête. |
| 5 | **Pas de notation automatique des QCM.** Aucun calcul ne compare `selectedOptionIds` à `correctOptionIds` ; le score est la somme des `awarded` saisis manuellement. | `api/src/modules/grading/grading.service.ts:10-24`, `api/src/modules/questions/question.model.ts:66-68` | FR-GRD-01, US08 | Ajouter le calcul à la soumission, avant délibération. |
| 6 | **Délibération possible sans clôture.** `deliberateQuiz` refuse seulement `draft`, `deliberated` et `released` ; un quiz `published` passe donc en `deliberated` sans passer par `closed`. `releaseQuiz` autorise aussi la libération immédiate depuis `published` sans contrôle de fenêtre. | `api/src/modules/grading/grading.service.ts:145-150,189-205` | FR-QZ-03, FR-GRD-04 | Imposer `status === 'closed'` pour délibérer et vérifier `closesAt`. |
| 7 | **Dates d'appel non validées.** `appealDeadline` et `appealAnswersAt` sont de simples `z.coerce.date().optional()` : aucune présence obligatoire, aucune antériorité, aucun ordre entre les deux dates. | `api/src/modules/grading/grading.schema.ts:24-30`, `api/src/modules/grading/grading.service.ts:207-214` | FR-APL-01 | Règle de validation : deadline > now et `appealAnswersAt >= deadline`. |
| 8 | **Rate limit appliqué au health.** `applyRateLimiters` monte un limiteur général sur `/api/v1/`, donc sur `/api/v1/health`. Les tests de health passent par `createApp()` (`api/src/app.ts`), qui n'installe aucun limiteur : la configuration testée n'est pas celle qui tourne en production. | `api/src/middleware/rate-limit.middleware.ts:63-75`, `api/src/server.ts:20-24`, `api/test/app.test.ts:3`, `api/test/health.test.ts:4` | A11 (A12 pour la couverture de test) | Exclure `/health` du limiteur, unifier `app.ts` et `server.ts`. |
| 9 | **Enveloppe d'erreur non uniforme.** Les erreurs de `api.routes.ts` n'ont ni `details` ni `requestId` ; la validation renvoie 400 alors que le contrat exige 422 pour les erreurs de validation. | `api/src/routes/api.routes.ts:27-33,75-81,176-179`, `api/src/modules/api-validation.ts:26-34`, `docs/06-api-contract.md:8-22` | A5 | Centraliser sur `AppError` + `errorHandler` de `core/errors.ts`. |
| 10 | **Persistance et contrôles d'autorisation incomplets sur les routes déjà présentes.** `POST /enrollments` ne crée aucune inscription ; `GET /courses` liste tous les cours ; `GET /courses/{id}` n'exige ni Own ni Enr ; `POST /answers` ne vérifie ni propriété ni deadline ni idempotence. | `api/src/routes/api.routes.ts:233-245,247-269,272-292,379-418` | FR-CRS-03, FR-ATT-01, FR-ATT-04, FR-ATT-05, A7 | Compléter les services avec des politiques d'appartenance, comme dans `grading.policy.ts`. |
| 11 | **Aucun job de finalisation des tentatives expirées.** `api/src/jobs/` ne contient qu'un `.gitkeep` ; le champ `deadline` est défini dans le modèle mais jamais écrit par `POST /attempts`. | `api/src/jobs/.gitkeep`, `api/src/modules/attempts/attempt.model.ts:12,73,134` | FR-ATT-02, FR-ATT-06 | Job périodique + calcul serveur de `deadline`. |
| 12 | **Index incohérent sur Attempt.** L'index unique `{quizId, studentId, number}` référence un champ `number` absent de l'interface et du schéma. | `api/src/modules/attempts/attempt.model.ts:131` | FR-ATT-08, A10 | Ajouter le numéro de tentative ou corriger l'index. |

## 4. App Flutter — existant et manquants

### 4.1 Ce qui existe réellement

| Bloc | Fichiers vérifiés | Portée couverte | Limite constatée |
|---|---|---|---|
| Session et données auth | `app/lib/features/auth/data/*`, `presentation/bloc/auth_bloc.dart`, `presentation/cubit/*` | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me` ; tokens dans `flutter_secure_storage` ; utilisateur mis en cache via `UserDto` | Le refresh n'est pas branché sur Dio ; `AuthStarted` repose sur `GET /me` sans gestion 401 explicite au-delà du nettoyage local (`auth_bloc.dart:26-43`) |
| Écrans SH-02, SH-03, SH-05 | `login_screen.dart`, `register_screen.dart`, `profile_screen.dart` | Formulaires, états d'erreur, lien vers inscription, profil avec rôle affiché | Le profil est statique : aucun réglage de langue fonctionnel, aucun `POST /auth/logout` visible dans l'écran lui-même (déclenché via AuthBloc) |
| SH-04 invitation | `app/lib/features/auth/presentation/screens/invitation_screen.dart` | Route `/invite/:token`, champs email/nom/prénom/mot de passe | Bouton uniquement démonstratif : dialogue « Activation à venir » (`:111-129`) |
| Popup mot de passe oublié | `forgot_password_screen.dart` | Dialogue de confirmation | Aucun endpoint backend correspondant dans `docs/06-api-contract.md` |
| SH-01 splash | Aucun fichier dédié | `AuthLoading` dans `auth_bloc.dart:18`, initialLocation `/login` | Pas de route `/splash`, pas d'écran SH-01 conforme à `docs/14-ui-design.md:182-199` |
| Cours et ST-01, ST-02 | `features/courses/*` (18 fichiers) | `GET /courses`, `POST /enrollments`, cache `SharedPreferences`, recherche, pagination, `OfflineBanner` | `GET /courses` API non filtrée voir §3.5 point 10 ; aucune vue ST-03 |
| Quiz et ST-05 partiel | `features/quizzes/*` (11 fichiers), `rules_screen.dart` | Liste des quizzes, route de règles avec checkbox de confirmation | Pas d'éditeur TE-06..10 ; la route est `/courses/:courseId/quizzes/:quizId/rules` au lieu de `/quizzes/:id/rules` |
| Tentative ST-06/07 minimale | `features/attempts/*` (14 fichiers), `attempt_screen.dart` | Démarrage, sauvegarde, soumission, `PendingBadge`, `LoadingView`, `ErrorView`, routes `/attempt-ended` et `/submitted` | Question codée en dur `'q1'` et options `'A','B','C'` (`attempt_screen.dart:60-70,148-165`) ; aucun timer serveur, aucune grille, pas de question réelle renvoyée par l'API |
| ST-09, ST-10, ST-11 | `warning_dialog.dart`, `attempt_ended_screen.dart`, `submitted_screen.dart` | Écrans statiques présents ; commit `6614dd4` | Le dialogue d'avertissement n'appelle pas `POST /attempts/:id/exits` ; les écrans finaux ne sont pas branchés sur `endReason` ni sur l'ID de tentative dans le chemin |
| Focus spike T04 | `features/focus/*` (8 fichiers), `focus_test_screen.dart`, `app/android/app/src/main/kotlin/bf/evalio/evalio/MainActivity.kt` | `FLAG_SECURE` global (`:24`), canaux `bf.evalio/focus` et `bf.evalio/focus/events`, déduplication des transitions (`:62-68`), `FocusGuardCubit` testé | Écran de test uniquement, non intégré à la tentative ; le comptage est local alors que FR-FOC-06 exige le serveur |
| Thème et tokens | `app/lib/core/theme/app_colors.dart`, `app_theme.dart` | Material 3, light/dark, typographie et formes issues de `docs/14-ui-design.md` §3 | Aucune police Roboto embarquée dans `pubspec.yaml` (section `fonts` commentée) |
| Widgets partagés | `empty_view.dart`, `error_view.dart`, `loading_view.dart`, `offline_banner.dart`, `pending_badge.dart` | Utilisés dans cours, quizzes et tentative ; `OfflineBanner` dans `course_list_screen.dart:120` | Aucun état vide sur l'écran de tentative ; `PendingBadge` limité à l'enregistrement de réponse |
| Tests | `app/test/*` (37 cas) | DTO, repositories, AuthBloc, LoginCubit, écrans auth, cours, quizzes, AttemptCubit et focus | Aucun test pour grading, results, live, navigation par rôle, timer ou outbox |
| Routage | `app/lib/core/router/app_router.dart` | Garde d'authentification, `/login`, `/register`, `/forgot-password`, `/invite/:token`, `/profile`, cours, quizzes, tentatives | 4 routes placeholder (`/help`, `/history`, `/notifications`, `/appeals`) renvoyant « à implémenter » (`:61-78,123-135`) |

### 4.2 Écrans étudiant manquants ou incomplets

Les identifiants d'écrans sont ceux de `docs/14-ui-design.md`, seuls identifiants stables versionnés. **Aucun identifiant de nœud Figma n'est présent dans le dépôt** : la colonne est renseignée `[À CONFIRMER]` pour chaque ligne. La référence utilisable aujourd'hui est l'ID d'écran et sa route.

| ID écran | Écran | Route contractuelle | Réf. Figma | Priorité | Bloc API (endpoint manquant ou à brancher) | État réel | Tâche |
|---|---|---|---|---|---|---|---|
| ST-03 | Cours | `/courses/:id` | `[À CONFIRMER]` | MUST | `GET /courses/{id}`, `GET /courses/{id}/quizzes` (présents mais à sécuriser) | Absent. Route non enregistrée dans `app_router.dart` | T15 à étendre |
| ST-04 | Détail d'évaluation | `/quizzes/:id` | `[À CONFIRMER]` | MUST | `GET /quizzes/{quizId}` absent | Absent | T21 à étendre |
| ST-05 | Règles avant le début | `/quizzes/:id/rules` | `[À CONFIRMER]` | MUST | `POST /quizzes/{id}/attempts` absent (actuellement `POST /attempts`) | Présent mais route différente et appel `POST /attempts` ; à réaligner | T23 |
| ST-06 | Tentative, choix | `/attempts/:id` | `[À CONFIRMER]` | MUST | `PUT /attempts/{id}/answers/{questionId}`, payload avec `deadline` et `serverTime` | Présent mais simplifié : question et options codées en dur, aucun timer, aucun `serverTime` | T23 |
| ST-07 | Tentative, réponse écrite | `/attempts/:id` | `[À CONFIRMER]` | MUST | Même endpoint ; sauvegarde débouncée et badge « en attente » | Partiel : champ texte présent, mais envoi manuel et non debouncé | T23 |
| ST-08 | Grille de questions | `/attempts/:id/grid` | `[À CONFIRMER]` | MUST | `POST /attempts/{id}/submit` présent | Absent ; la soumission existe uniquement comme bouton dans `attempt_screen.dart:182-186` | T23 |
| ST-09 | Avertissement après sortie | `modal` | `[À CONFIRMER]` | MUST | `POST /attempts/{id}/exits` absent | Fichier présent mais non relié au focus ni à l'API | T25 |
| ST-10 | Tentative terminée | `/attempts/:id/ended` | `[À CONFIRMER]` | MUST | `GET /attempts/{id}` présent | Écran statique `/attempt-ended`, sans `endReason` ni ID | T23 |
| ST-11 | Soumise | `/attempts/:id/done` | `[À CONFIRMER]` | MUST | `POST /attempts/{id}/submit` présent | Écran statique `/submitted` | T23 |
| ST-12 | Résultat | `/attempts/:id/result` | `[À CONFIRMER]` | MUST | `GET /attempts/{id}/result` absent | Absent | T29 |
| ST-13 | Résultat non libéré | `/attempts/:id/result` | `[À CONFIRMER]` | MUST | `403 NOT_RELEASED` sur le même endpoint | Absent | T29 |
| ST-14 | Copie et correction | `/attempts/:id/review` | `[À CONFIRMER]` | MUST | `GET /attempts/{id}/result` + règle `showAnswers` | Absent | T29 |
| ST-15 | Formulaire d'appel | `/attempts/:id/appeal` | `[À CONFIRMER]` | SHOULD | `POST /attempts/{id}/appeals` absent | Absent | Backlog |
| ST-16 | Mes appels | `/appeals` | `[À CONFIRMER]` | SHOULD | `GET /appeals` absent | Route `/appeals` remplacée par un placeholder (`app_router.dart:75-78`) | Backlog |
| ST-17 | Rejoindre un live | `/live/join` | `[À CONFIRMER]` | MUST avancé | `POST /live-sessions/join` absent | Absent | T42 |
| ST-18 | Live, question | `/live/:id` | `[À CONFIRMER]` | MUST avancé | `question:open`, `answer:submit` | Absent | T42 |
| ST-19 | Live, après question | `/live/:id` | `[À CONFIRMER]` | MUST avancé | `question:closed` | Absent | T42 |
| ST-20 | Live, classement | `/live/:id` | `[À CONFIRMER]` | MUST avancé | `leaderboard:update` | Absent | T42 |
| ST-21 | Bulletin publié | `/grade-sheets/:id` | `[À CONFIRMER]` | SHOULD | `GET /grade-sheets/{id}` absent | Absent | Backlog |

### 4.3 États obligatoires STA-01..13

Les composants génériques existent, mais leur présence dans quelques écrans ne couvre pas la matrice de `docs/07-ux.md:79-87` ni les treize états de `docs/14-ui-design.md:1385-1585`.

| ID | État | Présence vérifiée | Travail restant |
|---|---|---|---|
| STA-01 | Cours vide, étudiant | `EmptyView` branché dans `course_list_screen.dart:135` | Vérifier le texte exact « Rejoignez votre premier cours » et l'action |
| STA-02 | Cours vide, enseignant | Aucun écran TE-01 | Créer avec l'écran TE-01 |
| STA-03 | Cours hors ligne avec cache | `OfflineBanner` branché dans `course_list_screen.dart:120` | Tester le cache réel et le bouton réessayer |
| STA-04 | Cours sans évaluation | Absent | Créer avec ST-03 |
| STA-05 | Chargement | `LoadingView` dans cours, quizzes, tentative | Généraliser aux futurs écrans |
| STA-06 | Erreur avec réessayer | `ErrorView` dans cours, quiz join, tentative | Généraliser ; conserver la saisie |
| STA-07 | Rien à corriger | Absent | Créer avec TE-15 |
| STA-08 | Live en attente de l'hôte | Absent | Créer avec T42 |
| STA-09 | Live en reconnexion | Absent | Créer avec T42 et `FR-LIV-07` |
| STA-10 | Aucun appel | Absent, `/appeals` est un placeholder | Backlog |
| STA-11 | Appel clos | Absent | Backlog |
| STA-12 | Fenêtre fermée (`409 WINDOW_CLOSED`) | Absent ; `POST /attempts` ne renvoie pas ce code | API + UI |
| STA-13 | Retour pendant la tentative | Absent ; le routeur n'a pas de garde de retour (`app_router.dart`) | T23 |

### 4.4 Écrans enseignant sur mobile — recommandation

L'app mobile étant confirmée pour les enseignants, les écrans TE-xx utiles sur téléphone sont ceux qui demandent une action rapide ou un suivi hors du poste de travail. Les écrans d'édition et d'analyse restent dans la PWA, plus ergonomiques avec un clavier et un grand écran.

| ID écran | Intérêt mobile | Recommandation | Bloc API |
|---|---|---|---|
| TE-12 Suivi des tentatives | Élevé : surveillance pendant un contrôle | MUST mobile | `GET /quizzes/{id}/attempts` absent |
| TE-13 Détail d'une tentative | Élevé : sorties, motif d'expulsion | MUST mobile | `GET /attempts/{id}` présent mais refuse le rôle Own |
| TE-14 Accorder une tentative | Moyen : action ponctuelle | Utile mobile | `POST /quizzes/{id}/grants` absent |
| TE-15 Correction des réponses écrites | Élevé : grading rapide | MUST mobile | `PATCH /attempts/{id}/grades/{q}` présent |
| TE-16 Délibérer et libérer | Moyen : action sensible, à confirmer sur mobile | Recommandé avec confirmation explicite `[À CONFIRMER]` | `POST /quizzes/{id}/deliberate` et `/release` présents |
| TE-17 Historique des révisions | Faible en mobilité | PWA | `GET /attempts/{id}/revisions` présent |
| TE-01..11, TE-18..19, TE-23..27 | Édition, statistiques, appels, bulletins | PWA prioritaire | Plusieurs endpoints manquants ou SHOULD |
| TE-20..22 Hôte du live | Moyen : l'hôte peut être sur mobile ou sur PWA | Arbitrage `[À CONFIRMER]` | Gateway T40 absente |

Aucun écran TE-xx n'est aujourd'hui présent dans `app/lib/features/` : les dossiers `features/grading`, `features/live` et `features/results` ne contiennent que des fichiers `.gitkeep` (3 fichiers chacun).

### 4.5 Fonctionnalités transverses manquantes

| Sujet | État vérifié | Conséquence | Tâche |
|---|---|---|---|
| Navigation par rôle au premier login | Le rôle est parsé (`user_dto.dart:99-110`) et affiché dans le profil, mais le routeur redirige indistinctement vers `/courses` (`app_router.dart:29-37`) | Un prof invité connecté sur mobile arrive sur un écran étudiant ; aucun parcours TE-xx | T12 à étendre |
| Activation du compte invité | Écran SH-04 inactif, endpoint absent | L'enseignant ne peut pas se connecter sur mobile | À créer, voir §8 décision 3 |
| Outbox / sauvegarde hors ligne | `saveAnswer` part immédiatement sur le réseau ; l'erreur mène à `AttemptFailure` (`attempt_cubit.dart:32-60`) | Une coupure réseau peut perdre une réponse, contrairement à G4 et FR-ATT-09 | T23 |
| Timer serveur | Aucun `serverTime`, aucun `deadline` dans le flux d'attributs de l'app (`attempt_remote_data_source.dart:31-36`) | Le temps affiché ne peut pas être fiabilisé ; FR-ATT-02 non couvert | T22 + T23 |
| Focus guard intégré à la tentative | Spike T04 isolé dans `/focus-test` ; `FocusGuardCubit` compte localement | Aucun rapport d'exit, aucune décision serveur, aucun avertissement dans la tentative | T25 (dépend T24) |
| Accessibilité | Aucun audit ; pas de `Semantics` ni d'annonce de timer dans les écrans d'écrans vérifiés | NFR-05 et §5 de `docs/07-ux.md` non satisfaits : cibles 48 dp, textes extensibles, timer annoncé à 5 et 1 minute | T51 |
| États vides / erreurs | Widgets présents mais non généralisés | Écrans grading, résultats, live et TE-xx absents ou sans états | T51 |
| Comptes de démonstration | Aucun script dans `scripts/` (uniquement `bootstrap-app.sh` et `create-issues.sh`) ; `api/src/jobs/` vide | Impossible de connecter un prof S/T/A/SA pour la démo sans données réelles | T30 (owner initial Esther, absent) |
| Icône d'application | `app/android/app/src/main/res/mipmap-*/ic_launcher.png` présent, mais `designer/ASSETS.md:40` indique le template par défaut toujours en place | Identité visuelle incomplète sur le launcher | T50 |
| i18n | Textes en français codés en dur dans les écrans ; profil affiche une langue sans réglage fonctionnel | Pas de bascule FR/EN, alors que `docs/14-ui-design.md:256-274` prévoit une langue dans le profil | `[À CONFIRMER]` : hors T01–T53 |
| Routes contractuelles | Routes raccourcies `/attempt-ended`, `/submitted`, `/courses/:id/quizzes/:quizId/attempt` au lieu de `/attempts/:id/ended`, `/attempts/:id/done`, `/attempts/:id` | Liens profonds et maquettes non alignés ; ST-12..14 absents | T23, T29 |

## 5. Web / PWA enseignants

### 5.1 État actuel

| Fichier | Lignes | Contenu vérifié |
|---|---|---|
| `web/app/page.tsx` | 141 | Landing statique : metadata, cartes de fonctionnalités, description des rôles, tableau d'endpoints en dur. Aucun `use client`, aucun `fetch`, aucun formulaire. |
| `web/app/layout.tsx` | 20 | `html lang="fr"`, import CSS, metadata. Aucun manifest, aucun service worker. |
| `web/app/globals.css` | 158 | Variables CSS de design tokens, page landing. |
| `web/package.json` | — | Next 15, React 19, TypeScript 5.9. Aucune bibliothèque d'auth, de requête, de test ou de gestion d'état. |
| `web/public/assets/` | 4 fichiers | `favicon.png`, `logo-checkmark.png`, `logo-primary.png`, `overview-firsts-screens.png`, copiés depuis `designer/`. |

La landing décrit déjà les rôles étudiant, enseignant, administrateur et super-administrateur (`web/app/page.tsx:19-38`) ; son texte reste aligné sur l'ancien périmètre « Android application » du PRD.

### 5.2 Ce qu'il faut pour une vraie PWA enseignant

| Brique | Travail à prévoir | Dépendance API | Priorité |
|---|---|---|---|
| Authentification | Formulaire de connexion, stockage sécurisé du token, refresh avec single-flight, déconnexion, garde de route par rôle | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me` | P0 |
| Routage par rôle | `/login`, espace T, espaces A/SA en SHOULD, redirection hors périmètre ; miroir de `docs/14-ui-design.md:132-140` | `GET /me` | P0 |
| Couche d'accès API | Client HTTP typé, enveloppe `{data, meta}`, erreurs unifiées, retry 401, annulation de requêtes | Contrat `docs/06-api-contract.md` | P0 |
| Offline | Cache des cours et listes consultées, file d'attente pour les actions non critiques, indicateur de reconnexion ; la tentative elle-même reste sur mobile | Endpoints de lecture | P1 |
| Manifest et service worker | `manifest.webmanifest`, icônes 192/512, `start_url`, couleurs Material issues des tokens, stratégie de cache, mise à jour contrôlée | Aucune | P1 |
| Design system partagé | Exporter les tokens de `app/lib/core/theme/app_colors.dart` vers des CSS custom properties ; `docs/14-ui-design.md` §3 et `designer/ASSETS.md:27-34` donnent déjà les valeurs | Aucune | P0 |
| Accessibilité | Cibles 48 dp, textes extensibles, état par texte + icône, navigation clavier | Aucune | P1 |
| Tests et build | Tests de routage et de garde, build Next en CI, vérification Lighthouse PWA | Aucune | P1 |
| Déploiement | Vercel selon `docs/15-guide-deploiement.md`, variables d'environnement d'API | API déployée (T17) | P1 |

Les tâches T01–T53 ne contiennent aucune ligne web hormis T01 (repo) et la landing faite hors barème. La numérotation des tâches PWA est donc `[À CONFIRMER]` (voir §8, décision 6).

### 5.3 Écrans TE-01..27 à prioriser dans la PWA

| Groupe | Écrans | Routes | Priorité | Raison / blocage API |
|---|---|---|---|---|
| Socle enseignant | TE-01, TE-03, TE-05, TE-11 | `/courses`, `/courses/:id`, `/courses/:id/quizzes`, `/quizzes/:id` | P0 | `GET /courses` et `/courses/:id` existent mais sont à sécuriser ; `GET /quizzes/:id` absent |
| Création de cours | TE-02, TE-04 | `/courses/new`, `/courses/:id/members` | P0 | `POST /courses` présent ; `GET/DELETE /courses/:id/members` absents |
| Éditeur de quiz | TE-06, TE-07, TE-08, TE-09, TE-10 | `/quizzes/:id/edit`, `/quizzes/:id/rules`, `/quizzes/:id/questions`, `/questions/:id` | P0 | `PATCH /quizzes/:id`, `GET/POST /quizzes/:id/questions`, `PATCH/DELETE /questions/:id` absents |
| Publication | TE-11 | `/quizzes/:id` | P0 | `publish`, `unpublish`, `close` absents |
| Suivi des tentatives | TE-12, TE-13, TE-14 | `/quizzes/:id/attempts`, `/attempts/:id/detail`, `/attempts/:id/grant` | P0 | Liste et grants absents ; détail présent mais interdit au rôle Own |
| Correction et libération | TE-15, TE-16, TE-17 | `/quizzes/:id/grading`, `/quizzes/:id/release`, `/attempts/:id/revisions` | P0 | Routes de grading présentes ; FR-GRD-01 et validations de dates à corriger |
| Résultats | TE-18, TE-19 | `/quizzes/:id/stats`, `/quizzes/:id/leaderboard` | P1 | Deux endpoints absents |
| Quiz en direct | TE-20, TE-21, TE-22 | `/live/:id` | P1 | Gateway T40 absente |
| Appels | TE-23, TE-24 | `/appeals`, `/appeals/:id` | P2 | Backlog SHOULD |
| Bulletins | TE-25, TE-26, TE-27 | `/courses/:id/gradebook`, `/courses/:id/sheet`, `/courses/:id/sheets` | P2 | Backlog SHOULD |

### 5.4 Assets manquants

Liste reprise de `designer/ASSETS.md:15-25`, dont l'état est vérifié dans `web/public/assets/` et `app/android/app/src/main/res/`.

| # | Asset | Priorité | État vérifié |
|---|---|---|---|
| 6 | Icône launcher 512×512 et adaptive icon (foreground/background) | Haute | Template Android par défaut encore en place (`designer/ASSETS.md:40`) |
| 7 | Favicon web aux formats 16/32/64 | Haute | `web/public/assets/favicon.png` présent, mais c'est le logo source complet (1,1 Mo), pas des tailles favicon optimisées ; aucun `app/icon.*` Next.js |
| 8 | Image OG 1200×630 | Moyenne | Absente |
| 9 | Screenshots mobile 1080×1920 | Moyenne | Seul `overview-firsts-screens.png` (1920×1026) est présent, pour le hero de la landing |
| 10 | Code de la landing | Basse | Landing Next.js présent mais statique ; à enrichir pour la PWA |
| 11 | Polices web Roboto self-hostées ou Google Fonts | Haute | Aucune police déclarée dans `web/app/globals.css` ni dans `app/pubspec.yaml` |
| 12 | Icônes web SVG / Material Symbols | Moyenne | Aucun jeu d'icônes dans `web/public/` |

## 6. Matrice de dépendances et ordre recommandé

Les points sont ceux de `docs/11-task-distribution.md` (2 petit, 3 moyen, 5 large). Les estimations des tâches web sont `[À CONFIRMER]`car absentes du barème initial.

| Groupe | Contenu | Points initiaux | Bloqué par | Ordre |
|---|---|---|---|---|
| G0 — Socle | T10 API core, T12 app core, T03 et T16 tokens/UI, T30 seed | 2 + 5 + 3 + 2 + 2 = 14 | Rien | 1 |
| G1 — Auth et rôles | T11 API auth, T13 écrans auth, activation invitation, routage par rôle | 5 + 3 + `[À CONFIRMER]` | G0 ; décision §8 sur l'invitation | 2 |
| G2 — Cours | T14 endpoints cours/inscription, T15 listes et jonction | 3 + 3 | G0, G1 | 3 |
| G3 — Quiz et questions | T20 API quiz/questions, T21 liste et éditeur | 3 + 5 | G2 | 4 |
| G4 — Tentatives et focus | T22 tentative/timer/answers, T23 règles/attempt/outbox, T24 exits/heartbeat, T25 focus intégré | 5 + 5 + 3 + 3 | G3, décision §8 sur auto-grading | 5 |
| G5 — Correction et résultats | T26 grading (déjà livré en PR #19), T27 écrans grading, T28 résultats/stats, T29 écrans résultats | 5 + 3 + 3 + 3 | G4 ; T26 terminé à durcir | 6 |
| G6 — Live | T40 gateway, T41 hôte, T42 joueur, T53 charge et sécurité | 5 + 3 + 3 + 2 | G3, G4, G5 | 7 |
| G7 — PWA enseignants | Auth web, routage, client API, TE-01..22, manifest/service worker, tokens partagés | `[À CONFIRMER]` | G1, G2, G3, G5 ; T26 et T28 principalement | Peut démarrer en parallèle de G4-G6 dès G3 livré |
| G8 — Finalisation | T51 accessibilité/états, T50 APK signé, T52 rapport et soutenance | 2 + 2 + 5 | G0..G7 | 8 |

Règle de blocage concrète : aucune écriture d'écran TE-xx ou ST-12..14 ne doit précéder l'endpoint qui l'alimente, sauf maquette explicitement marquée comme telle. Les écrans déjà présents mais codés en dur (tentative) sont la seule exception de fait, à résorber en priorité.

## 7. Répartition suggérée par membre

Répartition initiale : `docs/11-task-distribution.md:21-69`. L'état des commits est vérifié dans `git log` à `07afd66`.

| Membre | Rôle initial | Tâches initiales | Reprises et état vérifié | Proposition |
|---|---|---|---|---|
| Ramatou | Team Lead | T02, T14, T28, T41, T52, revues | PR #18 (T17 health) et PR #19 (T26 grading) mergées depuis ses branches sur `dev` (`git log`: `8c8fccd`, `07afd66`) | Garder T02/T52 et la coordination ; reprendre T28 (API résultats) si Israël reste absorbé par T22/T40 ; valider la maquette PWA |
| Israël | API Lead | T06, T10, T11, T22, T40, T53, T13 | T13 écrans auth repris par Mathias (commit `2e9146e`) | Concentrer sur T22 (tentatives/timer), T24 API et T40 gateway ; déléguer T28 à Ramatou et T11 durcissement à Odiane si besoin |
| Mathias | App Lead | T01, T04, T12, T23, T24, T25 | A repris T15 UI cours (commit `06184d1`), T16 thème/widgets (commits `2e9146e`, `d35156e`), T13 auth UI (`2e9146e`), T23 UI tentative (`5c5de8b`, `6614dd4`) et la landing web (`0832381`) | Piloter l'architecture, le routage par rôle et la PWA enseignante ; céder T27 à Odiane et T29 à Ramatou pour éviter la surcharge |
| Odiane | Quality Lead | T05, T17, T26, T27, T50, T53 | T17 livré (commit `1ad25d9`, signé `Timbo`) ; T26 livré en PR #19 (commit `38b8120`, signé `Timbo`, et test `241c031`, signé Mathias), branche `feat/t26-grading-deliberation` de `TRAORERamatou`. L'identité entre `Timbo` et Odiane est `[À CONFIRMER]`, l'information vient de l'App Lead. | Prendre T27 écrans grading, les tests de sécurité T53 et la recette qualité ; T50 restant à planifier |
| Esther | Product / UX Lead | T03, T16, T20, T21, T29, T30, T51 | Absente selon l'App Lead ; T03 et T16 ont été repris par Mathias (commits `06184d1`, `2e9146e`, `d35156e`) | Redistribuer T03 (contrôle final des wireframes, malgré les tokens déjà livrés), T30 (seed, à Israël ou Ramatou) et T51 (à Odiane avec Mathias pour l'app) ; T20/T21/T29 à redistribuer si l'absence se prolonge `[À CONFIRMER]` |

Principe à respecter : chaque membre garde au moins une tâche API et une tâche app, comme prévu à `docs/11-task-distribution.md:17`. La PWA étant nouvelle, il faut au minimum nommer un responsable web et un relecteur API ; proposition : Mathias responsable, Ramatou relectrice produit, Israël relecteur contrat, Odiane recette.

## 8. Décisions à prendre par l'équipe

| # | Décision | Options | Recommandation argumentée | Décideur |
|---|---|---|---|---|
| 1 | Périmètre PWA enseignant | (a) TE-01..22 en P0/P1, TE-23..27 en backlog ; (b) les 27 écrans ; (c) lecture seule | (a) : correspond à la décision App Lead, concentre l'effort sur le parcours MUST et évite de porter les endpoints SHOULD sur deux plateformes | Mathias + Ramatou |
| 2 | Notation automatique des QCM (FR-GRD-01) | (a) l'implémenter dans T22 avant T26 ; (b) Reporter après la soutenance | (a) : US08 est MUST et conditionne FR-GRD-03, FR-GRD-04 et toute libération immédiate ; sans elle, la délibération n'a de sens que pour les copies écrites | Israël + Odiane |
| 3 | Flux d'activation de l'enseignant | (a) Rendre `POST /invitations/accept` opérationnel et le classer MUST ; (b) compter sur le seed T30 ; (c) créer le prof via admin UI | (a) : sans activation, l'enseignant ne peut pas se connecter sur mobile ; le seed T30 ne couvre que la démo locale et n'est pas une procédure produit. (b) reste acceptable uniquement pour la soutenance si T30 est livré | Mathias + Israël |
| 4 | Admin / super-admin | (a) Conserver en SHOULD web uniquement ; (b) les couper du rendu ; (c) les remonter en MUST | (a) : conforme au SRS, évite d'ouvrir 16 écrans AD/SA alors que 24 endpoints MUST et 69 écrans sont déjà manquants. (b) nécessiterait de retirer les rôles du modèle et de la landing | Ramatou |
| 5 | Mise à jour du PRD | (a) Retirer « web client » des non-objectifs et documenter la PWA enseignant ; (b) garder tel quel | (a) : le document de référence contradictoire sera reproché à la soutenance ; une ligne suffit | Ramatou |
| 6 | Numérotation des tâches PWA | (a) Nouvelle série T60+ ; (b) étendre T01–T53 | (a) : évite de réécrire la matrice de référence et rend visible le travail additionnel dans le tableau de bord | Ramatou |
| 7 | Date cible et gel du périmètre | `[À CONFIRMER]` : aucune date n'est écrite dans `docs/10-project-plan.md` ni dans `docs/11-task-distribution.md` (semaines relatives uniquement) | Fixer une date de démonstration avant d'arbitrer G6 et G7 ; le live et la PWA sont les deux premiers candidats à la réduction de périmètre | Ramatou + Mathias |
| 8 | Disponibilité d'Esther | `[À CONFIRMER]` | Confirmer avant de redistribuer T20/T21/T29 ; T30 et T51 sont à redistribuer immédiatement selon l'App Lead | Ramatou |
| 9 | Hôte du live sur mobile | `[À CONFIRMER]` | Trancher après T40 : si la PWA gère l'hôte, TE-20..22 sortent du périmètre mobile et T41 peut être supprimé | Mathias |

### Vérifications effectuées pour ce document

- Table des 43 endpoints MUST et des 23 lignes SHOULD recomptée depuis `docs/06-api-contract.md`.
- Routes réelles relevées une par une dans `api/src/routes/api.routes.ts` et `api/src/modules/grading/grading.routes.ts`.
- Neuf événements WebSocket relevés dans `docs/06-api-contract.md` §5 ; absence de dépendance serveur vérifiée dans `api/package.json`.
- 82 ID d'écrans relevés dans `docs/14-ui-design.md` ; aucun ID de nœud Figma trouvé dans le dépôt (`grep -rni figma` sur les fichiers Markdown).
- Routes et placeholders relevés dans `app/lib/core/router/app_router.dart` ; écrans et fichiers `.gitkeep` dénombrés dans `app/lib/features/`.
- Assets vérifiés dans `web/public/assets/`, `app/android/app/src/main/res/` et `designer/ASSETS.md`.
- Tâches T01–T53 et owners relevés dans `docs/11-task-distribution.md` ; reprises vérifiées dans `git log --format='%h | %an | %s'`.
