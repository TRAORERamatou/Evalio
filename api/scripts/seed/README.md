# Données de démonstration (T30)

Depuis `api/`, ajoutez dans `.env` (jamais committé) :

    ALLOW_SEED=true
    SEED_PASSWORD=<10 caractères minimum>
    SEED_PLAINTEXT_PASSWORDS=true

Puis lancez `npm run seed`. Le script peut être relancé.

## Limites
- **Mots de passe en clair** : l'API les compare ainsi pour l'instant. Base locale uniquement, à remplacer par Argon2id.
- Les inscriptions sont écrites via le modèle `Enrollment` utilisé par l'API.
- Pas de session en direct, d'école ni de relevé : leurs modèles n'existent pas encore.
- Il efface les comptes de démonstration et tout ce qui leur est rattaché, puis les recrée.
- Dates relatives : relancez-le avant une démonstration.

## Comptes
| Adresse | Usage |
|---|---|
| super.admin@example.org | Super administrateur |
| admin.lycee@example.org | Administrateur |
| t.ouedraogo@example.org | Enseignant |
| amina.test@example.org | Peut démarrer Devoir 1, a un résultat, peut rejoindre ALG7M3PX |
| ibrahim.kone@example.org | Exclu de Devoir 1 après 3 sorties |
| fatoumata.bance@example.org | Devoir 1 à corriger |
| mariam.demo@example.org | Tentative en cours |
| awa.traore@example.org | Aucun cours |
