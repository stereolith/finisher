# Finisher – Darts Kopfrechnen & Checkout-Trainer

A static web app with no build step and no dependencies. Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000   # → http://localhost:8000
```

Over http(s) it can be installed as a PWA and works offline (`sw.js`). Progress is stored in `localStorage` (`finisher.v1`).

## Modes
- **Checkout-Trainer**: multiple choice or route entry (S/D/T pad, or tap the board). Spaced repetition (Leitner boxes) weighted by how useful a score is: scores up to 100 come up most often. After each answer you see the calculation, alternatives, the miss path and a board with the route marked.
- **Kopfrechnen**: triple values, adding up a visit, remaining score, finding the double, 2-dart finishes, misses. Answers use a numpad and are timed; wrong answers come back.
- **Leg-Simulation**: you pick where to aim, the app throws with realistic misses (Anfänger, Fortgeschritten or Profi), and you work out the remaining score yourself after each dart or after each visit.
- **Nachschlagen**: every score from 2 to 170 with the recommended route and all mathematically possible routes.
- **Tipps**: gerade/ungerade, preferred doubles, mental-math tricks, safe routes, the triple table.

## Files
- `js/data.js`: checkout table (recommended routes from dartcoach.de) and tips
- `js/darts.js`: solver (all checkouts), route rating, miss analysis, explanations
- `js/board.js`: SVG dartboard
- `js/store.js`: localStorage
- `js/app.js`: UI
