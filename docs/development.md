# Developing Sho Delaem

[Project overview](../README.md) · [Change history](../CHANGELOG.md) · [Russian operations guide](../PLANNER.md)

## Local preview

Use a disposable copy so the browser cannot load the repository's live Firebase and Telegram login settings. The commands below use a POSIX shell and Python 3. Run them from the repository root.

```sh
(
  set -eu
  preview=$(mktemp -d)
  cp -R planner planner.html plans.html privacy.html terms.html "$preview/"
  printf '%s\n' 'window.firebaseConfig = null' > "$preview/firebase-config.js"
  printf '%s\n' 'window.telegramLoginUrl = ""' > "$preview/telegram-config.js"
  python3 -m http.server 8000 --bind 127.0.0.1 --directory "$preview"
)
```

Open [the local planner](http://127.0.0.1:8000/planner.html) in a fresh browser profile. Review the terms before continuing. Use fictional entries. The page can still request the Telegram SDK and public exchange rates. Stop the server with Ctrl+C. Local browser data can persist across server restarts on the same origin.

To check the calendar, create a 3-on/3-off rotation starting on a Wednesday. Check that the first three working days run through Friday, then record a shift on Wednesday. Switch between week and month views and check that the recorded shift contributes to hours worked only once.

## Where to make changes

| Area | Start here | Check with |
| --- | --- | --- |
| First launch and consent | [entry.js](../planner/entry.js), [rights.js](../planner/rights.js) | `node tests/ui.cjs --rights` |
| Week and month navigation | [calendar.js](../planner/calendar.js) | `node --test tests/week.test.mjs` |
| Rotations and absences | [rotations.js](../planner/rotations.js) | `node --test tests/rotations.test.mjs` |
| Earnings and repeating bills | [finance.js](../planner/finance.js), [recurrence.js](../planner/recurrence.js) | `node --test tests/finance.test.mjs tests/recurrence.test.mjs` |
| Task snapshots | [plan-link.js](../planner/plan-link.js), [reader.js](../planner/reader.js) | `node --test tests/share.test.mjs` |
| Record validation and sync | [storage.js](../planner/storage.js), [app.js](../planner/app.js) | `node --test tests/storage.test.mjs` |
| Translations and layout | [i18n.js](../planner/i18n.js), [styles.css](../planner/styles.css) | `node tests/ui.cjs --budget` |

Keep monetary amounts in minor currency units. When splitting an overnight shift, assign any rounding remainder to the second day. A planned shift must not count as logged work. A task link must contain only the selected public fields.

## Test suites

Use Node.js 24. The unit tests run without installing dependencies.

```sh
node --test tests/*.test.mjs
```

For browser checks, install Playwright locally. These suites intercept requests and simulate integrations. They do not prove that a live bot can deliver a message.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/ui.cjs
node tests/sharing.cjs
```

If the browser launcher points to a missing executable, set the CHROMIUM environment variable to a working Chromium executable before running the browser suites.

For a separate two-session check, see [the Firestore emulator setup](../PLANNER.md#обмен-между-двумя-сессиями). Use a disposable emulator project for sync tests.

## Deployment boundaries

The bot opens planner.html. Deploy the planner directory and planner.html, plans.html, terms.html, privacy.html and google.html together. Keep the two configuration scripts at the same relative paths. For an independent deployment, supply your own Firebase configuration, access rules, Telegram login service and reminder backend. Verify the operator and contact information in the legal pages before deployment. Keep bot tokens and service account keys out of browser files.

## Reporting a problem

Include the browser or Telegram client, language, screen size, reproduction steps and expected and actual results. For a scheduling bug, include example dates, time zone and currency. Use invented amounts and task names. Remove account IDs, login data, personal links and backups from screenshots and logs.
