# Téléchargement de l'APK étudiant

Ce dossier sert l'APK de l'application mobile étudiante Evalio depuis la landing page.

## Où déposer le fichier

Copier l'APK généré par Flutter ici :

```
web/public/downloads/evalio.apk
```

Le fichier est alors disponible à l'URL :

```
/downloads/evalio.apk
```

C'est cette URL que utilisent les boutons « Télécharger l'app étudiante (.apk) »
de `app/page.tsx`. Le nom de fichier `evalio.apk` est important : il est utilisé
par l'attribut `download` des liens et par les consignes d'installation affichées
sur la page.

## Important

- Le fichier `*.apk` est ignoré par Git (règle dans le `.gitignore` racine) :
  il ne doit pas être commité. Chaque environnement de déploiement doit déposer
  son propre exemplaire.
- La version annoncée sur la landing est **v1.0.0**. Si la version de l'APK
  change, mettre aussi à jour les textes de `app/page.tsx`
  (hero, section téléchargement, badge de version).
- Le fichier est servi tel quel par Next.js depuis `public/` : aucune route API
  ni configuration supplémentaire n'est nécessaire. Vérifier après déploiement
  que `GET /downloads/evalio.apk` renvoie bien le binaire et non une page 404.
- L'APK n'est pas publié sur le Play Store : la page explique donc comment
  autoriser l'installation depuis des sources inconnues sur Android.
