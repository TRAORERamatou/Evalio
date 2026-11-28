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
| 6 | **Icône d'app launcher (512×512)** | PNG vectorielle → PNG + adaptive icon | Logo principal (`designer/Evalio Neon Lime Logo.png`) | Play Store, Android adaptive icon (foreground/background via tokens) | Haute |
| 7 | Favicon web | ICO/PNG (16, 32, 64) | Logo principal | `web/favicon.*` | Haute |
| 8 | OG image / social | PNG 1200×630 | Figma + logo | Partages (Twitter/LinkedIn/Facebook) | Moyenne |
| 9 | Screenshots app (mobile) | PNG (1080×1920 etc.) | Figma | Landing, store, README | Moyenne |
| 10 | Landing page code | HTML/CSS/JS (ou Flutter web) | Tokens + copy | Web / landing | Basse (MVP code OK) |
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
- Icône d'app réelle : ❌ **à finaliser** (template par défaut encore en place).
- Landing web : ❌ **à finaliser** (code + assets).
- Assets web restants : favicon, OG image, screenshots, fonts, icons.
