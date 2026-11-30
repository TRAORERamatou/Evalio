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
| `student` | Étudiant : **app Flutter**, pas de PWA dédiée ; landing = information + téléchargement APK | `/` (landing) |

Conséquence : les écrans **AD-01..07** décrits comme « administration » dans `docs/14-ui-design.md` correspondent au rôle `admin` (établissement), et les écrans **SA-01..09** au rôle `super_admin` (plateforme). Ne pas fusionner les deux espaces.

## 2. État du web au 30/11/2026

### Livré et mergé
- **Landing** (`web/app/page.tsx`) : héros, fonctionnalités, rôle, aperçus, section téléchargement APK étudiant (lien vers la release GitHub `v1.0.0`), consignes d'installation Android.
- **Super-admin** (`web/app/super-admin/**`) : 8 pages fidèles aux frames SA-01..09, guard de rôle, mode démo `?demo=1`, données de repli.
- **Enseignant** (`web/app/teachers/**`) : cours, quiz, tentatives, grading, délibération, révisions + `AuthGuard`.
- **En cours** : `/admin` (AD-01..07) et compléments enseignant (TE-23..27, live TE-20..22) sur des branches non mergées.

## 3. Travail restant — adaptation desktop responsive

Toutes les frames Figma fournies sont **au format mobile** (`designer/frames/`, `designer/frames-suite/`). La PWA doit être **responsive desktop** :

1. **Refonte desktop des espaces déjà livrés** :
   - `/super-admin` : convertir la navigation mobile en sidebar desktop large, tableaux de comptes/écoles multi-colonnes, pastry de page large.
   - `/teachers` : grille de cours/quiz en cartes larges, tableaux de tentatives et de notation, zone de grading deux panneaux (copie à gauche, barème à droite).
2. **Nouveaux écrans à adapter** :
   - `/admin` : structure/classes/enseignants/barème/relevés en tableau desktop.
   - Réclamations TE-23/24, composantes TE-25, brouillon TE-26, versions TE-27, live TE-20..22.
3. **Points transverses** :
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
