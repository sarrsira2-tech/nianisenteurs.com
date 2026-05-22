# CLAUDE.md — Niani Senteurs

## Project overview

**Niani Senteurs** is a pre-launch landing page for a premium African body-care brand based in Dakar, Senegal, founded by Sira Tiati Sarr (Niani Production Services SARL). The current site is a single-page marketing/waitlist site. The roadmap includes migrating to a Shopify e-commerce store.

- **Live URL**: https://nianisenteurs.com
- **Hosting**: GitHub Pages (CNAME → `nianisenteurs.com`, `.nojekyll` present)
- **Contact**: sirasarr@nianisenteurs.com | Instagram: @nianisenteurs

---

## Tech stack

| Layer | Technology |
|---|---|
| Markup | Plain HTML5 (`index.html`) — single file, no build step |
| Styling | Inline `<style>` block inside `index.html` — no external CSS file |
| Scripting | Vanilla JS in a `<script>` block at bottom of `index.html` |
| Form backend | Formspree (`https://formspree.io/f/mgordplj`) |
| Deployment | GitHub Pages |
| Future | Shopify (Dawn or Sense theme) |

There is no package manager, no bundler, no CI pipeline. All code lives in `index.html`.

---

## Repository structure

```
nianisenteurs.com/
├── index.html                  # Entire site — HTML + CSS + JS in one file
├── assets/                     # All images used by the site
│   ├── Hero.png                # Hero section background
│   ├── essence-lifestyle.jpg   # #pourquoi section background
│   ├── produits-packshot.png   # Collection packshot (all 3 products)
│   ├── cremes-packshot.jpg     # Cream product packshot
│   ├── coffret-premium.png     # Coffret section image
│   ├── packshot-brume-isole.jpg # Niani Noir card background
│   ├── rituel-creme.png        # Rituel section image
│   ├── sira-fondatrice.jpg     # Founder portrait
│   ├── logo-terracotta.jpg     # Logo on light backgrounds
│   ├── logo-dark.png           # Logo on dark backgrounds
│   └── ...                     # Additional ChatGPT-generated variants
├── sitemap.xml                 # Single-URL sitemap
├── robots.txt                  # Allow all, references sitemap
├── CNAME                       # nianisenteurs.com
├── .nojekyll                   # Disables GitHub Pages Jekyll processing
└── BRIEF_CLAUDE_CODE_1.md.txt  # Original project brief (reference doc)
```

---

## Brand identity

### Color palette (CSS custom properties)

```css
:root {
  --terracotta:      #8B4513;  /* Primary — Day range */
  --terracotta-dark: #6B3410;
  --or:              #C9A84C;  /* Accent gold — both ranges */
  --or-light:        #D4B96A;
  --creme:           #FAF5EC;  /* Background — Day range */
  --creme-dark:      #F0E8D8;
  --noir:            #1A1A1A;  /* Background — Night range */
  --texte:           #3A2A1A;
  --texte-clair:     #7A6A5A;
}
```

**Rule**: Day range → terracotta + gold; Night range → noir + gold. Never mix backgrounds across ranges.

### Typography

- **Headings** (`h1`, `h2`, `h3`, brand name): `Georgia, serif`
- **Body, labels, UI elements**: `Arial, Helvetica, sans-serif`
- Eyebrow labels: `0.64rem`, `letter-spacing: 0.38em`, uppercase, gold color

### Visual language

- Minimal, premium, no clutter
- Gold `—` or `✦` as decorative separators/list bullets
- Italic serif for emotional emphasis
- Fine 1px gold borders for frames and dividers
- `letter-spacing` used heavily for an editorial feel

---

## Product catalog

### Day range — terracotta mat packaging, gold caps

| # | Name | Fragrance | Notes |
|---|---|---|---|
| 01 | **Peau de Reine** | Musc Tahara | Clean, powdery, intimate |
| 03 | **Sahel Doré** | Floral Oriental (rose, jasmin, orchidée) | Limited edition — test demand |

### Night range — black mat packaging, gold caps

| # | Name | Fragrance | Notes |
|---|---|---|---|
| 02 | **Niani Noir** | Oud fumé / Bakhour | Deep, smoky, resinous |

### Products

- Crème Corps 230ml — 15 000 FCFA / 23€ / 33 CAD / 25 USD
- Brume Parfumée 236ml — 12 000 FCFA / 18€ / 26 CAD / 20 USD
- Coffret Rituel du Soir (Crème + Brume, same fragrance) — 30 000 FCFA / 46€ / 66 CAD / 50 USD

---

## Page sections (in DOM order)

1. **`<nav>`** — Fixed top bar. Transparent on hero, switches to cream+shadow on scroll (`.scrolled` class toggled by JS at 60px scroll). Collapses to hamburger at 960px.
2. **`#hero`** — Full-viewport hero with Ken Burns scale effect on background image. Animated in with staggered `fadeUp` keyframes.
3. **`#collection`** — Product packshots + CTA to private list.
4. **`#sensorielle`** — Copy-only poetic section. Terracotta gradient background.
5. **`#coffret`** — Founder's gift set. Dark section (#noir background), split layout.
6. **`#univers`** — Three product cards (Peau de Reine, Niani Noir, Sahel Doré). Terracotta-dark background.
7. **`#rituel`** — Split layout: image left, ingredients + copy right.
8. **`#histoire`** — Founder story. Cream background, two-column grid.
9. **`#liste`** — Waitlist signup form (Formspree). Primary CTA of the page.
10. **`<footer>`** — Dark footer with brand, navigation, and contact info.

---

## JavaScript behaviour

All JS is inline at the bottom of `index.html`:

```js
// Nav scroll state
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// Hero Ken Burns (scale(1.04) → scale(1) on load)
window.addEventListener('load', () => heroBg.classList.add('loaded'));

// Mobile menu — openMenu() / closeMenu() on hamburger / close button
// Locks body scroll when open

// Scroll reveal — IntersectionObserver on .reveal / .reveal-left / .reveal-right
// threshold: 0.1, rootMargin: '0px 0px -40px 0px'
// Once visible, adds .visible class and stops observing

// Smooth scroll — all internal anchor links use scrollIntoView({ behavior: 'smooth' })

// Formspree submit — fetch POST to https://formspree.io/f/mgordplj
// Swaps form for #form-confirm on success, shows error on btn on failure
```

---

## Animation system

Three reveal classes animate elements on scroll:

| Class | Initial state | Visible state |
|---|---|---|
| `.reveal` | `opacity:0; translateY(36px)` | `opacity:1; translateY(0)` |
| `.reveal-left` | `opacity:0; translateX(-36px)` | `opacity:1; translateX(0)` |
| `.reveal-right` | `opacity:0; translateX(36px)` | `opacity:1; translateX(0)` |

Hero elements use CSS `@keyframes fadeUp` with staggered `animation-delay` (no JS needed).

---

## Responsive breakpoints

| Breakpoint | Changes |
|---|---|
| `≤ 960px` | Nav links hidden → hamburger; hero padding reduced; histoire, coffret, rituel switch from 2-col grid to 1-col |
| `≤ 768px` | #pourquoi section adjustments |
| `≤ 600px` | Hero title smaller; hero CTA stacks vertically; launch badge hidden; triade stacks |

**Mobile-first principle**: always verify changes on small screens first.

---

## Development workflow

### Making changes

There is no build step. Edit `index.html` directly and open it in a browser to preview.

```bash
# Preview locally
open index.html           # macOS
xdg-open index.html       # Linux

# Or serve locally to avoid CORS issues with assets
python3 -m http.server 8080
```

### Git conventions

Commits on this repo are in French, describing the UI section or UX change made:

```
5 corrections UX ciblées — sans changement de structure
Réorganisation stratégique des sections — parcours Voir > Désirer > Comprendre > S'inscrire
Add .nojekyll to disable Jekyll on GitHub Pages
```

Keep commit messages concise. French for content/design changes; English acceptable for technical changes.

### Deployment

Push to `main` → GitHub Pages auto-deploys. No CI step. Changes are live within ~60 seconds.

```bash
git add index.html
git commit -m "Description of change"
git push origin main
```

---

## Form integration

The waitlist form POSTs to Formspree. To change the endpoint:

```html
<!-- In index.html, inside the Formspree fetch() call -->
const res = await fetch('https://formspree.io/f/mgordplj', { ... })
```

Fields collected: `prenom` (required), `email` (required), `whatsapp` (optional).
Submissions arrive at sirasarr@nianisenteurs.com.

---

## SEO configuration

- **`<title>`**: `Niani Senteurs — Soins Corps Premium Africains | Rituels de femmes, réinventés`
- **Meta description**: Set in `<head>`, French, references thiouraye and founding collection
- **Open Graph**: Full tags including image (`assets/essence-lifestyle.jpg`, 1200×630)
- **Twitter Card**: `summary_large_image`
- **Canonical**: `https://nianisenteurs.com/`
- **sitemap.xml**: Single URL, `changefreq: weekly`, `priority: 1.0`
- **robots.txt**: Allow all crawlers

Target keywords: `soins corps Dakar`, `crème corps sénégalaise`, `brume parfumée africaine`, `oud musc corps`, `marque cosmétique Sénégal`, `musc tahara`, `thiouraye moderne`

---

## Future: Shopify migration

The `BRIEF_CLAUDE_CODE_1.md.txt` describes the full Shopify roadmap:

- **Theme**: Dawn or Sense (free)
- **Languages**: French (primary), English (secondary)
- **Delivery zones**: Dakar (free ≥30k FCFA), Sénégal regions, France, Canada, USA, Europe
- **Payment methods**: Wave, Orange Money, Stripe (card), cash on delivery (Dakar only)
- **Currencies**: FCFA (primary), EUR, CAD, USD
- **Features to add**: floating WhatsApp button, currency selector in header, collection filter by fragrance, "Édition Limitée" badge on Sahel Doré

Planned Shopify page structure:
```
/ (Accueil)
/pages/notre-histoire
/collections/la-collection
/collections/coffrets
/pages/nos-fragrances
/pages/a-propos
/pages/contact
```

---

## Key constraints

- **No framework, no bundler** — keep it vanilla HTML/CSS/JS
- **All CSS is inline** in the `<style>` block inside `index.html` — do not create separate `.css` files unless refactoring to multi-file is explicitly requested
- **Image performance matters** — connections in Dakar can be slow; use `loading="lazy"` on all images below the fold, keep file sizes reasonable
- **No font imports** — Georgia and Arial are system fonts; do not add Google Fonts or external font CDN calls without discussion
- **Brand coherence is non-negotiable** — Day range = terracotta/gold; Night range = noir/gold; no exceptions
- **Language is French** — all visible copy must remain in French unless explicitly asked for an English version
- **Legal entity**: Niani Production Services SARL — NINEA: 010245977, RCCM: SN.DKR.2023.B.18695, Cité Castors Asecna n°68-B, Ouakam, Dakar, Sénégal
