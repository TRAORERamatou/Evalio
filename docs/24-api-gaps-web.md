# 24 — Gaps API pour le portail web (Vague 2)

> Généré le 2026-12-01 à partir de l’audit code/docs (`docs/21-api-etat.md`, `docs/06-api-contract.md`, `docs/08-security.md`, `api/src/routes/api.routes.ts`, appels `web/`). À valider avec Israël avant implémentation.

## Règles transverses (obligatoires)
- **Whitelist stricte** des champs. `PATCH /me` ne doit jamais accepter `role`, `schoolId`, `isActive`.
- **RBAC** : `/admin/*` scope établissement ; `/super/*` `super_admin` uniquement ; `/me/*` = Self.
- **Visibilité** : 404 si ressource non visible (pas de fuite d’existence).
- **Réponses** : enveloppe `{ data, meta?, error? }` cohérente avec le contrat existant.

## 1. Profil utilisateur (Self)
| État | Endpoint | Payload min. | Réponse | Notes |
|---|---|---|---|---|
| Existe | `GET /api/v1/me` | — | `{ data: UserProfile }` | Implémenté. |
| Manquant | `PATCH /api/v1/me` | `{ firstName?, lastName?, email? }` | `{ data: UserProfile }` | Champs user-editables uniquement. |
| Manquant | `GET /api/v1/me/settings` | — | `{ data: { language, accessibility, notificationPrefs } }` | Valeurs effectives. |
| Manquant | `PATCH /api/v1/me/settings` | `{ language?: "fr"\|"en", accessibility?, notificationPrefs? }` | `{ data: Settings }` | Préférences utilisateur. |

## 2. i18n / langue établissement
| État | Endpoint | Payload min. | Rôle | Notes |
|---|---|---|---|---|
| Manquant | Champ modèle | `School.defaultLanguage: "fr"\|"en"`, `User.language?: "fr"\|"en"\|null` | — | Résolution : `user.language ?? school.defaultLanguage ?? "fr"`. |
| Manquant | `GET /api/v1/admin/school/settings` | — | admin | Retourne `defaultLanguage`, etc. |
| Manquant | `PATCH /api/v1/admin/school/settings` | `{ defaultLanguage: "fr"\|"en" }` | admin | Appliqué aux comptes affiliés sans override utilisateur. |

## 3. Notifications E2 (Self)
| État | Endpoint | Payload min. | Réponse | Notes |
|---|---|---|---|---|
| Manquant | `GET /api/v1/notifications?unreadOnly=&page=&limit=&since=` | — | `{ data: Notification[], meta: { total, unreadCount } }` | `since` pour polling. |
| Manquant | `PATCH /api/v1/notifications/{id}/read` | `{ read: true }` ou vide | `{ data: Notification }` | Idempotent. |
| Manquant | `POST /api/v1/notifications/read-all` | — | `{ data: { updatedCount } }` | — |
| Manquant | `GET/PATCH /api/v1/me/notification-preferences` | `{ inApp?, email?, events? }` | `{ data: NotificationPreferences }` | Préférences par canal/événement. |
| Optionnel | `GET /api/v1/notifications/stream` (SSE) | — | events `notification` | Alternative au polling. |

**Notification min.** : `{ id, type, title, body, readAt, createdAt, metadata? }`.

## 4. Admin établissement (SHOULD contrat, absents dev)
| État | Endpoint | Rôle | Usage web actuel |
|---|---|---|---|
| Manquant | `GET /api/v1/admin/teachers` | admin | Liste enseignants. |
| Manquant | `POST, GET /api/v1/admin/invitations` | admin | Invitation enseignants/admins. |
| Manquant | `POST /api/v1/invitations/accept` | public (token) | Activation compte invité (page `/invitation`). |
| Manquant | `PUT /api/v1/admin/teachers/{teacherId}/assignments` | admin | Affectations. |
| Manquant | `POST /api/v1/admin/invitations/resend` | admin | Renvoi invitation (à aligner contrat). |
| Manquant | `GET,POST /admin/programmes|cohorts|classes` (+ PATCH/DELETE) | admin | Structure établissement. |
| Manquant | `PUT /api/v1/admin/grading-scale` | admin | Barème. |
| Manquant | `GET /api/v1/admin/grade-sheets` | admin | Relevés. |

## 5. Super admin (SHOULD contrat, absents dev)
| État | Endpoint | Rôle | Usage web actuel |
|---|---|---|---|
| Manquant | `GET,POST /api/v1/super/schools` | super_admin | Liste/création écoles. |
| Manquant | `PATCH /api/v1/super/schools/{schoolId}` | super_admin | Suspension/réactivation. |
| Manquant | `POST /api/v1/super/schools/{schoolId}/admins` | super_admin | Invitation admin établissement. |
| Manquant | `GET /api/v1/super/users` | super_admin | Annuaire comptes. |
| Manquant | `PATCH /api/v1/super/users/{userId}` | super_admin | `isActive` uniquement (pas autre SA). |
| Manquant | `GET /api/v1/super/stats` | super_admin | Compteurs plateforme. |
| Manquant | `GET /api/v1/super/audit-logs` | super_admin | Journal read-only. |

## Ordre d’implémentation conseillé
1. `PATCH /me`, `/me/settings` (débloque profil/paramètres).
2. Langue établissement (`defaultLanguage`) + résolution.
3. Notifications (modèle + CRUD + read-all + polling).
4. Invitations/accept + admin teachers/invitations.
5. Super schools/users/stats/audit.
