# Tokens de design extraits des exports Figma Evalio

Source : `designer/frames/*@2x.png` (exports Figma fournis le 28/11/2026).
Méthode : comptage des couleurs dominantes sur chaque frame (PIL) + lecture visuelle des frames @2x.

> Ces valeurs remplacent celles de `docs/14-ui-design.md §3` (teal `#0F766E`), qui ne correspondent pas au design livré. Elles sont la référence pour `app/lib/core/theme/app_colors.dart`, `app_theme.dart` et `web/app/globals.css`.

## Palette vérifiée

| Rôle | Hex | Où observé |
|---|---|---|
| Fond principal (crème) | `#F9FAF5` | SH-02, SH-03, SH-04, SH-05, ST-11, ST-12 |
| Fond alternatif | `#F6F7F2` | ST-01, ST-02, ST-04, ST-05, ST-10, ST-13..16 |
| Fond très clair | `#FEFDFB` | SH-01, SH-05, ST-03 |
| Surface / carte | `#FFFFFF` | Toutes les frames |
| Champ de saisie | `#F3F4EF` | SH-02, SH-05, ST-12 |
| Bordure champ / séparateur | `#E4E7DE` | ST-04, ST-05 |
| **Primaire lime** | `#93FB11` | Boutons SH-02/03/04, ST-01/02/04/05/15, logo |
| Texte principal | `#090909` / `#000000` | Titres et corps |
| Texte secondaire | `#1A1C19` | Sous-titres |
| Texte mute | `#5F5E5E` | Libellés, aides |
| Succès / validation (fond) | `#EBFED2` | ST-05, ST-13, ST-14, ST-15 |
| Erreur (fond) | `#FFF0EF` / `#FDECEC` | SH-02, ST-02 |
| Erreur (texte) | `#BA1A1A` | Bannière SH-02 |
| Vert foncé (bannière) | `#4D644B` | SH-04 |
| Vert foncé (texte lien) | `#3B6A00` | « Mot de passe oublié ? » SH-02 (extrait des pixels) |

## Observations de mise en page (SH-02 @2x = 780 × 1767 → 390 × 883 en 1x)

- Fond crème, **pas de AppBar** sur la connexion : logo centré en haut, puis titre, sous-titre.
- Logo « evalio » : noir avec accent lime sur le « a » et le « o » (utiliser l'asset SVG `designer/assets-pack/01-brand/evalio-primary.svg`).
- Carte blanche arrondie (~20 px en 1x) contenant : bannière d'erreur, champs, bouton.
- Champs : fond `#F3F4EF`, radius ~14 px en 1x, icône prefix `@` / cadenas, icône suffix œil, **libellés uppercase** espacés (`ADRESSE E-MAIL`, `MOT DE PASSE`).
- Bouton lime : pleine largeur, entièrement arrondi (pill), texte noir gras avec flèche `→`.
- Lien « Mot de passe oublié ? » aligné à droite du libellé, couleur vert foncé.
- Sous la carte : « Créer un compte étudiant » en gras noir, puis ligne « Authentification académique sécurisée » avec icône bouclier.

## Typographie — valeurs fournies (CSS Figma, mode Design gratuit)

```
Titre :
font-family: Liberation Sans; font-weight: 700; font-size: 25px;
line-height: 31.25px; letter-spacing: -0.63px;

Sous-titre :
font-family: Liberation Sans; font-weight: 400; font-size: 13px;
line-height: 19.5px; letter-spacing: 0px;
```

Estimations complémentaires (depuis les pixels) pour les autres styles :
- Libellé uppercase : ~12 px / 600, espacement des lettres ~0,8 px
- Texte bouton : ~16 px / 700
- Erreur : ~14 px / 600

Police embarquée dans l'app : `app/assets/fonts/LiberationSans-{Regular,Bold}.ttf` (SIL OFL), déclarée dans `pubspec.yaml`.

## Assets disponibles (`designer/assets-pack/`)

- `01-brand/` : logo primary (PNG + SVG), checkmark secondaire (PNG + SVG)
- `02-app-icon/` : launcher 512/1024, adaptive foreground/background
- `03-favicon/` : 16/32/64/256 + `.ico`
- `04-social/` : OG image 1200×630 (PNG + JPG)
- `05-app-screenshots/` : courses / attempt / results
- `06-web-icons/` : clock, check-circle, clipboard-check, book, chart, users (SVG)
- `07-guidelines/README-assets.md`, `MISSING-ASSET.txt`

## Passage au code

Remplacer `AppColors` par ces valeurs, puis `AppTheme` (couleurs + typo quand confirmée), puis `web/app/globals.css` (variables CSS). Aucun hex ailleurs.

## Dark mode

Aucune frame sombre n'a été exportée depuis Figma. Le thème sombre de l'app et de la PWA est donc **dérivé** de la palette claire selon les règles Material 3 (tonalités plus sombres, lime conservé en primaire avec texte noir pour le contraste) :

- Fond `#090909`, surface `#1A1C19`, surface variante `#2A2D28`
- Texte `#F9FAF5`, secondaire `#C7C9C2`, outline `#4A4E46`
- Primaire `#93FB11` (inchangé), conteneur primaire `#3B6A00`, texte sur conteneur `#EBFED2`
- Erreur `#FFB4AB` sur `#690005`, conteneur `#7A1E1E`

À remplacer par de vraies valeurs si le designer fournit des frames dark.
