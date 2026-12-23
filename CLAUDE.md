# Repmap: notes for whoever continues

Installable web app with no build step and no server: a workout log built around a body map. `README.md` explains the features.

## Decisions already made by the owner
- Home shows the body map first. Main aim is building muscle, four gym days, upper/lower.
- Two themes only: Dark slate (default) and Forest. Soft glass look: page gradient, see-through cards, thin outlines, light type, slim controls. Avoid anything bulky.
- Football, padel and other sports live in the weekly calendar and totals. They never colour the body map. No match results, scores or win/loss records.
- Hosted on GitHub Pages from `main`, root folder. Training data stays in the browser.
- The repository is public: keep names, emails and other personal details out of code, commits and docs.

## Working on it
- `js/calc.js` and `js/quick.js` are pure and unit tested: `node --test tests/*.mjs`.
- `js/screens.js` holds the four tabs, `js/log.js` the workout screen and log sheets, `js/ui.js` shared controls and the body map, `js/fitbit.js` the Google Health sync, `app.css` all styling and both themes.
- Run `node tools/stamp.mjs` before every commit that changes app files. It refreshes the offline cache version.
- Text sits on a gradient, so automatic contrast tools cannot judge it. Sample the real pixels after changing colours.
- Run locally with `python3 -m http.server`, then add `?demo` for sample data.

## Status
- Not yet done: first deploy to GitHub Pages, first real Fitbit sync (tested only against a mock of the Google Health API), a check on a real phone.
