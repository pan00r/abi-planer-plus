# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Abi-Planer Plus projects the Abiturnote for students at a Bavarian Gymnasium (G9, grades 12–13), shows which 40 half-year results count, and what a target grade still needs. The interface is German and uses "du". Code, comments and `RULES.md` are English, with the official German terms kept.

## Commands

```bash
npm run dev                      # add "-- --host" to open it on an iPad in the same Wi-Fi
npm run build                    # type-check, then production build
npm run typecheck
npm test                         # all tests, once
npx vitest run -t "best 40"      # tests whose name matches
```

There is no linter.

The dev server always runs on http://localhost:5280 and `npm run preview` on 5281 (`strictPort`). Tutor Dashboard uses 5173 and 4747, so never use those here.

`src/app/dev/Toolbar.tsx` exists only in development, behind `import.meta.env.DEV` in `main.tsx`. It mounts Agentation, which sends notes on the page to the `agentation` MCP server on port 4748. Without the MCP tools, start it with `npx -y agentation-mcp server --port 4748` and read `http://localhost:4748/pending`. All projects share one notes store (`~/.agentation`), so act only on notes whose `url` starts with `http://localhost:5280`.

## Rules come from the GSO

- `RULES.md` is the specification: every rule has an ID (`H1`, `E9`, `Z4`, …) and a source. The GSO wins over it. Never invent a rule; mark unclear points as OPEN (`O1`, …) with the assumption used.
- The IDs link three places: `RULES.md`, the German texts in `src/rules/rules.ts`, and the `ruleIds` in the calculations. A test fails if the first two differ or if code uses an undocumented ID, so change them together.
- Annex addresses on gesetze-bayern.de are offset (Anlage 10 is `ANL_17`). The mapping is at the top of `RULES.md`.

## Architecture

**`src/rules/`** is plain TypeScript without React. The UI imports it only through `index.ts` and contains no rule logic of its own.

- `project(data: StudentData): Projection` in `project.ts` is the entry point. It resolves each value, validates the plan, selects the 40 results and runs the admission and passing checks. Everything is derived again from `StudentData` on each change; nothing calculated is stored.
- Values have a `kind`: `zeugnis`, `berechnet`, `vorlaeufig` (single grades, a required part is missing) or `prognose` (assumed from the average so far). A report result beats single grades. A `forecast` in the data replaces only values that are not final; `target.ts` uses it, the pages do not offer it. A subject with no data goes into `needsEstimate` instead of getting an invented number.
- `requirements.ts` turns a plan into `Variant`s. A student who takes more than required (two languages and two sciences, for example) can meet the obligations in several ways. `select40.ts` tries every variant with every allowed use of the Optionsregel and prefers, in order: no shortfall, admission met, highest total.
- `target.ts` answers "what do I need" by re-running `project` with every open value set to 0–15. Its `outlook` says how realistic the target is against the average so far. That is an estimate of this app, not a GSO rule.
- Calculations return an `Explanation` (steps, formula, rule IDs) along with the number. "Wie wird das berechnet?" displays that object, so new calculations must produce one too.
- Points are integers and averages are exact `Fraction`s. Do not use floating point for anything that gets rounded.
- Exam results are on the ×4 scale (0–60). The Seminararbeit is 0–30 and counts as two results. W-Seminar and Seminararbeit are handled outside `plan.courses`, so `select40` picks 36 items plus these four.

**`src/app/`** opens with the setup, the student's own data, the example (`demo.ts`, never saved) or, if the stored data cannot be read, a page that keeps it untouched.

- `storage.ts` is the only place that knows where the data lives (`Store`, today localStorage). Sync would be another `Store`.
- `backup.ts` is the one format for the device and for files. `parse` checks and copies every field. When `StudentData` changes, extend `parse`; when old data no longer fits, raise `VERSION` and convert it there.
- `pages/Setup.tsx` is the first-time setup: Leistungsfach, Fächer, Abiturfächer, Zeugnisse. It keeps a draft, so it can be interrupted. `pages/plan-parts.tsx` holds the pickers it shares with the Fächer page, `plan.ts` the changes behind them.
- `offline.ts` (repo root) writes `sw.js` at build time. The service worker runs only in the built app and needs HTTPS or localhost.

- `App.tsx` chooses what to open, holds `StudentData` and the open cell. `pages/` has one file per page, `parts.tsx` the pieces they share.
- Forecasts stay in the background. Pages show only entered results (`isEntered`); open ones are empty. Never show an assumed number as a result, and do not use the word "Prognose" in the interface.
- `model.ts` turns a `Projection` into rows, status and grade for the pages. The grade is null unless `isPassed`.
- `entry.ts` describes every grade form as `Slot`s, `EntryForm.tsx` draws them with one shared keypad. The form opens inside the page, under the subject.
- `motion.ts` has the curve and `isCalm()` for animations started from code. Everything else moves in CSS.
- `theme.ts` switches light and dark. `index.html` sets the class before the first paint.

## Design

The app looks like a printed Zeugnis: one sheet of paper, STIX Two Text, dotted leaders, double rules.

- Main device is the 11" iPad, then 13" iPad and Windows laptops. Phones must work.
- Type carries meaning: bold is complete, light still lacks grades, struck through does not count (Einbringung only). On the Noten page the current half-year is the one tinted column; a blue plus marks a result that is due, a grey dash one that comes later. Red means warning, ink blue marks selection and actions.
- The Textmarker mascot (`Marker.tsx`) appears in the logo and at key moments only: empty, warning, and on the Ziel page, where it says whether the target is realistic.
- If admission or passing fails, show no Abiturnote and say why.
- Things you tap must not move while you tap them. The entry form unfolds once per subject; grade entry itself has press feedback only. Nothing opened with the keyboard animates.
- Motion shows what changed: the nav underline and the dark field in a switch slide to the new choice, pages fade in, the seal is stamped once per visit and again after a failed condition is met. With reduced motion only fades remain.
- Touch targets are at least 44 px. Colours for light and dark are tokens in `src/index.css`, layout is in `src/app/styles.css`. Base components are shadcn/ui.

## Out of scope for v1

What-if copies, AbiBac, repeating a year, accounts, timetable, homework, chat, AI features, grades 5–11, other states.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues of `pan00r/abi-planer-plus` (public). See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
