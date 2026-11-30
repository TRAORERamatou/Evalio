# Données de démonstration (T30)

Jeu de données reproductible pour tester l'application Flutter et l'API sans saisie manuelle.
Tout tourne autour de « Lycée Demo » : 8 comptes, 3 cours, 5 quiz, 19 questions et 8 tentatives.

## Configuration

Depuis `api/`, ajoutez ceci dans `.env` (jamais committé) :

```dotenv
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/evalio-demo
ALLOW_SEED=true
SEED_PASSWORD=DemoSeed2026!
```

`SEED_PASSWORD` doit contenir au moins 10 caractères. **Tous les comptes de démo utilisent ce même mot de passe** ; l'exemple ci-dessus n'est qu'une valeur locale, pas un secret de production.

Puis :

```bash
npm run seed
```

Le script est idempotent : il supprime les comptes et cours de démo (et tout ce qui leur est rattaché : inscriptions, quiz, questions, tentatives, révisions de notes), puis les recrée avec des identifiants stables. On peut le relancer avant chaque démonstration pour réinitialiser les dates relatives.

Chaque exécution hache `SEED_PASSWORD` en **Argon2id** (même service que `POST /auth/login`). Relancer le seed sur une base locale existante est donc la migration attendue : les anciens comptes de démo en clair sont supprimés puis recréés avec un vrai hash. Pour tout autre environnement, il n'existe pas encore de script de migration : recréer les comptes ou réinitialiser les mots de passe manuellement (la réinitialisation de mot de passe est hors périmètre de T11).

## Limites

- Pas de modèle `School`, `ClassGroup`, session en direct ni relevé de notes : ces données ne peuvent pas être semées. Un quiz avec classement est présent, mais aucun flux temps réel.
- Pas de modèle `Appeal` : les réclamations et les délais associés ne sont pas semés.
- Le endpoint `GET /attempts/{id}/result` prévu au contrat n'est pas encore implémenté ; les résultats sont visibles dans la tentative (`score`, `maxScore`, statut `graded`).

## Contenu semé

| Donnée | Détail |
|---|---|
| Comptes | 1 super_admin, 1 admin, 1 enseignant, 5 étudiants |
| Cours | Développement mobile `K7M2Q9XD`, Bases de données `B4TQ8ZLM`, Algorithmique `ALG7M3PX` ; enseignant = `t.ouedraogo@example.org` |
| Inscriptions | 6 actives ; Aminata n'est pas inscrite en Algorithmique (test de `POST /enrollments` avec `ALG7M3PX`) ; Awa n'a aucun cours (écran vide) |
| Quiz | `Devoir 1` publié (à démarrer), `Devoir 2` brouillon, `Quiz Architecture` released (résultats publiés), `Contrôle Bloc` clos (rédactions à corriger), `Révision en direct` publié avec classement |
| Questions | Choix simple, choix multiple et rédaction ; points en centièmes (200 = 2,00) |
| Tentatives | à démarrer / en cours / exclue après 3 sorties / soumise en attente de correction / notée et publiée |
| Révisions | historique de correction des rédactions notées (cohérent avec `GET /attempts/{id}/revisions`) |

## Comptes de démo

Mot de passe = `SEED_PASSWORD` (exemple : `DemoSeed2026!`).

| Adresse | Rôle | Scénario |
|---|---|---|
| super.admin@example.org | super_admin | Administration plateforme |
| admin.lycee@example.org | admin | Administration établissement |
| t.ouedraogo@example.org | teacher | Propriétaire des cours : correction, délibération, publication |
| amina.test@example.org | student | Peut démarrer Devoir 1, a un résultat publié, peut rejoindre `ALG7M3PX` |
| ibrahim.kone@example.org | student | Exclu de Devoir 1 après 3 sorties ; résultats published |
| fatoumata.bance@example.org | student | Devoir 1 à corriger ; résultats published |
| mariam.demo@example.org | student | Tentative en cours (heartbeat récent) |
| awa.traore@example.org | student | Aucun cours, aucun quiz |

## Vérification rapide

```bash
npm run typecheck && npm run lint && npm test
npm run seed
npm run dev
```

Dans un autre terminal (remplacer le mot de passe par `SEED_PASSWORD`) :

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"amina.test@example.org","password":"DemoSeed2026!"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).data.accessToken")
curl -s http://localhost:3000/api/v1/courses -H "Authorization: Bearer $TOKEN"
```
