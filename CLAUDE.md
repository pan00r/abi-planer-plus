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

## Rules come from the GSO

- `RULES.md` is the specification: every rule has an ID (`H1`, `E9`, `Z4`, …) and a source. The GSO wins over it. Never invent a rule; mark unclear points as OPEN (`O1`, …) with the assumption used.
- The IDs link three places: `RULES.md`, the German texts in `src/rules/rules.ts`, and the `ruleIds` in the calculations. A test fails if the first two differ or if code uses an undocumented ID, so change them together.
- Annex addresses on gesetze-bayern.de are offset (Anlage 10 is `ANL_17`). The mapping is at the top of `RULES.md`.

## Architecture

**`src/rules/`** is plain TypeScript without React. The UI imports it only through `index.ts` and contains no rule logic of its own.

- `project(data: StudentData): Projection` in `project.ts` is the entry point. It resolves each value, validates the plan, selects the 40 results and runs the admission and passing checks. Everything is derived again from `StudentData` on each change; nothing calculated is stored.
- Values have a `kind`: `zeugnis`, `berechnet` or `prognose`. A report result beats single grades. A manual forecast replaces only values that are not final. A subject with no data goes into `needsEstimate` instead of getting an invented number.
- `requirements.ts` turns a plan into `Variant`s. A student who takes more than required (two languages and two sciences, for example) can meet the obligations in several ways. `select40.ts` tries every variant with every allowed use of the Optionsregel and prefers, in order: no shortfall, admission met, highest total.
- `target.ts` answers "what do I need" by re-running `project` with every open value set to 0–15.
- Calculations return an `Explanation` (steps, formula, rule IDs) along with the number. "Wie wird das berechnet?" displays that object, so new calculations must produce one too.
- Points are integers and averages are exact `Fraction`s. Do not use floating point for anything that gets rounded.
- Exam results are on the ×4 scale (0–60). The Seminararbeit is 0–30 and counts as two results. W-Seminar and Seminararbeit are handled outside `plan.courses`, so `select40` picks 36 items plus these four.

**`src/app/`** is currently a clickable design prototype running on `demo.ts`, with state in memory only. Still to build: storage on the device behind one interface (so sync can be added later), backup export/import, first-time setup, the Sport exemption setting and offline use.

- `App.tsx` holds `StudentData` and the side panel state. Below 1000 px the panel becomes a bottom sheet.
- `EntryPanel.tsx` uses one shared keypad for all grade fields, described as `Slot`s.

## Design

- Main device is the 11" iPad, then 13" iPad and Windows laptops. Phones must work.
- Colour carries meaning only: highlighter yellow means a result counts, pale with a dashed underline means forecast, red means warning. Ink blue marks selection and actions.
- If admission or passing fails, show no Abiturnote and say why.
- Touch targets are at least 44 px. Light and dark mode are both supported through the CSS variables in `styles.css`.

## Out of scope for v1

What-if copies, AbiBac, repeating a year, accounts, timetable, homework, chat, AI features, grades 5–11, other states.
