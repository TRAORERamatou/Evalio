# Evalio — pack d'assets

## Identité
- Noir : `#080A08`
- Vert néon : `#65F500`
- Blanc : `#FFFFFF`
- Fond clair : `#F4F7F2`
- Typographie recommandée : Roboto (Regular, Medium, Bold).

## Assets inclus
- `01-brand/` : logo principal et logo secondaire, en PNG et SVG.
- `02-app-icon/` : icônes launcher 512/1024 et couches adaptive foreground/background.
- `03-favicon/` : favicon ICO et PNG.
- `04-social/` : image Open Graph 1200×630.
- `05-app-screenshots/` : trois maquettes de présentation (cours, tentative, résultat).
- `06-web-icons/` : set SVG de six icônes pour les sections web.

## Copy proposée
Tagline fournie dans le brief : **Quizzes and assignments for your class**.

CTA principaux :
- **Créer une évaluation**
- **Rejoindre un cours**
- **Découvrir Evalio**

Microcopy :
- « Vos cours, vos évaluations, vos résultats. »
- « Chaque réponse est enregistrée au fur et à mesure. »
- « Consultez vos résultats dès leur publication. »

## Typographie web
Option Google Fonts :
`https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap`

CSS :
```css
:root {
  --evalio-black: #080A08;
  --evalio-lime: #65F500;
  --evalio-white: #FFFFFF;
  --evalio-bg: #F4F7F2;
  --font-family: "Roboto", Arial, sans-serif;
}
```

## Intégration
- Android adaptive icon : utiliser `evalio-adaptive-foreground.png` et `evalio-adaptive-background.png` comme couches séparées.
- Web : placer `favicon.ico` dans `public/` et référencer `evalio-og-1200x630.jpg` comme image Open Graph.
- Les trois écrans fournis sont des **maquettes de présentation** construites à partir du document UX fourni, pas des captures d'écran de l'application fonctionnelle.
