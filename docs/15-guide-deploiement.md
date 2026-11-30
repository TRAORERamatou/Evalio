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

Il s'agit d'un déploiement de **démonstration académique**. État vérifié dans le dépôt le 30 novembre 2026 (après fusion de la PR #30 / T11) :

- les mots de passe sont hachés en **Argon2id** (`@node-rs/argon2`) ; le refresh token est **opaque**, stocké en empreinte SHA-256 en base, et l'access token porte un `sid` révoqué au logout ;
- `loadEnv()` est appelé au démarrage dans `api/src/server.ts` : un `JWT_ACCESS_SECRET` de moins de 32 caractères est donc **rejeté au lancement** avec `Invalid environment: JWT_ACCESS_SECRET: must be at least 32 characters` ;
- le limiteur global compte aussi `/api/v1/health` (`api/src/middleware/rate-limit.middleware.ts`) : voir §4.3 avant d'activer une sonde HTTP.

**Conséquence : ne pas y mettre de vrais comptes, notes ou données d'élèves**, et ne pas présenter cette URL comme un service production. La charte d'équipe rappelle par ailleurs que toute publication ou déploiement en établissement nécessite un accord écrit séparé (`docs/00-team-charter.md`, §8).

---

## 2. Vue d'ensemble

```mermaid
flowchart LR
  Nav[Navigateur - landing Next.js sur Vercel] -->|HTTPS| API[API Express 5 sur Render]
  Phone[App Flutter Android] -->|HTTPS REST| API
  API -->|Connexion TLS mongodb+srv| DB[(MongoDB Atlas - replica set)]
```

- La landing Next.js reste **statique** ; l'espace enseignant (`web/app/teachers/`) appelle l'API via `NEXT_PUBLIC_API_URL` (voir `web/.env.example` et `web/README.md`).
- L'app Flutter parle directement à l'API avec `API_URL` passé en `--dart-define` ; la valeur doit contenir le suffixe `/api/v1` (voir `app/lib/core/config.dart`).
- HTTPS/TLS partout : le build Android bloque le HTTP en clair, et un mélange HTTP/HTTPS depuis une page Vercel serait bloqué par le navigateur.
- Le mode live Socket.IO prévu dans `docs/03-architecture.md` utilisera le même service Render ; ne pas prévoir de port ou de domaine supplémentaire.
- **L'API est livrée en image Docker** (`api/Dockerfile`, cible `runtime`) conformément à `render.yaml` et à l'ADR-001. Le web et l'APK ne sont pas containerisés.

### Développement local : avec ou sans Docker

`docker-compose.yml` est le chemin recommandé : il démarre MongoDB 8 en replica set `rs0` (obligatoire pour les transactions) et l'API en hot reload avec Node 24, soit le même runtime qu'en production.

```bash
cp .env.docker.example .env
# renseigner JWT_ACCESS_SECRET (32+ caractères) dans .env à la racine
docker compose up --build
```

Sans Docker : démarrer MongoDB localement **en replica set**, ou utiliser Atlas, puis lancer l'API avec `cd api && npm ci && npm run dev` et un `api/.env` copié depuis `api/.env.example`.

**Règle absolue :** le nom d'hôte `mongo` n'existe **que dans le réseau Docker**. L'URI `mongodb://mongo:27017/evalio?replicaSet=rs0`, utilisée par le compose, échoue hors conteneur avec `getaddrinfo EAI_AGAIN mongo`. Hors Docker, utiliser `mongodb://127.0.0.1:27017/evalio` ou l'URI Atlas `mongodb+srv://...` — jamais l'URI du compose.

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

1. Sur `https://dashboard.render.com`, **New → Blueprint** et connecter le dépôt GitHub `TRAORERamatou/Evalio` (une installation de l'app GitHub peut être nécessaire). Le fichier `render.yaml` à la racine décrit déjà le service `evalio-api`.
2. Paramètres (déjà portés par `render.yaml`, à vérifier si le service est créé manuellement) :

| Champ | Valeur | Pourquoi (vérifié dans le repo) |
|---|---|---|
| Branch | `main` | branche protégée, source des releases |
| Runtime | **Docker** | `render.yaml` → `runtime: docker` ; l'ADR-001 retient l'image comme artefact reproductible |
| Dockerfile Path | `./api/Dockerfile` | `render.yaml` → `dockerfilePath` |
| Docker Context | `./api` | `render.yaml` → `dockerContext` ; contient `package.json`, `src/`, `tsconfig*.json` |
| Image utilisée | cible `runtime` | dernier `FROM` du Dockerfile : dépendances de production seulement, utilisateur non-root, Node 24 Alpine |
| Build Command | **aucun** | `npm ci` et `tsc -p tsconfig.build.json` sont exécutés dans les étapes `deps` et `build` du Dockerfile |
| Start Command | **aucun** | `CMD ["node", "dist/server.js"]` du Dockerfile |
| Plan | **Free** | suffisant pour la démo, sans coût imprévu |
| Health Check Path | **laisser vide pour l'instant** | `/api/v1/health` est compté par le limiteur global — voir §4.3 |

Le Dockerfile gère aussi `HEALTHCHECK` au niveau conteneur sur `/api/v1/health` : le désactiver de la même façon tant que le limiteur n'a pas été corrigé.

Ne **pas** utiliser `npm run dev` sur Render : c'est `tsx watch`, prévu pour le hot-reload local (cible `dev` du Dockerfile, utilisée uniquement par `docker-compose.yml`).

3. Nom du service proposé : `evalio-api` (l'URL résultante sera de la forme `https://evalio-api.onrender.com` — à confirmer après création, ne pas la supposer).

### 4.2 Variables d'environnement

À saisir dans l'onglet **Environment** du Web Service :

| Nom | Valeur | Où la trouver / comment la générer | Obligatoire ? |
|---|---|---|---|
| `NODE_ENV` | `production` | fixe (déjà dans `render.yaml`) | oui |
| `PORT` | fourni automatiquement par Render | le code lit `process.env.PORT` ; ne pas le fixer à `3000` ni à `10000` (valeurs par défaut du code local) | fourni automatiquement |
| `MONGODB_URI` | chaîne `mongodb+srv://...` | section 3.3, fournie par Ramatou (`sync: false` dans `render.yaml`) | oui |
| `JWT_ACCESS_SECRET` | chaîne générée | commande ci-dessous (`sync: false` dans `render.yaml`) | oui, **≥ 32 caractères** (96 produits) |
| `CORS_ORIGIN` | URL Vercel, ex. `https://<projet>.vercel.app` | section 5, fournie par Ramatou | **non**, voir note |
| `JWT_REFRESH_SECRET` | aucun | — | **non**, voir note |

Génération du secret (à faire par Ramatou, sur sa machine, puis à transmettre) :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Notes importantes sur les deux dernières lignes du tableau, vérifiées dans le code après la PR #30 :

- `api/src/config/env.ts` ne valide que `NODE_ENV`, `PORT`, `MONGODB_URI` et `JWT_ACCESS_SECRET` ; `CORS_ORIGIN` reste commenté comme `HYPOTHESE TODO (API Lead)`.
- `api/src/server.ts` appelle `cors()` sans restriction d'origine : aujourd'hui, toute origine est autorisée. Renseigner `CORS_ORIGIN` n'aura donc **aucun effet tant que l'API Lead n'aura pas câblé la variable** — ne pas en déduire que CORS est sécurisé.
- Les refresh tokens sont **opaques** (`randomBytes(32)`), stockés en empreinte SHA-256 dans `sessions.refreshTokenHash` et rotateurs à chaque usage. `JWT_REFRESH_SECRET` n'existe pas : ne pas le créer « au cas où ».

### 4.3 Vérification du service

Après le premier déploiement, l'onglet **Logs** du conteneur Render doit afficher `API running on port <PORT> (production)` puis `MongoDB Connected: ...` et `Database: evalio`. Le port affiché est celui injecté par Render via `process.env.PORT` : ne pas s'attendre à un `10000` fixe, et ne pas chercher de ligne de compilation `tsc` dans les logs — la compilation a déjà eu lieu dans l'image Docker. Si le conteneur s'arrête immédiatement, relire la section 8.

**Piège vérifié dans le code :** `api/src/middleware/rate-limit.middleware.ts` applique `generalLimiter` (**100 requêtes / 15 minutes**, monté sur `/api/v1/`) à tout le trafic API, **y compris `/api/v1/health`**. Une sonde HTTP répétée peut donc épuiser le quota, renvoyer `429` et faire redémarrer le service en boucle.

Par conséquent, `render.yaml` **ne renseigne pas `healthCheckPath` pour l'instant** : Render utilise sa sonde TCP par défaut. Le `HEALTHCHECK` défini dans `api/Dockerfile` doit lui aussi rester **désactivé / simplement ignoré** jusqu'à ce que l'API Lead exclue `/api/v1/health` de `generalLimiter`. Ne pas activer de sonde HTTP « pour voir » : ce serait le moyen le plus sûr de provoquer des redémarrages en boucle. La décision de retirer définitivement le `HEALTHCHECK` du Dockerfile sera prise plus tard (hors périmètre de ce guide).

### 4.4 Contrainte du plan gratuit

Le plan Free de Render **met le service en veille après inactivité**. Au premier appel suivant une période de repos, le réveil prend quelques dizaines de secondes et les premières requêtes peuvent échouer ou être lentes. Le démarrage se faisant ici **en conteneur**, le réveil peut être encore plus long au tout premier déploiement et après chaque mise à jour : Render doit récupérer/construire la nouvelle image avant de lancer le conteneur.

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

3. Variables d'environnement : définir `NEXT_PUBLIC_API_URL=<URL_API_RENDER>/api/v1` pour l'espace enseignant. La landing seule n'en a pas besoin. Le token reste côté navigateur (`localStorage`), jamais dans les variables de build.
4. Après le déploiement, récupérer :
   - l'URL de production (forme `https://<nom-projet>.vercel.app`) ;
   - une URL de preview si Ramatou veut faire valider une maquette avant mise en production ;
   - le nom de domaine personnalisé uniquement s'il a été acheté et configuré (DNS + certificat) — sinon rester sur `*.vercel.app`, qui est en HTTPS par défaut.

Ces URLs alimentent `CORS_ORIGIN` (section 4.2) et le tableau de la section 6.

---

## 6. Valeurs à renvoyer par Ramatou

À copier-coller dans un message à l'équipe, **en remplaçant chaque occurrence de `[À RENSEIGNER PAR RAMATOU]`** par la valeur réelle. Les noms déjà renseignés (`evalio`, `evalio`, `evalio-api`) sont des conventions du dépôt, pas des secrets.

Rappel : Render déploie l'API via `render.yaml` en **runtime Docker** (§4.1). Il n'y a donc **aucun Build Command ni Start Command** à transmettre — ils sont définis dans le Dockerfile ; ne pas en inventer.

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
- [ ] Image Docker buildée en CI (cible `runtime`) et service Render démarré en runtime docker : les logs contiennent `API running on port <PORT> (production)`, `MongoDB Connected` et `Database: evalio`.
- [ ] Build Vercel terminé sans erreur ; la page s'ouvre en HTTPS et les liens/visuels se chargent.
- [ ] CI GitHub verte sur `main` : le push sur `main` déclenche `.github/workflows/ci.yml` (`api` : `npm ci`, typecheck, lint, tests ; `docker` : validation de `docker compose config` et build de la cible `runtime` de `api/Dockerfile` — job ajouté en parallèle à la mise à jour de ce guide ; `secrets` : gitleaks ; `app` si des fichiers `app/**` ont changé). Le job `required`, qui inclut le job `docker`, doit être au vert. Le job `release` ne s'active que sur un tag `v*.*.*` pointant vers `main`.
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
| `JWT_ACCESS_SECRET: must be at least 32 characters` | Secret trop court | Régénérer avec `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` et redéployer. `loadEnv()` est appelé au lancement dans `api/src/server.ts` : cette erreur est donc **réellement levée au démarrage** ; sa présence prouve que le secret est trop court, son absence que le secret est conforme. |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `CERT_HAS_EXPIRED`, écran blanc sur le téléphone | TLS / horloge / HTTP clair | Utiliser exclusivement `https://` ; vérifier la date et l'heure du téléphone ; ne jamais tester en `http://` sur un build release Android (cleartext bloqué). |
| `Invalid environment: MONGODB_URI: must be a MongoDB URI` | Chaîne mal formée | elle doit commencer par `mongodb://` ou `mongodb+srv://` ; vérifier le remplacement de `<MOT_DE_PASSE_GENERE>` et l'absence d'espaces. |
| `exec format error` / conteneur qui ne démarre pas sur Render | Image construite pour une architecture incompatible, ou mauvais contexte de build | Vérifier que l'image cible `linux/amd64` (architecture de Render) et que `render.yaml` porte `dockerfilePath: ./api/Dockerfile` avec `dockerContext: ./api`. Reconstruire localement la cible `runtime` avec `docker build --target runtime ./api` pour reproduire l'erreur. |
| `getaddrinfo EAI_AGAIN mongo` | URI du `docker-compose.yml` utilisée hors du réseau Docker | Le nom d'hôte `mongo` n'existe que dans le réseau Docker. Sans conteneur, utiliser `mongodb://127.0.0.1:27017/evalio` (en replica set) ou l'URI Atlas `mongodb+srv://...` ; ne jamais recopier `mongodb://mongo:27017/evalio?replicaSet=rs0` dans un `.env` lu hors Docker. |
| `429` sur `/api/v1/health`, service qui redémarre en boucle | La sonde Render est comptée par le limiteur global (100 req / 15 min sur `/api/v1/`) | Exclure `/api/v1/health` de `generalLimiter` dans `api/src/middleware/rate-limit.middleware.ts`, ou retirer le *Health Check Path* et revenir à la sonde TCP par défaut. |
