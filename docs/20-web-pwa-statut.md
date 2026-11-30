# 20 — Web / PWA : état, périmètre et décisions

**Date :** 30 novembre 2026  
**Destinataires :** équipe Evalio  
**Objet :** clarifier le rôle « admin », le périmètre web par rôle et le travail de responsive desktop restant.

## 1. Décision de vocabulaire (importante)

Sur le web, le rôle **`admin`** représente l'**administrateur d'établissement** (Lycée Demo), pas l'administrateur plateforme.

| Rôle | Responsabilité | Espace web |
|---|---|---|
| `super_admin` | Administrateur de la **plateforme** : écoles, comptes globaux, audit, suspension | `/super-admin` |
| `admin` | Administrateur **d'établissement** : structure, classes, enseignants, barème, relevés reçus | `/admin` |
| `teacher` | Enseignant : cours, quiz, tentatives, grading, délibération, réclamations, live | `/teachers` |
| `student` | Étudiant : cours, tentative, focus, résultats, réclamations — **aussi sur le web** (décision du 30/11) | `/student` + landing `/` (téléchargement APK) |

La décision initiale (« étudiant = app Flutter uniquement ») est **révoquée** : la direction a confirmé que **tous les rôles**, y compris `student`, doivent avoir un espace web responsive. L'application Flutter reste disponible et on continue à la proposer en téléchargement direct depuis la landing, mais elle n'est plus le seul client étudiant.

Conséquence : les écrans **AD-01..07** décrits comme « administration » dans `docs/14-ui-design.md` correspondent au rôle `admin` (établissement), et les écrans **SA-01..09** au rôle `super_admin` (plateforme). Ne pas fusionner les deux espaces.

## 2. État du web au 30/11/2026

### Livré et mergé
- **Landing** (`web/app/page.tsx`) : héros, fonctionnalités, rôle, aperçus, section téléchargement APK étudiant (lien vers la release GitHub `v1.0.0`), consignes d'installation Android.
- **Super-admin** (`web/app/super-admin/**`) : 8 pages fidèles aux frames SA-01..09, guard de rôle, mode démo `?demo=1`, données de repli.
- **Enseignant** (`web/app/teachers/**`) : cours, quiz, tentatives, grading, délibération, révisions + `AuthGuard`.
- **Admin établissement** (`web/app/admin/**`) : 7 pages AD-01..07 (mergées).
- **Enseignant complété** (`web/app/teachers/**`) : TE-23..27, live TE-20..22 (mergé).
- **Étudiant web** (`web/app/student/**`) : à créer à partir des frames SH-01..05 et ST-01..16.

## 3. Travail restant — adaptation desktop responsive

Toutes les frames Figma fournies sont **au format mobile** (`designer/frames/`, `designer/frames-suite/`). La PWA doit être **responsive desktop** :

1. **Refonte desktop des espaces déjà livrés** :
   - `/super-admin` : convertir la navigation mobile en sidebar desktop large, tableaux de comptes/écoles multi-colonnes, pastry de page large.
   - `/teachers` : grille de cours/quiz en cartes larges, tableaux de tentatives et de notation, zone de grading deux panneaux (copie à gauche, barème à droite).
2. **Espace étudiant web à créer puis adapter** : `/student` (cours, rejoindre, tentative/question/grille, avertissement, résultat, correction, réclamations, profil), frames SH-01..05 + ST-01..16.
3. **Refonte desktop des espaces existants** : `/admin`, `/super-admin`, `/teachers` déjà créés en version mobile → adapter en tableaux/grilles larges.
4. **Points transverses** :
   - Vérifier chaque `@media` et éviter les débordements sur 1280px / 1920px.
   - Dark mode : tokens `web/app/globals.css`, contraste du logo à générer séparément (pas encore fait).
   - Accessibilité : navigation clavier, focus visible, libellés, `aria-*`.
   - Mode démo `?demo=1` maintenu sur chaque espace.
   - Passer en revue le rendu réel dans un navigateur desktop (capture + contrôle), pas seulement `npm run build`.

## 4. Ordre recommandé

1. Merger les branches `/admin` et compléments `/teachers` une fois leurs sous-agents rendus et CI verte.
2. Passe de **refonte desktop** sur `/super-admin` puis `/teachers` (les plus utilisés).
3. Refonte desktop de `/admin` et des nouveaux écrans.
4. Contrôle visuel desktop + dark mode + accessibilité.
5. Mise à jour de `docs/14-ui-design.md` pour documenter les variantes desktop (les frames ne couvrent que le mobile).

## 5. Hors périmètre web

- L'app Flutter reste **étudiants uniquement** ; les enseignants n'ont pas d'app native dédiée.
- L'APK étudiant est diffusé par la release GitHub `v1.0.0` (pas de Play Store).
- Les endpoints `/admin/*`, `/super/*`, `/appeals`, `/live` de l'API ne sont pas encore implémentés : les écrans web utilisent des données de démo avec repli explicite.
