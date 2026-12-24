# Dhalan (ढलान)

A site register for construction in Nepal: a landing page (`index.html`) and a working register (`app.html`).
Plain HTML, CSS and JavaScript, with no build step and no server code.

    python3 -m http.server 8000   # run inside this folder, then open http://localhost:8000

- Data lives in the browser's `localStorage`. There are no accounts and no sync between devices.
- `js/common.js` holds the Bikram Sambat calendar for 2080–2090 BS. Extend `LEN` before 2091.
- The site on the landing page and the "sample site" are made-up examples.
- Font: Anek Devanagari and Latin, SIL Open Font License (`fonts/OFL.txt`).
- Works offline once opened over HTTPS. Raise `CACHE` in `sw.js` when the file list changes.
