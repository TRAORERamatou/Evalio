# Évalio — Checklist finale des assets (design / web / app icon)

**État au 28/11/2026 (session MVP)**

## Assets existants (en repo)

| # | Asset | Chemin | Format | Usage | Statut |
|---|---|---|---|---|---|
| 1 | Logo principal Evalio (primary) | `designer/Evalio Neon Lime Logo.png` | PNG RGB, 2172×724 | Landing, favicon, app bar, store, app icon source | ✅ En repo |
| 2 | Logo checkmark (minimal) | `designer/Minimalist Neon Checkmark Logo (1).png` | PNG RGB, 1254×1254 | Favicon, marque secondaire | ✅ En repo |
| 3 | Vue d'ensemble Figma (premiers écrans) | `designer/Overview_firsts_screens_mobile.png` | PNG RGBA, 1920×1026 | Landing hero / screenshots | ✅ En repo |
| 4 | Thème Design tokens (light/dark) | `app/lib/core/theme/app_colors.dart`, `app_theme.dart` | Dart | App + future web | ✅ En repo |
| 5 | Tokens web à réutiliser | `AppColors` | — | CSS custom properties | ✅ Via code |

## Assets à finaliser (à produire / rassembler)

| # | Asset | Type | Source cible | Usage | Priorité MVP |
|---|---|---|---|---|---|
| 6 | **Icône d'app launcher (512×512)** | PNG + adaptive icon | `assets-pack/02-app-icon/` | Play Store, mipmaps + adaptive installés dans `app/android/app/src/main/res/` | ✅ Fait |
| 7 | Favicon web | ICO/PNG (16, 32, 64, 256) | `assets-pack/03-favicon/` | Copié dans `web/public/`, déclaré dans `layout.tsx` | ✅ Fait |
| 8 | OG image / social | PNG 1200×630 | `assets-pack/04-social/` | Copié en `web/public/og-image.png`, déclaré en OpenGraph | ✅ Fait |
| 9 | Screenshots app (mobile) | PNG | `assets-pack/05-app-screenshots/` | Copiés dans `web/public/screenshots/` | ✅ Fait |
| 10 | Landing page code | Next.js + TypeScript | Tokens + copy | `web/` (landing buildée) | ✅ Fait |
| 11 | Web fonts | Roboto (self-host ou Google Fonts) | — | Landing + app | Haute |
| 12 | Web icons | SVG / Material Symbols | — | Landing sections | Moyenne |

## Tokens de design retenus (réutilisables web + app)

- Primary : `#0F766E` (light) / `#5EEAD4` (dark)
- Success / Warning / Error / Info : `#15803D` / `#B45309` / `#B91C1C` / `#1D4ED8` (+ containers)
- Background / Surface : `#EEF1F4` / `#FFFFFF` (light) ; `#0F172A` / `#1E293B` (dark)
- Texte : `#14202B` / `#5B6B7A` (light) ; `#E2E8F0` / `#94A3B8` (dark)
- Typo : Roboto, M3 scale (title 17 / body 14–15 / caption 12)
- Shapes : cards 12, fields 10, buttons fully rounded; spacing 4 dp

## Statut global

- Design tokens app : ✅ **finalisé**.
- Logos : ✅ **finalisés** (en repo).
- Icône d'app réelle : ✅ **finalisée** (mipmaps + adaptive dans `app/android/app/src/main/res/`).
- Landing web : ✅ **finalisée** (code + favicon + OG + screenshots). PWA enseignants à construire (T27).
- Assets web restants : favicon, OG image, screenshots, fonts, icons.
