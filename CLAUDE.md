# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static HTML website for **Niani Senteurs**, an African luxury body care brand. The entire site lives in a single `index.html` file — CSS in a `<style>` block, JavaScript in a `<script>` block at the bottom. No build tools, no framework, no package manager.

## Development

**Preview locally:**
```bash
python -m http.server 8080
# Then open http://localhost:8080
```

There are no build, lint, or test commands — edits to `index.html` are live immediately on browser refresh.

## Architecture

All code is in `index.html`:
- **`<style>`** — All CSS using custom properties defined in `:root`
- **`<body>`** — Page sections in order: nav → hero → marque banner → histoire → collection → fragrances → coffret → contact → footer → WhatsApp float button
- **`<script>`** — Vanilla JS: mobile hamburger menu, sticky nav, Intersection Observer scroll-reveal animations

Static assets (images) are in `/assets/`.

## Design System

Two visual registers — **gamme jour** (day range) and **gamme nuit** (night range) — must be visually distinct. A visitor should immediately identify which range they're looking at.

CSS variables defined in `:root` — always use these, never hardcode:

| Variable | Value | Usage |
|---|---|---|
| `--terracotta` / `--color-primary` | `#8B4513` | Gamme jour primary |
| `--or` / `--color-accent` | `#C9A84C` | Gold accent (both ranges) |
| `--creme` / `--color-background` | `#FAF5EC` | Background |
| `--noir` / `--color-night` | `#1A1A1A` | Gamme nuit primary |
| `--color-text` | `#3D2010` | Dark brown body text |
| `--color-light` | `#F5E6C0` | Light gold |

Button conventions:
- `.btn-primary` — terracotta bg + gold text/border; hover inverts (gold bg + terracotta text)
- `.btn-night` — noir bg + gold text/border (gamme nuit only)
- Buttons always use `letter-spacing: 0.1em; text-transform: uppercase`

`.badge-limited` — gold bg + noir text, used exclusively on **Sahel Doré** (édition limitée).

Typography: `Georgia` (headings/titles), `Arial` (body text). Heading color: `#8B4513`.

**Responsive breakpoints:** `1000px`, `768px`, `480px`. Mobile-first — the site must be perfect on iPhone before desktop.

## Products & Pricing

Three fragrance lines, each available as **Crème Corps 230ml** and **Brume Parfumée 236ml**:

| Line | Range | Fragrance | Notes |
|---|---|---|---|
| Peau de Reine | Jour (terracotta) | Musc Tahara | Powdery, soft, intimate ritual |
| Sahel Doré | Jour (terracotta) | Floral Oriental | Rose/jasmine/orchid — **édition limitée** |
| Niani Noir | Nuit (noir) | Oud Fumé / Bakhour | Woody, smoky, deep |

**Coffret Rituel du Soir** = 1 crème 230ml + 1 brume 236ml (same fragrance), in a rigid magnetic box (terracotta for jour, noir for Niani Noir).

Pricing (all three formats must be shown: FCFA / EUR / CAD / USD):
- Crème 230ml: 15 000 FCFA / 23€ / 33 CAD / 25 USD
- Brume 236ml: 12 000 FCFA / 18€ / 26 CAD / 20 USD
- Coffret: 30 000 FCFA / 46€ / 66 CAD / 50 USD

## Content & Language

- Site content is primarily **French**, secondary **English**
- Slogans: FR — *Rituels de femmes, réinventés* / EN — *Skin. Scent. Ritual.*
- Contact: sirasarr@nianisenteurs.com / Instagram @nianisenteurs

## Shopify Roadmap

Target site: **nianisenteurs.com** — Shopify theme Dawn or Sense (free).

Planned page structure:
```
/ (Accueil) → /pages/notre-histoire → /collections/la-collection
→ /collections/coffrets → /pages/nos-fragrances → /pages/a-propos → /pages/contact
```

Delivery zones: Dakar (24h, free over 30 000 FCFA), Sénégal régions (48-72h, 2 500 FCFA), France/Canada/USA/Europe (7-14 days, calculated).

Payment methods: Wave, Orange Money, Stripe (card), cash on delivery (Dakar only).

SEO title: `Niani Senteurs — Soins Corps Premium Africains | Rituels de femmes, réinventés`
