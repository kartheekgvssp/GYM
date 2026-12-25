# AuraFit

Scan the equipment at your gym to see what you can do on it and which muscles it works, then log your workouts and follow your progress week by week.

It runs on Cloudflare's free plan: one Worker serves the app and its API, and a D1 database holds accounts and workout logs. Photo scans go to Google's Gemini API and are not stored by AuraFit.

## Run it on your computer

```sh
bun install
cp .dev.vars.example .dev.vars   # add a Gemini key here to use the scanner
bun run dev                      # http://localhost:8787
```

`bun run test` runs the tests and `bun run lint` checks the types.

## Put it online

```sh
bun install
npx wrangler login
bun run deploy                          # updates the database tables, then the app
npx wrangler secret put GEMINI_API_KEY  # only needed once
```

The short address, https://myaurafit.pages.dev, is a small Pages project in `short/` that passes everything to the Worker. App updates don't need it to be published again. To publish it, copy the `short` folder outside this one first, because Wrangler otherwise picks up this folder's settings. Then run `npx wrangler pages deploy --branch main` in the copy.

Get a free Gemini key at https://aistudio.google.com/apikey. On the free tier, Google may use the photos to improve its products. Without a key, the app works and the scanner offers its built-in equipment list.

## Where things are

- `src/`: the app (React). `src/data/library.ts` is the built-in equipment and exercise list.
- `src/shared.ts`: types and checks used by both the app and the server.
- `worker/`: the API, sign-in and scanner.
- `src/lib/body.ts`: how workouts change the body on Home. `src/figure/` draws it.
- `src/data/demos.ts`: which exercises have a moving demo.
- `migrations/`: the database tables.
- `tools/figure/`: how the demos and the body were made, and how to add a demo.

## Good to know

- Workouts are saved on the phone first and uploaded when there is a connection.
- Passwords are stretched on the device and hashed again on the server, so the password itself is never sent or stored.
- The body on Home follows the workout log. It starts to shrink after 4 days without a workout, and one muscle after 10 days. It is not a measure of anyone's real body.
- There is no password reset yet.
