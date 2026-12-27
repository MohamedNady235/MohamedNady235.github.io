# mohamednady235.github.io

Personal site for Mohamed Nady Mousa: the projects, the toolkit and the contact
details, in English and in Arabic. Hand-written HTML and CSS, a small vanilla
script for the scroll motion, no framework and no build step.

## Files

| Path | What it is |
|---|---|
| `index.html` | The English page: hero, the case studies, the toolkit, certificates, experience and contact. |
| `styles.css` | All styling for the English page: type scale, layout, motion, breakpoints. |
| `script.js` | Scroll progress, sticky header, reveal on scroll, counters, active nav link, and the flat 2D point field behind the hero. |
| `hero3d.js` | The WebGL hero: contour lines receding into the distance with a drift of points above them. Loads three.js lazily, pauses off screen, and leaves the 2D field in place when WebGL is unavailable. |
| `three.module.min.js` | three.js r169, self-hosted so the page still makes no external requests. Loaded by `hero3d.js` only, and only when the hero is in view. |
| `ar/` | The Arabic version: `ar/index.html` with its own stylesheet (`ar/ar.css`) and RTL layout. |
| `work/` | One case-study page per project: Portuguese student performance, Adidas sales, Online Retail II, pharmacy database, water jug solver. |
| `ar/work/` | The same case studies in Arabic. |
| `certs/` | The certificate images shown in the certificates section. |
| `photos/` | Photos used in the volunteering section, with 640px versions for small screens. |
| `og/` | Social preview images, one per language. |
| `fig-*.jpg` | The figures used on the case-study cards. |
| `fonts.css`, `fonts/` | `@font-face` rules and the three self-hosted typefaces: Instrument Serif, Inter and JetBrains Mono, Latin subset, woff2. |
| `favicon.svg` | The monogram. |
| `portrait.webp` / `portrait.jpg` | Hero portrait, cropped 4:5 from the wide original and served at 640×800. WebP with a JPEG fallback. |
| `robots.txt`, `sitemap.xml` | Crawler files for the public site. |

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

The Arabic page lives at `/ar/`.

## Notes

- No external requests: fonts and three.js are self-hosted, so the page loads offline.
- Motion is disabled under `prefers-reduced-motion: reduce`. The 3D hero renders a
  single still frame in that case, and falls back to the flat 2D field when WebGL
  is unavailable.
- Every figure on the page comes from the linked repository's own report.
- The English page and the Arabic pages carry the same numbers; only the language and the layout direction change.
- The portrait is a plain crop of the supplied photo: no retouching, no background replacement.
