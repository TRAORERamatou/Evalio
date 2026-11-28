# Evalio — Guide de déploiement (Atlas, Render, Vercel)

**Destinataire principal :** Ramatou TRAORE (Team Lead), qui crée les comptes et les services puis renvoie les valeurs exactes à l'équipe.
**Rédigé le :** 28 novembre 2026.
**Dépôt :** `https://github.com/TRAORERamatou/Evalio` — branche de production : `main` (protégée).

---

## 1. Objet et destinataire

Ce document sépare deux responsabilités :

- **Ramatou (Team Lead)** crée les ressources : cluster MongoDB Atlas, Web Service Render, projet Vercel. Elle génère les secrets et **renvoie les valeurs** (section 6) à l'équipe par un canal privé (message direct ou note interne), jamais dans une issue, une PR ou un commit.
- **Les autres membres** ne créent pas de compte d'hébergement et ne mettent **aucun secret dans le repo**. Ils utilisent les valeurs reçues dans les tableaux de bord des plateformes ou dans leur `.env` local.

### Règle d'or

Les fichiers `.env`, `.env.*` sont ignorés par Git (voir `.gitignore`) ; seuls `.env.example` et `.env.docker.example` sont suivis. Le workflow CI exécute en plus un scan `gitleaks` sur tout l'historique (`.github/workflows/ci.yml`, job `secrets`). Un secret poussé par erreur doit être **révoqué et régénéré**, pas simplement supprimé du dernier commit.

### Périmètre

Il s'agit d'un déploiement de **démonstration académique**. Deux limites réelles du code actuel, vérifiées dans le dépôt :

- `api/src/routes/api.routes.ts` stocke encore les mots de passe en clair (`TODO: Argon2id en production`) ;
- `api/src/config/env.ts` déclare une taille minimale de 32 caractères pour `JWT_ACCESS_SECRET`, mais `loadEnv()` n'est pas encore appelé au démarrage dans `api/src/server.ts` : un secret court ne sera donc pas rejeté automatiquement.

**Conséquence : ne pas y mettre de vrais comptes, notes ou données d'élèves**, et ne pas présenter cette URL comme un service production. La charte d'équipe rappelle par ailleurs que toute publication ou déploiement en établissement nécessite un accord écrit séparé (`docs/00-team-charter.md`, §8).

---

## 2. Vue d'ensemble

```mermaid
flowchart LR
  Nav[Navigateur - landing Next.js sur Vercel] -->|HTTPS| API[API Express 5 sur Render]
  Phone[App Flutter Android] -->|HTTPS REST| API
  API -->|Connexion TLS mongodb+srv| DB[(MongoDB Atlas - replica set)]
```

- La landing Next.js est **statique** pour l'instant : elle n'appelle pas l'API (aucun `fetch`, `process.env` ou `NEXT_PUBLIC_*` dans `web/`).
- L'app Flutter parle directement à l'API avec `API_URL` passé en `--dart-define` ; la valeur doit contenir le suffixe `/api/v1` (voir `app/lib/core/config.dart`).
- HTTPS/TLS partout : le build Android bloque le HTTP en clair, et un mélange HTTP/HTTPS depuis une page Vercel serait bloqué par le navigateur.
- Le mode live Socket.IO prévu dans `docs/03-architecture.md` utilisera le même service Render ; ne pas prévoir de port ou de domaine supplémentaire.

---

## 3. MongoDB Atlas (base de données)

### 3.1 Créer le cluster

1. Créer un compte sur `https://www.mongodb.com/atlas` et une organisation / un projet nommé `evalio`.
2. Créer un cluster **M0 (gratuit)** — aucun paiement, pas de carte bancaire à renseigner.
3. Choisir une région européenne proche pour limiter la latence depuis le Burkina Faso : **AWS Frankfurt (`eu-central-1`)** de préférence ; si M0 n'y est plus disponible, prendre la région Europe la plus proche proposée par l'interface (AWS Paris, Azure France Central, etc.).
4. Nom du cluster : `evalio`.
5. Nom de la base de données : `evalio` (à mettre dans la connection string, voir 3.3). Ce nom est celui que `api/src/config/db.ts` affiche dans les logs (`Database: evalio`).

**Point critique — transactions.** L'API utilise des transactions MongoDB pour la finalisation des tentatives et la révision des notes (`docs/03-architecture.md`, décision AD6). Les transactions exigent un **replica set** : une base standalone les refuse avec une erreur du type `Transaction numbers are only allowed on a replica set member or mongos`. Le niveau M0 d'Atlas est un replica set, donc le choix M0 est compatible. En local, `docker-compose.yml` démarre justement MongoDB avec `--replSet rs0` pour la même raison. Si Ramatou change de formule plus tard, vérifier que l'option « Replica Set » reste active.

### 3.2 Utilisateur et accès réseau

1. **Database Access** → *Add new database user* :
   - Authentication method : **Password** ;
   - Username : `evalio` ;
   - Password : *Generate password* (copier la valeur générée, ne pas l'inventer) ;
   - Database user privileges : **Read and write to any database** (ou *Atlas admin* si l'interface l'impose pour M0) ;
   - noter le mot de passe dans le message de la section 6, ou directement dans la chaîne de connexion complète.
2. **Network Access** → *Add IP address* :
   - ajouter `0.0.0.0/0` (« Allow access from anywhere ») avec pour commentaire `Render free tier - demo Evalio` ;
   - **pourquoi** : les plans gratuits de Render ont des IP de sortie partagées et non garanties stables, donc une allowlist d'IP fixes casserait l'API à chaque redémarrage. À durcir uniquement si le service passe à une formule avec IP statique.
   - ne jamais laisser cette ouverture sans mot de passe fort sur l'utilisateur DB.

### 3.3 Récupérer la connection string

**Database** → *Connect* → *Connect your application* → pilote **Node.js**, version récente. L'interface donne une chaîne de cette forme (valeurs factices, à remplacer) :

```text
mongodb+srv://evalio:<MOT_DE_PASSE_GENERE>@cluster0.exemple.mongodb.net/evalio?retryWrites=true&w=majority
```

Règles de remplissage :

- remplacer `<MOT_DE_PASSE_GENERE>` par le mot de passe réel ; si le mot de passe contient `@`, `:`, `/`, `#` ou `%`, l'encoder en URL (ex. `@` → `%40`) ;
- garder `/evalio` comme nom de base (le regex de `api/src/config/env.ts` accepte `mongodb://` et `mongodb+srv://`) ;
- garder `retryWrites=true&w=majority` (cohérent avec les écritures en replica set) ;
- tester la chaîne depuis `mongosh` ou MongoDB Compass avant de l'envoyer.

Valeur à renvoyer : la chaîne **complète**, intitulée `MONGODB_URI`. Ne jamais la coller dans un fichier du dépôt.

---

## 4. Render (API)

### 4.1 Créer le Web Service

1. Sur `https://dashboard.render.com`, **New → Web Service** et connecter le dépôt GitHub `TRAORERamatou/Evalio` (une installation de l'app GitHub peut être nécessaire).
2. Paramètres :

| Champ | Valeur | Pourquoi (vérifié dans le repo) |
|---|---|---|
| Branch | `main` | branche protégée, source des releases |
| Root Directory | `api` | `api/package.json` est le manifeste de l'API |
| Runtime | **Node 24** | `.nvmrc` = `24` et `api/package.json` → `engines.node: ">=24"` |
| Build Command | `npm ci && npm run build` | `npm run build` = `tsc -p tsconfig.build.json`, produit `dist/server.js` |
| Start Command | `npm run start` | script = `node dist/server.js` |
| Plan | **Free** | suffisant pour la démo, sans coût imprévu |
| Health Check Path | `/api/v1/health` (avec réserve, voir 4.3) | route définie dans `api/src/routes/api.routes.ts`, montée par `api/src/server.ts` |

Ne **pas** utiliser `npm run dev` sur Render : c'est `tsx watch`, prévu pour le hot-reload local uniquement.

3. Nom du service proposé : `evalio-api` (l'URL résultante sera de la forme `https://evalio-api.onrender.com` — à confirmer après création, ne pas la supposer).

### 4.2 Variables d'environnement

À saisir dans l'onglet **Environment** du Web Service :

| Nom | Valeur | Où la trouver / comment la générer | Obligatoire ? |
|---|---|---|---|
| `NODE_ENV` | `production` | fixe | oui |
| `PORT` | `10000` | Render injecte déjà `PORT` automatiquement ; ne pas la remplacer par `3000` (valeur par défaut du code local) | fourni automatiquement par Render |
| `MONGODB_URI` | chaîne `mongodb+srv://...` | section 3.3, fournie par Ramatou | oui |
| `JWT_ACCESS_SECRET` | chaîne générée | commande ci-dessous | oui, **≥ 32 caractères** (96 produits) |
| `CORS_ORIGIN` | URL Vercel, ex. `https://<projet>.vercel.app` | section 5, fournie par Ramatou | **non**, voir note |
| `JWT_REFRESH_SECRET` | aucun | — | **non**, voir note |

Génération du secret (à faire par Ramatou, sur sa machine, puis à transmettre) :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Notes importantes sur les deux dernières lignes du tableau, vérifiées dans le code :

- `api/src/config/env.ts` ne valide que `NODE_ENV`, `PORT`, `MONGODB_URI` et `JWT_ACCESS_SECRET`. `CORS_ORIGIN` et `JWT_REFRESH_SECRET` y sont commentés comme `HYPOTHESE TODO (API Lead)`.
- `api/src/server.ts` appelle `cors()` sans restriction d'origine : aujourd'hui, toute origine est autorisée. Renseigner `CORS_ORIGIN` n'aura donc **aucun effet tant que l'API Lead n'aura pas câblé la variable** — ne pas en déduire que CORS est sécurisé.
- Les refresh tokens sont actuellement signés avec `JWT_ACCESS_SECRET` (`api/src/routes/api.routes.ts`), pas avec `JWT_REFRESH_SECRET`. Ne pas créer ce dernier « au cas où » : il serait ignoré et créerait une fausse impression de sécurité.

### 4.3 Vérification du service

Après le premier déploiement, l'onglet **Logs** doit afficher `API running on port 10000` puis `MongoDB Connected: ...` et `Database: evalio`. Si le processus s'arrête immédiatement, relire la section 8.

**Piège vérifié dans le code :** `api/src/middleware/rate-limit.middleware.ts` applique un limiteur global de **100 requêtes / 15 minutes** à tout `/api/v1/`, y compris `/health`. Or Render sonde le health check toutes les quelques secondes : la sonde peut épuiser le quota, renvoyer `429` et provoquer des redémarrages en boucle. Avant d'activer le *Health Check Path* HTTP, exclure `/api/v1/health` du limiteur (tâche pour l'API Lead) ou, à défaut, laisser la sonde TCP par défaut de Render et ne pas renseigner de chemin.

### 4.4 Contrainte du plan gratuit

Le plan Free de Render **met le service en veille après inactivité**. Au premier appel suivant une période de repos, le réveil prend quelques dizaines de secondes et les premières requêtes peuvent échouer ou être lentes.

Avant la démo : réveiller l'API volontairement 2 à 3 minutes à l'avance avec :

```bash
curl -i https://<URL_API_RENDER>/api/v1/health
```

Si la démo doit être longue ou répétée, envisager un plan payant uniquement avec accord explicite de Ramatou — l'objectif reste zéro coût imprévu.

---

## 5. Vercel (Web / landing)

1. Sur `https://vercel.com/new`, importer le dépôt GitHub `TRAORERamatou/Evalio`.
2. Paramètres du projet :

| Champ | Valeur | Remarque |
|---|---|---|
| Root Directory | `web` | `/api` héberge l'API, `/web` la landing |
| Framework Preset | **Next.js** | détecté automatiquement (Next `^15.5.4`, React `^19.1.0`) |
| Install Command | `npm ci` (défaut) | `web/package-lock.json` est présent |
| Build Command | `npm run build` | script = `next build` |
| Output Directory | `.next` | valeur par défaut de Next.js, à laisser telle quelle |
| Branch de production | `main` | cohérent avec Render |

3. Variables d'environnement : **aucune n'est nécessaire aujourd'hui**. Une recherche dans `web/` ne montre ni `process.env`, ni `NEXT_PUBLIC_*`, ni appel réseau : la landing est statique. Si une intégration API est ajoutée plus tard, la variable sera alors `NEXT_PUBLIC_API_URL=<URL_API_RENDER>` — à décider avec l'API Lead, ne pas la définir « préventivement ».
4. Après le déploiement, récupérer :
   - l'URL de production (forme `https://<nom-projet>.vercel.app`) ;
   - une URL de preview si Ramatou veut faire valider une maquette avant mise en production ;
   - le nom de domaine personnalisé uniquement s'il a été acheté et configuré (DNS + certificat) — sinon rester sur `*.vercel.app`, qui est en HTTPS par défaut.

Ces URLs alimentent `CORS_ORIGIN` (section 4.2) et le tableau de la section 6.

---

## 6. Valeurs à renvoyer par Ramatou

À copier-coller dans un message à l'équipe, **en remplaçant chaque occurrence de `[À RENSEIGNER PAR RAMATOU]`** par la valeur réelle. Les noms déjà renseignés (`evalio`, `evalio`, `evalio-api`) sont des conventions du dépôt, pas des secrets.

```text
--- EVALIO - VALEURS DE DEPLOIEMENT (confidentiel) ---
MONGODB_URI=[À RENSEIGNER PAR RAMATOU]
JWT_ACCESS_SECRET=[À RENSEIGNER PAR RAMATOU]
URL_API_RENDER=[À RENSEIGNER PAR RAMATOU]
URL_WEB_VERCEL=[À RENSEIGNER PAR RAMATOU]
CORS_ORIGIN=[À RENSEIGNER PAR RAMATOU]

ATLAS_REGION=[À RENSEIGNER PAR RAMATOU]
ATLAS_CLUSTER_NAME=evalio
ATLAS_DB_USER=evalio
ATLAS_DB_NAME=evalio
RENDER_SERVICE_NAME=evalio-api
VERCEL_PROJECT_NAME=[À RENSEIGNER PAR RAMATOU]
--- FIN ---
```

Rappels :

- ne jamais committer ces valeurs, ni les coller dans une issue/PR, ni les inclure dans un APK ou un bundle JavaScript ;
- `.env` reste local et ignoré par Git ; les secrets vont dans les tableaux de bord Render / Vercel / Atlas ;
- pour l'app Flutter, la valeur n'est **pas** un secret au sens Git (elle est publique dans le binaire), mais c'est l'URL exacte à passer en `--dart-define`.

---

## 7. Checklist de vérification

Cocher chaque ligne avant d'annoncer que le déploiement est prêt. Remplacer `<URL_API_RENDER>` et `<URL_WEB_VERCEL>` par les valeurs de la section 6.

```bash
# 1. API en ligne et base joignable
curl -i https://<URL_API_RENDER>/api/v1/health
# Attendu : HTTP/2 200 et {"data":{"status":"ok"}}

# 2. Landing compilable localement (ou build Vercel verte)
cd web && npm ci && npm run build

# 3. Configuration de l'app pour la démo
cd ../app
flutter pub get
flutter build apk --release --dart-define=API_URL=https://<URL_API_RENDER>/api/v1
```

- [ ] `curl` renvoie bien `200` et `{"data":{"status":"ok"}}` (attendre ~30-60 s si Render sort de veille).
- [ ] Le health check n'est pas compté par le limiteur global : pas de `429` ni de redémarrage en boucle sur Render (voir 4.3 et section 8).
- [ ] Les logs Render contiennent `MongoDB Connected` et `Database: evalio`.
- [ ] Build Vercel terminé sans erreur ; la page s'ouvre en HTTPS et les liens/visuels se chargent.
- [ ] CI GitHub verte sur `main` : le push sur `main` déclenche `.github/workflows/ci.yml` (`api` : `npm ci`, typecheck, lint, tests ; `secrets` : gitleaks ; `app` si des fichiers `app/**` ont changé). Le job `required` doit être au vert. Le job `release` ne s'active que sur un tag `v*.*.*` pointant vers `main`.
- [ ] Test de connexion depuis l'app installée sur un vrai téléphone Android avec le build `--dart-define=API_URL=https://<URL_API_RENDER>/api/v1` généré ci-dessus ; vérifier le retour de `POST /api/v1/auth/login` et une route protégée (`GET /api/v1/me`).
- [ ] Aucun secret visible dans le dépôt : `git status` propre, et le scan gitleaks est vert.
- [ ] API réveillée juste avant la démonstration (section 4.4).

---

## 8. Dépannage rapide

| Symptôme | Cause probable | Action |
|---|---|---|
| `No 'Access-Control-Allow-Origin' header` dans la console du navigateur | Origine bloquée par CORS | Vérifier l'URL exacte mise dans `CORS_ORIGIN` (HTTPS, sans slash final). Attention : `server.ts` utilise `cors()` sans restriction et n'a pas encore câblé cette variable ; si l'erreur persiste, c'est côté plateforme/proxy ou dans une évolution à venir de l'API Lead. L'app Flutter native n'est pas soumise à CORS. |
| Première requête lente, `503`/timeout, puis tout remarche | Render Free en veille | Attendre 30-60 s et relancer le `curl` de la section 7 ; réveiller avant la démo. |
| `MongoServerSelectionError`, connexion qui expire, `not authorized` | IP non autorisée ou identifiants erronés | Vérifier l'entrée `0.0.0.0/0` dans Atlas Network Access, puis l'utilisateur `evalio` et le mot de passe (encodé en URL) dans `MONGODB_URI`. |
| `Transaction numbers are only allowed on a replica set member or mongos` | Cluster non-replica set | Confirmer que le cluster Atlas est bien M0 / replica set ; ne pas utiliser un MongoDB standalone. |
| `JWT_ACCESS_SECRET: must be at least 32 characters` | Secret trop court | Régénérer avec `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` et redéployer. Rappel : `loadEnv()` n'est pas encore appelé au démarrage, donc l'absence de cette erreur ne prouve pas que le secret est conforme. |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `CERT_HAS_EXPIRED`, écran blanc sur le téléphone | TLS / horloge / HTTP clair | Utiliser exclusivement `https://` ; vérifier la date et l'heure du téléphone ; ne jamais tester en `http://` sur un build release Android (cleartext bloqué). |
| `Invalid environment: MONGODB_URI: must be a MongoDB URI` | Chaîne mal formée | elle doit commencer par `mongodb://` ou `mongodb+srv://` ; vérifier le remplacement de `<MOT_DE_PASSE_GENERE>` et l'absence d'espaces. |
| `Cannot find module dist/server.js` / build Render rouge | Build command incorrect | Utiliser exactement `npm ci && npm run build`, avec `Root Directory = api` et Node 24 (`.nvmrc`). |
| `429` sur `/api/v1/health`, service qui redémarre en boucle | La sonde Render est comptée par le limiteur global (100 req / 15 min sur `/api/v1/`) | Exclure `/api/v1/health` de `generalLimiter` dans `api/src/middleware/rate-limit.middleware.ts`, ou retirer le *Health Check Path* et revenir à la sonde TCP par défaut. |
