# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students at a Bavarian Gymnasium (G9) in grades 12 and 13. The first users are the author and their friends, later maybe their whole Jahrgang. They know their own subjects, but not necessarily the rules behind the Abiturnote.

They open the app mainly for two jobs:

1. **After getting a grade:** enter it and see what it does to the Abiturnote.
2. **Working towards a target:** see which points a certain Abiturnote still needs.

Checking which results count and choosing Abiturfächer support these two jobs.

## Product Purpose

Abi-Planer Plus projects the Abiturnote from the grades so far, shows which 40 half-year results count, and says what a target grade still needs. It succeeds when a student enters a new grade, understands the effect at once, and can rely on the number.

## Positioning

- **Understood at first look.** A student who does not know the rules can use it without instructions.
- **Correct under Bavarian rules.** Every calculation follows the GSO, including the Optionsregel and the best allowed choice of 40 results. Each rule has an ID and a source in `RULES.md`.

## Operating Context

- Main device is the 11" iPad, then the 13" iPad and Windows laptops. Phones must work.
- Grades arrive one at a time during a half-year (Schulaufgabe, kleine Leistungsnachweise). Report results arrive at its end, exam results at the end of 13/2.
- The binding source is always the school. The app says so on every page.

## Capabilities and Constraints

**Works today**

- First-time setup in four steps, with an example to try first.
- Everything is saved on the device. Backup as a file, restore, delete everything.
- Installable, and works offline once the built app is hosted with HTTPS.

- Noten: enter grades, see the Abiturnote so far and all conditions for admission and passing.
- Einbringung: the 40 results that count, grouped by rule, and those that do not.
- Ziel: points needed for a target grade, and how realistic it is against the average so far. That estimate comes from this app, not from the GSO.
- Fächer: choose the five Abiturfächer and their exam form, change subjects, half-years, Leistungsfach and Sport exemption.
- "Wie wird das berechnet?" shows steps, formula and rules.
- Light and dark mode.

**Maybe later:** sync.

**Fixed constraints**

- The interface is German and uses "du". Official terms keep their official names.
- Only entered results are shown. An assumed number never appears as a result, and the word "Prognose" is not used.
- If admission or passing fails, there is no Abiturnote, only the reason.
- The GSO wins over `RULES.md`. Rules are never invented.

**Out of scope for v1:** what-if copies, AbiBac, repeating a year, accounts, timetable, homework, chat, AI features, grades 5–11, other states.

**Undecided**

- Rule points O1 to O5 in `RULES.md` await confirmation by an Oberstufenkoordinator before the app is shared widely.

## Brand Commitments

- The name is Abi-Planer Plus.
- The app looks like a printed Zeugnis. The author chose this because it looks premium and trustworthy.
- The Textmarker is the mascot. It appears in the logo and at key moments, not permanently beside the grades.
- Users can switch between light and dark.

## Evidence on Hand

- `RULES.md`: all rules with sources, checked on 2026-12-31 against the GSO version valid from 01.08.2026.
- `src/app/demo.ts`: one made-up example student in 13/1.
- `src/app/Marker.tsx`: the mascot as SVG with three moods.
- There are no testimonials, user numbers, school partnerships or official approval. Do not invent or imply any.

## Product Principles

1. **One clear focus per page.** If a student needs an explanation to read a page, simplify the page.
2. **Correct before convenient.** Say what is missing or unclear instead of guessing.
3. **The new grade comes first.** Entering a grade and seeing its effect is the shortest path in the app.
4. **A target needs an honest answer.** Say what is needed and whether it is realistic.
5. **Every number can be explained.** The rule behind it is one tap away.

## Accessibility & Inclusion

No standard has been decided. Already in place: touch targets of at least 44 px, reduced motion, labels for screen readers, and nothing opened with the keyboard animates.
