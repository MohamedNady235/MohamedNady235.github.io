# mohamednady235.github.io

Personal site for Mohamed Nady Mousa: a single page with the projects, the
toolkit and the contact details. Hand-written HTML and CSS, a small vanilla
script for the scroll motion, no framework and no build step.

## Files

| File | What it is |
|---|---|
| `index.html` | The page. All content lives here. |
| `styles.css` | All styling: type scale, layout, motion, breakpoints. |
| `script.js` | Scroll progress, sticky header, reveal on scroll, counters, active nav link. |
| `fonts.css` | `@font-face` rules for the three self-hosted typefaces. |
| `fonts/` | Instrument Serif, Inter and JetBrains Mono, Latin subset, woff2. |
| `favicon.svg` | The monogram. |
| `portrait.webp` / `portrait.jpg` | Hero portrait, cropped 4:5 from the wide original and served at 640×800. WebP with a JPEG fallback. |

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Notes

- No external requests: fonts are self-hosted, so the page loads offline.
- Motion is disabled under `prefers-reduced-motion: reduce`.
- Every figure on the page comes from the linked repository's own report.
- The portrait is a plain crop of the supplied photo: no retouching, no background replacement.
