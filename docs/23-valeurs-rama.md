# 23 — Valeurs attendues de Ramatou (Team Lead) pour la mise en ligne

**Date :** 30 novembre 2026  
**Destinataire :** Ramatou TRAORE  
**Objet :** valeurs à transmettre (canal privé, jamais dans une issue/PR/commit) pour rendre l'API et le web opérationnels en ligne.

## Contexte
Le portail web affiche « API indisponible » car `NEXT_PUBLIC_API_URL` n'est pas configuré sur l'hébergement : par défaut le client pointe sur `http://localhost:3000/api/v1`, qui n'existe pas chez l'utilisateur. Ce n'est pas un bug de code. Voir `docs/15-guide-deploiement.md` pour la procédure complète.

## 1. API (Render)
Créer le Web Service depuis `api/` (branche `main`), Node 24 (`.nvmrc`), build `npm ci && npm run build`, start `npm run start`.

Variables à renseigner dans Render :
| Variable | Valeur attendue | Comment l'obtenir |
|---|---|---|
| `NODE_ENV` | `production` | fixe |
| `PORT` | `10000` | fourni par Render |
| `MONGODB_URI` | `mongodb+srv://<USER>:<PASSWORD>@<HOST>/evalio?retryWrites=true&w=majority` | Atlas → Connect → Drivers → Node.js, **une seule ligne**, mot de passe réel |
| `JWT_ACCESS_SECRET` | ≥ 32 caractères (96 recommandés) | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

À renvoyer : **l'URL publique du service** (ex. `https://evalio-api.onrender.com`).

## 2. Web (Vercel)
Le projet Vercel doit avoir le **Root Directory = `web`** et la variable :
| Variable | Valeur attendue |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://<URL_API_RENDER>/api/v1` |

À renvoyer : **l'URL de déploiement Vercel** (ex. `https://evalio.vercel.app`).

## 3. GitHub Actions (release APK)
Variable de dépôt (Repository variable, pas un secret) :
| Variable | Valeur attendue |
|---|---|
| `PROD_API_URL` | `https://<URL_API_RENDER>/api/v1` |

Les secrets de signature (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) restent à fournir plus tard (cf. échange du 30/11) — l'APK actuellement publié en release `v1.0.0` est signé avec le certificat de debug.

## 4. MongoDB Atlas — points à confirmer
- Cluster **M0 gratuit** = replica set (obligatoire pour les transactions).
- Utilisateur DB `evalio`, privilèges read/write.
- Network Access : IP de sortie Render autorisée (`0.0.0.0/0` acceptable pour la démo).
- **Ne jamais coller l'URI avec mot de passe dans une issue, PR ou commit.**

## 5. Checklist de vérification après transmission
- `curl https://<URL_API_RENDER>/api/v1/health` → `{"data":{"status":"ok"}}`.
- Portail web `/login` avec un compte seed (`amina.test@example.org` / `DemoSeed2026!`) → redirection `/student`.
- APK installé sur Android avec `--dart-define=API_URL=https://<URL_API_RENDER>/api/v1`.
- CI GitHub verte sur `main`.

## 6. Comptes de démo (déjà en base locale, à re-seed sur Atlas)
Mot de passe unique `DemoSeed2026!` pour les 8 comptes :
`super.admin@example.org`, `admin.lycee@example.org`, `t.ouedraogo@example.org`, `amina.test@example.org`, `ibrahim.kone@example.org`, `fatoumata.bance@example.org`, `mariam.demo@example.org`, `awa.traore@example.org`.

Codes d'inscription aux cours : `K7M2Q9XD`, `B4TQ8ZLM`, `ALG7M3PX`.
