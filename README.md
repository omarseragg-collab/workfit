# Workfit

A workout log built around a body map. Log your sets and watch each muscle fill in as it reaches its weekly target. Football, padel and other sports share the same weekly calendar.

- **Home**: front and back body map, what is next, the muscles that need work, and your week. Type a line such as `padel 90 min` or `bench 3x8 at 60` to log it. A missed gym day can be moved to today. A glass of water fills as you count eight glasses a day.
- **Week**: gym routines and sports in one calendar. Move, skip or repeat any session. Shows whether the full plan covers every muscle.
- **Workout**: last session's numbers are filled in, with a suggested next step, a rest timer and record alerts.
- **Progress**: training time, strength, muscle balance, body weight and Fitbit trends.
- **Me**: goals, themes, units, Fitbit, backups.

It is an installable web app with no server and no build step. Training data stays in the browser it was entered in.

## Run it

```
python3 -m http.server 8000
node --test tests/*.mjs
```

Add `?demo` to the address to look around with sample data.

## Release

GitHub Pages serves the `main` branch from the root folder. Run `node tools/stamp.mjs` before each commit that changes app files. It refreshes the offline cache version, and open copies of the app then offer an update.

## Fitbit

The app reads Fitbit data from the Google Health API, which replaced the Fitbit Web API. Each person uses their own Google Cloud OAuth client. The steps are in the app under **Me, Fitbit, Set up Fitbit**. Access is read-only, the token lasts one hour, and it is kept only in the open tab.

## How coverage works

A working set counts as one for each main muscle and one half for each helping muscle. Warm-ups do not count. The standard targets are about 10 sets a week for large muscles and fewer for small ones. They can be changed per muscle or all at once in Goals.

Energy and one-rep-max figures are estimates. This is a training log, not medical advice.
