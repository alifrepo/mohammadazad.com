# Alfuix – Futuristic CSS UI Toolkit with Advanced Clipping

> Alfuix is an open-source (MIT) CSS and SCSS UI toolkit for futuristic, sci-fi and high-density interfaces, designed and built by Mohammad Azad. Corner cuts, notches, hexagons, borders that follow every cut, background patterns and motion, all from classes driven by CSS variables. It sits on top of Bootstrap or Tailwind and needs no JavaScript.

- Web page: https://mohammadazad.com/product/alfuix/
- Official website and docs: https://www.alfuix.com/
- Source: https://github.com/alifrepo/alfuix · npm: https://www.npmjs.com/package/alfuix · jsDelivr: https://www.jsdelivr.com/package/npm/alfuix
- Version: 1.0.14 · License: MIT · Written in: CSS and SCSS
- Works with: Bootstrap or Tailwind, in plain HTML, React, Angular, Vue or Next.js

## Cut corners. Notch edges. On purpose.

| Key fact | Value |
| --- | --- |
| Utility classes | 3,600+ |
| Points per clip shape | 24 |
| Background patterns | 49 (12 patterns in 4 sizes, plus a double grid) |
| JavaScript needed | 0 lines |

The page's hero is one `al-clip-both` panel that morphs through six presets, each one a real class string:

1. **Corner cut:** `al-clip al-corner-all-28`
2. **Top notch:** `al-clip al-corner-all-12 al-t-24 al-extend-t-90`
3. **Twin notch:** `al-clip al-ts-32 al-be-32 al-y-16 al-extend-y-60`
4. **Side ports:** `al-clip al-corner-all-20 al-x-14 al-extend-x-64`
5. **Off-centre notch:** `al-clip al-bs-48 al-t-32 al-extend-t-70 al-center-t-25`
6. **Every edge:** `al-clip al-corner-all-16 al-all-clip`

An x-ray lens over the panel shows the same polygon as a blueprint, with its 24 points numbered. Behind the hero, Alfuix's own primitives (hexagons, triangles, notched panels, diamonds, trapezoids) drift on a canvas; moving the pointer fast slices them, and a click sends out a hexagonal shock wave.

## 01 — The toolkit

Most design systems are built for rounded, minimalist SaaS. Alfuix breaks the mold: every edge can be cut, notched or angled with a class, not a hand-drawn SVG frame.

- **Shapes from classes:** one polygon, moved by CSS variables.
- **Borders follow the cut:** outlines and plates on the same points.
- **Zero JavaScript:** pure CSS and SCSS, no dependencies.

**What it is.** An open-source CSS UI toolkit with advanced clipping and modern utilities, designed for building futuristic, high-density and tactical user interfaces.

**Why I built it.** Most modern design systems are built for standard, minimalist SaaS and dashboards. I wanted to break the mold with a high-performance FUI system optimised for advanced CSS clipping, cyber-security dashboards and sci-fi data tracking.

**How I did it.** As the sole designer and front-end architect, I built a cohesive ecosystem that matches advanced Figma components 1:1 with lightweight, utility-first SCSS and CSS3, for a seamless developer handoff.

### Common headaches, cut out

| The headache | How Alfuix solves it |
| --- | --- |
| "Every clipped component needs its own hand-written clip-path polygon, and it breaks when the box resizes." | **Shapes from classes:** corner, notch and extend utilities all feed one 24-point polygon that scales with its element. |
| "clip-path slices off borders and shadows, so a cut card can't have an outline." | **Borders that follow the cut:** `al-clip-border` and `al-clip-both` redraw the outline and an inner plate on the same polygon. |
| "Sci-fi interfaces usually mean heavy SVG frames, a canvas or a JavaScript UI kit." | **Pure CSS and SCSS:** no JavaScript and no dependencies; it works in plain HTML, React, Angular, Vue or Next.js. |
| "Right-to-left layouts mirror everything except the hand-made shapes." | **RTL-aware:** corner and side utilities flip with `dir="rtl"`, so a top-start cut stays at the start of the line. |
| "Adopting a new design system means throwing out the grid and utilities I already know." | **Extends Bootstrap and Tailwind:** keep their grid, spacing and colours; Alfuix adds shapes, patterns, filters and motion on top. |

On the page, a laser slices each headache card in two and the halves fall away to show the fix: each headache is drawn twice, each copy clipped to one side of a diagonal.

## 02 — Anatomy of a cut

One polygon. Twenty-four points. Every Alfuix shape is the same clip-path polygon; classes only move its points. The page scrolls one box from a plain rectangle to a sci-fi panel, with its points and variables shown live:

1. **The box** (`al-clip`): 24 points, all resting on the edges of the box.
2. **Corners** (`al-ts-32 al-be-32 al-te-12 al-bs-12`): `--al-ts`, `--al-te`, `--al-be` and `--al-bs` slide the two points at each corner inward for a 45° cut. Start and end mirror in right-to-left pages.
3. **Notches** (`al-t-24 al-extend-t-64`): four points on every edge make a notch. `--al-t` sets how deep it bites into the top; `--al-extend-t` sets half its width.
4. **Centre** (`al-center-t-75`): notches sit in the middle of their edge; `--al-center-t` slides one along it, from 0% to 100%.
5. **Every edge** (`al-x-14 al-extend-x-60 al-b-16 al-extend-b-64`): the bottom and both sides have their own notch. `al-x-*` cuts the start and end edges at once, `al-y-*` the top and bottom.
6. **Border & inlay** (`al-clip-both al-border-2 al-inlay-8`): `al-clip-both`'s `::after` draws a border and its `::before` an inner plate, both on the same 24 points.

## 03 — Shape library

A class for every cut. Every tile is the real class string, rendered live, with a copy button. Filter by group:

- **Corners:** cut corners (`al-corner al-corner-all-16`), a diagonal pair (`al-corner al-ts-32 al-be-32`), one corner (`al-corner al-te-48`).
- **Notches:** top notch (`al-clip al-corner-all-8 al-t-clip-x`), button tab (`al-clip al-b-clip-x al-extend-b-35 al-b-6`), side ports (`al-clip al-x-12 al-extend-x-25`), off-centre notch (`al-clip al-t-16 al-extend-t-24 al-center-t-25`), every edge (`al-clip al-all-clip al-corner-all-12`).
- **Polygons:** hexagon (`al-hexa`), pointy hexagon (`al-hexa-alt`), triangle (`al-triangle-up`), trapezoid (`al-trapezoid-t-48 al-trapezoid-w-64px`).
- **Frames:** border that follows (`al-clip-border … al-border-2 al-border-primary-75`), inlay plate (`al-clip-inlay … al-inlay-6 al-inlay-bg-primary-50`), border + inlay (`al-clip-both …`), hex badge (`al-hexa al-hexa-inlay … al-hexa-border …`).

**Surfaces: 49 patterns.** Twelve patterns (checks, cross-dots, diagonal lines, diagonal stripes, dots, grid, horizontal lines, horizontal stripes, triangles, vertical lines, vertical stripes, zigzag) in four sizes (sm, md, lg, xl), plus a double grid, in any theme colour at any strength, for example `al-pattern-zigzag-md al-pattern-info-25`.

## 04 — Playground

Forge your own shape. Sliders for the four corners, the top notch (depth, half width, centre), the bottom notch, the side notches, the frame type (`al-clip`, `al-clip-border`, `al-clip-inlay`, `al-clip-both`), border, inlay and colour, plus presets (Panel, Tab, Ports, Blade) and a random shape. Every slider steps through the values Alfuix ships, so the generated HTML is always real classes, written with shorthands where Alfuix has them (`al-corner-all-*`, `al-y-*`, `al-t-clip-x`). A switch shows the polygon's 24 points over the preview.

## 05 — Motion & states

Shapes that move. Hover, focus and loop effects that ship with the toolkit: glass shine (`al-hover-glass-shine`), glow (`al-hover-glow`), tracing border (`al-hover-fancy-border`), brackets (`al-fancy-border`), border gradient (`al-animate-border-gradient`), rotate on hover (`al-hover-rotate-90`), sound wave (`al-animate-sound-wave`), water wave (`al-animate-water-wave`), ripple (`al-animate-ripple-circle`), grid loader (`al-animate-preloader-grid`) and pattern text (`al-text-pattern`).

**Animate the cut, not the path.** Because Alfuix shapes are driven by variables, you can animate them. Register a variable with `@property` and the browser tweens it like any length, and the polygon follows:

```css
@property --al-ts { syntax: "<length-percentage>"; inherits: true; initial-value: 0px; }
@property --al-t  { syntax: "<length-percentage>"; inherits: true; initial-value: 0px; }

/* on an element with class="al-clip-both" */
.panel { animation: cut 4s ease-in-out infinite alternate; }

@keyframes cut {
  from { --al-ts: 0px;  --al-t: 0px; }
  to   { --al-ts: 32px; --al-t: 18px; }
}
```

Every moving shape on the page (the hero panel, the anatomy box, the playground and the keyframes specimen) is an Alfuix class with registered `--al-*` variables.

## 06 — Install

One stylesheet. No build step needed. Package installs include only the CSS and SCSS, with no documentation or build tools.

```bash
npm install alfuix
# or
yarn add alfuix
```

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/alfuix/dist/css/alfuix.min.css">
```

```scss
// the whole toolkit, or just one module
@import "alfuix/scss/alfuix";
@import "alfuix/scss/alfuix-clip";
```

Four builds in `dist/css`, each also as `.min.css`:

- `alfuix.css`: everything (shapes, utilities, patterns and motion)
- `alfuix-clip.css`: just the clipping shapes
- `alfuix-animation.css`: hover effects and motion
- `alfuix-utilities.css`: spacing, sizing, filters and other utilities

Also: SCSS variables, mixins and tokens; works with Bootstrap or Tailwind; RTL-aware corner utilities; MIT licensed.

## 07 — The maker

One designer. Four corners. I designed and built Alfuix on my own, from the shapes in Figma to the npm releases. On the page, each corner of an Alfuix card is one of the four hats I wore: picking a corner cuts it open (its `--al-*` variable grows, eased by the browser) and shows that role.

**Mohammad Azad** · Senior UI/UX Designer, Product Designer, UI Developer and UI Engineer · 13+ years · 4 roles · 3,600+ classes · 14 npm releases

1. **UI/UX Designer (top start):** I drew the shape language in Figma first: corner cuts, notched panels, hexagon badges and frames that keep their outline. Each one became a class, matched 1:1.
2. **Product Designer (top end):** I decided what Alfuix is, and what it isn't: an extension of Bootstrap and Tailwind rather than a replacement, CSS only with no JavaScript, and four builds so you load only what you use.
3. **UI Developer (bottom end):** I wrote the SCSS: one 24-point polygon driven by variables, 3,600+ utility classes, 49 patterns, and corner utilities that mirror in right-to-left pages.
4. **UI Engineer (bottom start):** I ship it: compiled and minified builds, releases on npm up to v1.0.14, jsDelivr and unpkg links, and the documentation site at alfuix.com.

### Why I built Alfuix

Four chapters, shown on the page as four blades that open one at a time:

1. **Every system looked the same:** most design systems are built for standard, minimalist SaaS and dashboards: rounded corners, soft shadows and the same card everywhere.
2. **Sci-fi UI had no toolkit:** I wanted interfaces for cyber-security dashboards and sci-fi data tracking, with cut corners and notched panels. In plain CSS that meant writing a new clip-path polygon for every component.
3. **Figma and SCSS, 1:1:** as the sole designer and front-end architect, I matched advanced Figma components 1:1 with lightweight, utility-first SCSS and CSS3, so developers get exactly the shapes the designs use.
4. **Free for everyone:** Alfuix is MIT-licensed on npm, jsDelivr and GitHub, and it runs this whole site: the Vault Zero, Mizan and Alif pages are cut with the same classes.

## Links

- Mohammad Azad, portfolio: https://mohammadazad.com/
- LinkedIn: https://www.linkedin.com/in/mohammad-azad
- Dribbble: https://dribbble.com/mohammad-azad
- Behance: https://www.behance.net/iazad
- Contact: iazad@outlook.com
