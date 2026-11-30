# T11 — Authentication endpoints and tests

**Branche :** `feat/11-auth-endpoints`
**Commit :** `44f171d1859df7fa496120646556ebca95a119c1`
**Base :** `origin/dev` (`882d204`)
**Relecteur :** Mathias
**Date :** 30 novembre 2026

## 1. Objectif

Implémenter les endpoints d'authentification du contrat (`docs/06-api-contract.md`) et
les exigences FR-AUTH-01 à FR-AUTH-04, avec Argon2id, rotation du refresh token et
révocation des sessions.

## 2. Comportement livré

| Endpoint | Succès | Erreurs |
|---|---|---|
| `POST /auth/register` | `201` + `user`, `accessToken`, `refreshToken` | `409 DUPLICATE_ERROR`, `422 VALIDATION_ERROR` |
| `POST /auth/login` | `200` + `user`, `accessToken`, `refreshToken` | `401 AUTH_ERROR`, `422` |
| `POST /auth/refresh` | `200` + nouveaux `accessToken` / `refreshToken` | `401 AUTH_ERROR`, `422` |
| `POST /auth/logout` | `204`, session du claim `sid` révoquée | `401 AUTH_ERROR` |
| `GET /me` | `200` + profil | `401 AUTH_ERROR`, `404 NOT_FOUND` |

Règles appliquées :

- mot de passe : 10 caractères minimum, 128 maximum ;
- rôle toujours `student` à l'inscription, `role` du body ignoré ;
- `studentId` accepté par Zod puis ignoré (hors périmètre T11) ;
- `passwordHash` en Argon2id, jamais renvoyé (`select: false`) ;
- access token JWT de **15 minutes**, claim `sid` ;
- refresh token opaque de 32 octets, seule son empreinte SHA-256 est stockée ;
- rotation : l'ancienne session est révoquée et liée à la nouvelle via `replacedBy` ;
- réutilisation d'un refresh révoqué : **toute la famille** (`familyId`) est révoquée ;
- `isActive` vérifié au login et au refresh ;
- logout sans body : la session visée est celle du claim `sid` ;
- erreurs au format unique avec `details` et `requestId`.

## 3. Fichiers

**Créés**

- `api/src/modules/auth/session.model.ts`
- `api/src/modules/auth/password.service.ts`
- `api/src/modules/auth/token.service.ts`
- `api/src/modules/auth/auth.service.ts`
- `api/src/modules/auth/auth.controller.ts`
- `api/src/modules/auth/auth.routes.ts`
- `api/test/auth.service.test.ts`

**Modifiés**

- `api/src/modules/auth/auth.schemas.ts` : 10 caractères, pas de `studentId`, schéma refresh.
- `api/src/modules/auth/auth.middleware.ts` : claim `sid`, format d'erreur unifié.
- `api/src/modules/users/users.model.ts` : `passwordHash` en `select: false`.
- `api/src/routes/api.routes.ts` : suppression du bloc auth inline.
- `api/src/modules/api-validation.ts` : suppression des validateurs auth.
- `api/src/server.ts` : montage de `authRouter`.
- `api/scripts/seed/index.ts` et `01-fondations.ts` : Argon2id, un sel par compte,
  suppression de `SEED_PLAINTEXT_PASSWORDS`.
- `api/scripts/seed/README.md` et `README.md` : documentation et migration.
- `api/package.json`, `api/package-lock.json` : `@node-rs/argon2@2.2.2`
  (binaires `linux-x64-gnu` et `linux-x64-musl` présents dans le lock).
- `api/test/auth.routes.test.ts` : réécriture complète.

## 4. Tests

`api/test/auth.routes.test.ts` (16 cas) couvre : hash Argon2id, rôle forcé,
`studentId` ignoré, doublon 409, validation 422, login valide/invalide/inactif,
JWT 15 minutes avec `sid`, rotation dans la même famille, réutilisation,
expiration, utilisateur désactivé, logout, `/me`.

`api/test/auth.service.test.ts` (7 cas) couvre : Argon2id, hash hérité en clair,
refresh opaque et SHA-256, signature JWT, rotation, révocation de famille,
expiration.

## 5. Vérifications

Exécutées avec Node `v24.22.3` / npm `11.19.1` dans `api/` :

- `npm run typecheck` : OK
- `npm run lint` : OK
- `npm test` : 15 fichiers, 97 tests, tous verts

## 6. Non vérifié

- **MongoDB réelle** : les tests mockent Mongoose ; les index TTL et d'unicité ne sont
  pas exercés en intégration.
- **Seed** : non exécuté faute de base locale ; le chemin de code est typechecké.
- **Docker Alpine** : image non construite ; les binaires musl sont présents dans le lock.
- **Parcours E2E** Flutter/web et **CI** : non exécutés (branche non poussée).

## 7. Hypothèses

- L'access token ne vérifie pas l'état de la session à chaque requête (décision Q7) :
  la révocation coupe le refresh, l'access token expire en 15 minutes.
- Un access token sans `sid` (ancien format) rend le logout sans effet mais répond `204`.
- Le code `DUPLICATE_ERROR` est conservé pour ne pas casser les clients existants.
- `GET /me` renvoie un profil plat, format déjà géré par l'application Flutter.
- Les comptes de démo partagent le même mot de passe mais reçoivent chacun un hash et
  un sel distincts.

## 8. Hors périmètre

- `POST /invitations/accept` (SH-04, tâche séparée).
- Réinitialisation de mot de passe.
- Persistance de `studentId`.
- Single-flight refresh côté Flutter.
- Unification `app.ts` / `server.ts` (T10).
- Script de migration des mots de passe pour les environnements existants.

## 9. Migration

- Base de démo locale : relancer `npm run seed` ; les comptes sont supprimés puis
  recréés avec un hash Argon2id.
- Autres environnements : recréer les comptes ou réinitialiser les mots de passe
  manuellement, en attendant une tâche de migration dédiée.
