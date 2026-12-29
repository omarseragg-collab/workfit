# Workfit: notes for whoever continues

Installable web app with no build step and no server: a workout log built around a body map. `README.md` explains the features.

## Decisions already made by the owner
- Home shows the body map first. Main aim is building muscle, four gym days, upper/lower.
- Three themes: Dark slate (default), Orbit and Volt, chosen under Me, Theme. Volt is light: off-white page, black blocks, neon lime. Lime vanishes on off-white, so it only sits on black or under black; the black blocks redefine the colour variables locally. Orbit is charcoal, silver and violet from a picture the owner sent, split 60% main, 30% secondary, 10% loud: violet is only for actions, progress and the active tab, and the body map is silver. Forest was removed. Soft glass look: page gradient, see-through cards, thin outlines, light type, slim controls. Avoid anything bulky.
- Updates: `main.js` looks for a new version on every start and every return to the front, and shows a row at the top of each tab until Update is tapped. It is not a toast on purpose: toasts vanish and replace each other.
- The owner uses an iPhone with the app installed. Keep the iPhone block at the end of app.css (date boxes, iOS 26 top blur). Do not change `apple-mobile-web-app-status-bar-style`: it only applies after deleting and re-adding the icon, and that can erase the data.
- Me opens with `js/figure.js`: the body drawing reshaped from `profile.height` and the latest weight (Start, Now, Goal), then Lifted so far and Milestones. It is a sketch, not a health score: no BMI, no judging words, and a goal below a usual adult weight is never drawn or cheered.
- On phones Me is one screen: goals two per row, Fitbit and theme side by side, and Training and Your data open in sheets (`solo` prop).
- On phones Home pairs its boxes below the body map (`.ptiles`): water and this week, then needs work and Fitbit. The part above, down to the body map, is how the owner wants it.
- On phones Progress shows small boxes (`Tiles` in screens.js) that open the full charts in a sheet; the owner finds long scrolling tiring. Wider screens show the full charts on the page.
- The menu is a bottom bar on phones (under 700px) with Log in the middle, a slim side rail on tablets, and a wide side menu from 1000px. The owner found the old phone layout, with a side rail, too dense: keep phone text at 13px or more, cards without outlines, and generous spacing. Its icons are live and draw the owner's own data (`js/navicons.js`). The owner chose the shapes: a bat for Home, a lifter for Me and a plain rounded plus for Log. All of them use the theme's own colours, never plain grey. Other icons are two-tone.
- The app is called Workfit. Its icon is the owner's three-piece blue mark, kept in `js/logo.js`; `node tools/make-icons.cjs` redraws the icon files from it. The first screen is the sign-up (`js/signup.js`): three questions, one at a time, no cards and nothing bulky, weight in kg only and no body figure choice. Each answer locks one piece of the logo into place over a moving faceted background (`js/facets.js`). It makes a profile on the device: no email, no password, no server. There is no log out; the owner asked for it to be removed.
- Football, padel and other sports live in the weekly calendar and totals. They never colour the body map. No match results, scores or win/loss records.
- Home has a water glass (`js/water.js`): plus and minus, eight presses fill it, empty again each day. No visible "Water" title; the owner finds it obvious.
- Hosted on GitHub Pages from `main`, root folder. Training data stays in the browser.
- The repository is public: keep names, emails and other personal details out of code, commits and docs.

## Working on it
- `js/calc.js` and `js/quick.js` are pure and unit tested: `node --test tests/*.mjs`.
- `js/screens.js` holds the four tabs, `js/log.js` the workout screen and log sheets, `js/ui.js` shared controls and the body map, `js/fitbit.js` the Google Health sync, `app.css` all styling and the themes.
- Run `node tools/stamp.mjs` before every commit that changes app files. It refreshes the offline cache version.
- Text sits on a gradient, so automatic contrast tools cannot judge it. Sample the real pixels after changing colours.
- Run locally with `python3 -m http.server`, then add `?demo` for sample data.

## Status
- Live on GitHub Pages. Not yet done: first real Fitbit sync (tested only against a mock of the Google Health API), a check on a real phone.
- Past workouts: `S.active.past` is the normal logger without a clock or rest timer, on a day that can be changed (`beginPast` in `js/log.js`). It compares with the session before that day, and is saved like any other workout. Entry points: Home reminder, missed day in Week, plus on a past day, Log menu.
