# Sho Delaem · Shift planner for Telegram

Plan a work rotation, record the hours you actually worked, and track when the money reaches your budget. The calendar brings shifts, tasks and bills together in a Telegram Mini App. The same frontend also runs in a browser.

[Local setup and tests](docs/development.md) · [Change history](CHANGELOG.md) · [Документация на русском](PLANNER.md)

## A night shift across two months

Suppose you work from 22:00 on January 31 to 06:00 on February 1 at €12 per hour. The planner keeps one shift and splits it across the monthly reports.

| Month | Hours worked | Earnings |
| --- | ---: | ---: |
| January | 2 | €24 |
| February | 6 | €72 |
| Total | 8 | €96 |

A planned shift stays on the schedule until you log the work. Logging it records earnings. Crediting a payment updates the balance separately, so you can track what you have earned while waiting for payday. See the [finance tests](tests/finance.test.mjs) for month boundaries and rounding.

## What you can do

- **Calendar** — Switch between week and month views. Select a day to see tasks, shifts and planned transactions. Set a task end time or opt in to Telegram reminders.
- **Work** — Preview a repeating work and rest cycle, mark absences and record actual hours. Changing the schedule preserves logged shifts.
- **Budget** — Track recurring bills, income and spending limits in EUR, UAH, USD or PLN. A converted balance lets you compare totals without changing the original amounts.
- **Sharing** — Pick unfinished tasks and a date range to create a read-only snapshot. Recipients can open it without signing in.

The interface supports English, Ukrainian, French and Russian, with light and dark themes.

## Try it locally

The current entry point is [planner.html](planner.html). The older index.html runs a separate version. No frontend build is required.

To check the scheduling, budgeting and sharing logic with Node.js 24, run this from the repository root.

```sh
node --test tests/*.test.mjs
```

For a browser preview without production account connections, follow the [isolated preview instructions](docs/development.md#local-preview). Telegram sign-in, cloud sync and reminder delivery require separate services.

## Before sharing data

Anyone with a task link can read and forward its contents. The link holds an unencrypted snapshot. Editing the original tasks does not update or revoke it. Notes, financial records and account identifiers are excluded. Downloaded JSON copies can contain private records, so keep them out of issues and commits.

See [how task links are built](planner/plan-link.js), the [privacy and terms text](planner/privacy.js) and the [guide to reporting problems](docs/development.md#reporting-a-problem).

## Source and licensing

The original source code and tests in this repository are licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Third-party libraries and services retain their own terms.

If you modify the program and let users interact with your version over a network, prominently offer those users the corresponding source of that version at no charge. See [section 13](LICENSE#L540) for details.

[Source repository](https://github.com/jesusacabovich-oss/sho_delaem) · [Local setup](docs/development.md)
