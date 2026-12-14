# HANDOVER — mohammadazad.com

> For the next person/agent (another Claude account or AI) picking up this project.
> Repo root: `E:\Learning\ma\mohammadazad.com` · Live site: https://mohammadazad.com
> Last updated: 2026-12-14

---

## 0. TL;DR — start here

- **What this is:** a hand-built **static multi-page website** — the portfolio of **Mohammad Azad**, a Dubai-based Senior Product / UI-UX Designer (creator of the open-source **Alfuix** CSS toolkit; products: Vault Zero, Mizan, Alif).
- **No framework / no build step for the HTML.** Pages are plain `.html` you edit directly. Some CSS is compiled from SCSS (you'll see `*.css.map` files) but you normally edit the compiled `.css` directly.
- **Stack:** Bootstrap 5.3 + the **Alfuix** CSS toolkit + vanilla JS + **three.js r0.170** (loaded from the jsDelivr CDN via dynamic `import()`), GSAP + ScrollTrigger on some pages.
- **Preview over HTTP, not `file://`.** Run a static server at the repo root (e.g. `python -m http.server`) and open `http://localhost:8000/…`. Several pages assume root-relative serving (see §2 and §6).
- **It's a git repo** — commit your changes normally. (Historically an E:\ cloud-sync/backup client sometimes reverted files seconds after saving; if an edit "doesn't stick", that's the cause — pause the sync.)

Read next: §2 (conventions you must follow), §3 (shared components), §6 (error pages — most recent work), §9 (what changed), §10 (open TODOs).

---

## 1. Directory map

```
mohammadazad.com/
├─ index.html              Home — tabbed Work / Products / Templates / Labs / Awards
├─ about.html              About — pinned-scroll numbered sections (00–07)
├─ 404.html / 500.html     Custom error pages (three.js particle digits)
├─ disclosure.html         Commercial / governance disclosure
├─ vaultZero-privacy-policy.html
├─ .htaccess               HTTPS, clean URLs, redirects, ErrorDocument
├─ robots.txt  sitemap.xml  llms.txt
├─ assets/
│  ├─ img/                 logos, OG image, resume PDF, photos
│  ├─ certificate/         award logos / certificates
│  └─ dist/
│     ├─ css/              style.css, about.css, workCards.css, awards.css,
│     │                    side-nav.css, context-nav.css, error-pages.css,
│     │                    light-theme.css, light-pages.css, alfuix/alfuix.min.css,
│     │                    bootstrap/bootstrap.css + bootstrap-icons.css (+ fonts/)
│     ├─ js/               (see §3 + §4)
│     └─ plugins/          animate.style, bootstrap bundle, …
├─ portfolio/  product/  templates/   Case-study subfolders (each with its own index.html)
├─ labs/                   burj-al-arab, ocean-run (3D WebGL case studies)
└─ project/                DEV SOURCE (scss, design .md notes) — not meant for production
```

> `project/` is a parallel source tree (SCSS, build bits, design docs). The published labs live in `labs/`. Don't deploy `project/`.

---

## 2. Design system & conventions — **follow these**

**Theme / tokens**
- Dark navy background (`#030d1f` family). Primary accent = **green** `rgb(89, 255, 192)` via `--bs-primary` / `--bs-primary-rgb`. The 500 error page uses an **amber** accent.
- Fonts: **Jura** for eyebrows/mono (`al-ff-jura` / `al-ff-Jura`); Bootstrap body font elsewhere.
- Light/dark theme toggle: sets `data-theme="light"` on `<html>`, persisted in `sessionStorage["ma-theme"]`; light styles live in `light-theme.css` / `light-pages.css`. Every page has a tiny FOUC script in `<head>` that applies the saved theme before paint.

**Alfuix toolkit (the house CSS library)**
- `al-corner` = cut/chamfered corners via `clip-path`. Corner **sizes** come from utilities like `al-corner-all-12`, `al-ts-16`, `al-te-32`, `al-be-16`, …
- `al-border` = a border **ring** drawn on `::after`, colored by `--al-border-bg` (e.g. `al-border-1`, `al-border-2`, `al-border-primary-25`).
- `al-clip` buttons (`al-clip al-b-clip-x al-extend-b-35 al-b-6`) = the notched hero buttons (with corner-bracket `<span>`s + a bottom `al-trapezoid` tab). See index.html hero for the canonical markup.
- `al-hexa` = hexagon icon chips (used in header, side-nav, context menu).
- Also: `al-backdrop-blur-*`, `al-pattern-grid-double`, `al-fs-*` (font sizes), `al-w-*` / `al-size-*`.

**⚠️ CRITICAL GOTCHAS (these bit us — don't repeat them):**
1. **`<html lang="en" dir="ltr">` is required on every page.** Alfuix's corner-size utilities (`al-te-32`, `al-ts-16`, `al-corner-all-N`, …) are scoped to `html[dir=ltr]` (for RTL mirroring). Without `dir="ltr"`, `--al-te`/`--al-be` stay `0` and all cut corners render **square**.
2. **Animated conic borders freeze at non-100% browser zoom.** The `@property --al-border-angle` + `be-bg-spin` technique stops repainting when the page is zoomed in Chromium. For borders that must keep animating at every zoom, use a **`background-position` sweep** or **`transform`-based** animation instead (see `card-hover-border` / `tab-glow`).
3. **Pages served from arbitrary URLs must use relative asset paths.** The error pages (served by `ErrorDocument` under deep URLs like `/portfolio/x/`) use **relative** `assets/...` paths plus an **http-only** `<base href="/">` injected by a tiny inline script, so styling works both on `file://` (double-click preview) and when the error fires on a deep path. Don't switch them to root-absolute `/assets/...` (breaks `file://`) or plain relative without the base (breaks deep-URL 404s).

**Per-page CSS load order (typical):** animate.min.css → bootstrap.css → alfuix.min.css → style.css → bootstrap-icons.css → (page css e.g. about.css/workCards.css) → side-nav.css → context-nav.css → light-theme.css → (page-specific e.g. error-pages.css).

**Always:** respect `prefers-reduced-motion`; keep three.js / canvas effects behind graceful fallbacks; keep the SEO/AI meta + JSON-LD block (see §5).

---

## 3. Shared components (drop-in on any page)

- **Header** — logo + Jura name, plus `al-hexa` icon chips (About, theme toggle, Résumé). Tooltips need `data-bs-toggle="tooltip" data-bs-placement="bottom"` on the chip **and** an init call: `document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => new bootstrap.Tooltip(el))` (requires the Bootstrap bundle JS). On the home page `main.js` does this init.
- **`side-nav.js` + `side-nav.css`** — left-edge collapsible drawer; builds an 8-item menu (Home, About me, Work, Products, Templates, Labs, Awards, Get In Touch) itself. Links + the "current" highlight are derived from the script's own `src` path and `location.pathname`. Just include both files (`side-nav.js` with `defer`).
- **`context-nav.js` + `context-nav.css`** — replaces right-click with a themed "Quick actions" card (Home, Work, About, Get in touch, Résumé). Note: it intentionally falls back to the native menu when the target is `canvas / input / textarea / media` — fine because full-page canvases here are `pointer-events:none`.
- **`particle-cursor.js`** — hex particle cursor trail following the pointer (themed to `--bs-primary`). Self-contained; only runs on `(pointer: fine)` + motion-allowed.
- **`theme.js` + `theme-switch.js`** — the light/dark toggle and the sun/moon theme popup.

---

## 4. Page-by-page JS

- **index.html** (home): `work-fields.js` + `work-cards.js` (the live animated case-study card banners; each card carries its own accent via `--wk-accent`), `card-hover-border.js` (per-card hover border in the card's own accent — uses a background-position sweep so it survives zoom; also lights the card under the cursor during scroll), `tab-glow.js` (continuous light beam around the tab panel, rebuilds on zoom), `awards-fx.js`, `award-portrait-data.js`, `award-fields.js` (three.js award hologram + fields), plus the hero role "typer". Background particles: `particles.js`. Tooltips: `main.js`.
- **about.html**: `about.js` (pinned-scroll "stage" with per-panel parallax on wide screens; sections 00–07), `philosophy-fields.js` (per-card particle fields behind the Philosophy cards: clarity/grid/code), count-up stat cards, `award-fields.js`.
- **404.html / 500.html**: `error-field.js` (three.js particle "404"/"500" that assembles, drifts, repels from cursor, glitches; static fallback if WebGL/reduced-motion) + `error-pages.css`. See §6.
- **labs/burj-al-arab/**, **labs/ocean-run/**: large standalone three.js WebGL experiences (their own JS/CSS trees).

---

## 5. Config & SEO/AI

- **.htaccess**: forces HTTPS; clean URLs (redirects `/…/index.html` → `/…/`); legacy `vaultZero*` redirects; **`ErrorDocument` 404/403 → `/404.html`, 500/502/503 → `/500.html`**; a leftover **WordPress** rewrite block (`RewriteRule . /index.php`). The WP block is harmless on a pure-static host (missing `index.php` → 404 → our ErrorDocument). ⚠️ If a real `index.php`/WordPress is ever present it would intercept 404s — verify on live.
- **robots.txt**: `Allow: /`; disallows drafts + `/404.html` + `/500.html`; points to sitemap.
- **sitemap.xml**, **llms.txt** (an LLM-readable site summary — keep it in sync when pages/sections change).
- **SEO/AI meta pattern — keep on every page**: `<title>`, `description`, `canonical`, `robots`, `ai-summary` / `ai-intent` / `ai-brand`, full Open Graph + Twitter card tags, `<link rel="alternate" type="text/plain" href="…/llms.txt">`, and a JSON-LD `@graph` (`WebSite` + `Person` [`#person`] + `WebPage`, plus `BreadcrumbList` on sub-pages). Error pages use the same set but `robots: noindex, follow`.

---

## 6. Error pages (404 / 500) — most recent build, read before touching

- Immersive, theme-matched: real header (About / theme / Résumé chips — **no Home chip**), bg grid, side-nav + context-nav, footer.
- Hero = **three.js particle digits** (`error-field.js`): samples the "404"/"500" glyphs into a point cloud (green for 404, amber for 500), assembles on load, drifts/breathes, **repels from the cursor**, occasional glitch; graceful static-number fallback.
- Body CTAs use the **Alfuix clip-button** style (same as index hero).
- **Paths:** relative `assets/...` + the http-only `<base href="/">` injection (see §2 gotcha #3). **`<html … dir="ltr">`** present (gotcha #1). Tooltips initialized inline. `particle-cursor.js` included.
- Wired up in `.htaccess` (ErrorDocument) and `robots.txt` (disallow); pages are `noindex`.

---

## 7. How to work, preview, deploy

- **Edit** the `.html` / `.css` / `.js` directly in the repo. Match existing Alfuix classes and the conventions in §2.
- **Preview:** `cd` to the repo root and run `python -m http.server 8000`, then open `http://localhost:8000/404.html` (etc.). Avoid `file://` for anything that uses the `<base>` trick or root-absolute behavior.
- **Commit** via git as usual (this is a git repo; respect `.gitignore`).
- **Deploy:** upload the repo contents (except `project/` and dev-only files) to the Apache docroot for mohammadazad.com. `.htaccess` ships with it.

---

## 8. Open TODOs / suggestions for the next agent

1. **Verify the custom 404 actually serves on live** (hit `mohammadazad.com/does-not-exist`). If WordPress/`index.php` intercepts, adjust the `.htaccess` WP block.
2. **Audit every page for `<html lang="en" dir="ltr">`** — any page missing `dir="ltr"` will have square Alfuix corners (e.g. `disclosure.html` was missing it).
3. Consider pointing production pages at **minified** assets (`*.min.css` / bundle JS) for performance.
4. Keep **`llms.txt` + `sitemap.xml`** updated when pages or About sections change.
5. If any animated border looks frozen when the user zooms, convert it off `@property` conic to transform/background-position (gotcha #2).
6. Confirm the three.js CDN import has a fallback everywhere it's used (error pages already do).

---

## 9. Recent change log (what was done lately)

- **Error pages:** built `404.html` + `500.html` with the three.js particle engine, Alfuix clip buttons, shared side-nav + context-nav, header tooltips, particle cursor, full SEO/AI meta + JSON-LD, and `.htaccess` `ErrorDocument` + robots entries. Fixed: `file://` vs deep-URL paths (relative + http-only `<base>`), square corners (added `dir="ltr"`), removed the header Home chip.
- **Home:** per-card hover animated border in each card's own accent (`card-hover-border.js` + `workCards.css`) that also lights the hovered card during scroll and survives browser zoom; `tab-glow.js` panel beam made continuous and zoom-robust.
- **About:** removed the "Approach" section and renumbered the nav/sections; rebuilt the Philosophy cards with per-card particle fields (`philosophy-fields.js`); updated intro copy; added count-up stat cards; removed the old header stat cards.
- **Assets:** GOTD award logo background removed (transparent PNG).

---

_Questions a fresh agent usually has: "Where's the CSS system?" → Alfuix (`assets/dist/css/alfuix/alfuix.min.css`) + per-page CSS. "Why are my cut corners square?" → missing `dir="ltr"` (§2#1). "Why did my border stop animating on zoom?" → `@property` conic freeze (§2#2). "Why does the 404 look unstyled when I double-click it?" → `file://` + root paths; serve over HTTP (§2#3, §7)._
