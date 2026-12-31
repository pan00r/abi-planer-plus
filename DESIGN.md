---
name: Abi-Planer Plus
description: A printed Zeugnis on screen, where type carries the meaning and every number can be trusted.
colors:
  ink-blue: "#23409c"
  ink-blue-dark: "#a3b8ff"
  on-ink-blue: "#ffffff"
  textmarker-yellow: "#ffe34d"
  correction-red: "#b3261e"
  correction-red-dark: "#ffb0a8"
  printing-black: "#171b1a"
  printing-black-dark: "#e9eeec"
  sheet-white: "#fdfefd"
  sheet-white-dark: "#191e1c"
  desk-grey: "#dfe4e2"
  desk-grey-dark: "#0e1110"
  column-tint: "#eaeeec"
  column-tint-dark: "#272e2b"
  faded-print: "#5c6663"
  faded-print-dark: "#9ba7a3"
  hairline: "#cfd6d3"
  hairline-dark: "#343d39"
  field-line: "#b5bfbb"
  field-line-dark: "#4a5550"
typography:
  display:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "152px"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  display-small:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "104px"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  figure-inline:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: 1.1
  headline:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.45
  title:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.45
  result:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "21px"
    fontWeight: 600
    fontFeature: "'lnum', 'tnum'"
  body:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'lnum'"
  label:
    fontFamily: "'STIX Two Text Variable', 'Times New Roman', serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  lg: "2px"
  track: "5px"
  round: "28px"
spacing:
  sheet-inline: "72px"
  sheet-inline-tablet: "48px"
  sheet-inline-phone: "16px"
  touch: "44px"
  key: "48px"
components:
  sheet:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.printing-black}"
    padding: "36px 72px 56px"
    width: "900px"
  nav-item:
    textColor: "{colors.faded-print}"
    typography: "{typography.body}"
    padding: "0 12px"
    height: "{spacing.touch}"
  nav-item-current:
    textColor: "{colors.printing-black}"
  text-button:
    textColor: "{colors.ink-blue}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "{spacing.touch}"
  result-cell:
    textColor: "{colors.printing-black}"
    typography: "{typography.result}"
    height: "{spacing.touch}"
  result-cell-now:
    backgroundColor: "{colors.column-tint}"
  result-cell-open:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.on-ink-blue}"
  slot:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.printing-black}"
    rounded: "{rounded.lg}"
    padding: "0 8px"
    height: "{spacing.key}"
  keypad-key:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.printing-black}"
    rounded: "{rounded.lg}"
    height: "{spacing.key}"
  keypad-key-selected:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.on-ink-blue}"
  switch:
    backgroundColor: "{colors.column-tint}"
    textColor: "{colors.faded-print}"
    typography: "{typography.label}"
    rounded: "{rounded.track}"
    padding: "3px"
  switch-selected:
    backgroundColor: "{colors.printing-black}"
    textColor: "{colors.sheet-white}"
    rounded: "{rounded.lg}"
    height: "{spacing.touch}"
  entry-form:
    backgroundColor: "{colors.column-tint}"
    textColor: "{colors.printing-black}"
    padding: "12px 28px 18px"
  stepper-button:
    textColor: "{colors.ink-blue}"
    rounded: "{rounded.round}"
    size: "56px"
---

# Design System: Abi-Planer Plus

## Overview

**Creative North Star: "The Printed Zeugnis"**

The app is one sheet of official paper lying on a grey desk. It uses what a printed certificate uses: one serif typeface, centred headings, dotted leaders from a subject to its results, double rules and a round seal. A Zeugnis looks premium and trustworthy, and students already know how to read one.

Type does the work that cards, badges and charts do elsewhere. Weight, tint and a struck-through line say what a result means, and one very large figure says what the page is about. Colour is kept back for actions and warnings. Controls are printed and quiet: flat, nearly square, and with a short answer to the finger.

The Textmarker mascot is the one friendly object on the desk. It appears in the logo and at key moments, never permanently beside the grades. The look rejects playful notebooks, card grids and dashboards.

**Key Characteristics:**

- One sheet, one column, one large figure per page.
- One serif family for everything, including controls.
- Dotted leaders, double rules and thin lines instead of boxes.
- Ink blue for actions, red for warnings, yellow for the mascot only.
- Flat controls with 2px corners and touch targets of at least 44px.
- Light and dark as equal versions of the same sheet.

## Colors

Cool white paper, near-black print and one ink, with greys that lean slightly green. Tokens ending in `-dark` are the values in dark mode. The CSS variables live in `src/index.css`; use those in code, never the hex values.

### Primary

- **Ink Blue** (#23409c, dark #a3b8ff; `--primary`, `--ring`): everything you can act on or have chosen. Text buttons, the open result, the pressed key, the plus on a result that is due, the seal, focus rings. Text on it is `--primary-foreground`: white in light mode, Desk Grey in dark mode.

### Secondary

- **Textmarker Yellow** (#ffe34d in both modes; `--marker`): the body and stroke of the mascot. Its outline is `--marker-ink`.

### Tertiary

- **Correction Red** (#b3261e, dark #ffb0a8; `--destructive`): a condition that is not met, or a target that is no longer possible.

### Neutral

- **Printing Black** (#171b1a, dark #e9eeec; `--foreground`): text, double rules, the nav underline and the chosen field in a switch.
- **Sheet White** (#fdfefd, dark #191e1c; `--card`): the sheet, the sticky table head, keys and slots.
- **Desk Grey** (#dfe4e2, dark #0e1110; `--background`): the desk around the sheet and behind the header.
- **Column Tint** (#eaeeec, dark #272e2b; `--muted`): the current half-year, the entry form and the track of a switch.
- **Faded Print** (#5c6663, dark #9ba7a3; `--muted-foreground`): hints, notes, column heads, results that do not count, and options not chosen.
- **Hairline** (#cfd6d3, dark #343d39; `--border`): single lines between steps and conditions.
- **Field Line** (#b5bfbb, dark #4a5550; `--input`): dotted leaders and the outline of slots and stepper buttons.

### Named Rules

**The One Ink Rule.** Ink Blue means "you can tap this" or "you chose this". The seal is the only exception. Never colour a heading or a plain number blue.

**The Mascot's Yellow Rule.** Yellow belongs to the Textmarker. It is never a background, a highlight behind text or a status colour.

**The Red Pen Rule.** Red marks a problem the student has to know about. A low grade is not a warning and stays black.

## Typography

**Display, Body and Label Font:** STIX Two Text Variable (with Times New Roman, serif)

**Character:** A book and formula serif that looks printed and official, with clear figures. There is no second family. Contrast comes from size and weight.

### Hierarchy

- **Display** (400, 152px, 0.98, -0.04em; 112px on phones): the Abiturnote and the target grade. One per page.
- **Display Small** (400, 104px, 1.05, -0.04em; 80px on phones): the points total on Einbringung. Its unit ("Punkte bisher") stands centred under it in Faded Print (21px), so the number itself is centred.
- **Figure Inline** (600, 44px, 1.1): the points needed, at the end of a leader on Ziel.
- **Headline** (400, 24px, 1.45): the page title, centred above the figure. It stays light so that the figure leads. The mascot's verdict uses the same size in bold.
- **Title** (600, 21px, 1.45): section headings. A count beside them is 16px, regular and in Faded Print. The entry form title is 20px at 700.
- **Result** (600, 21px, lining tabular figures): every points value in a table or cell.
- **Body** (400, 18px, 1.45, lining figures): subject names and running text. Centred text is at most 46ch wide.
- **Label** (400 or 600, 16px, 1.45): hints, column heads, options and text buttons. 600 only for text you can tap or for a chosen option.
- **Notes** (15px beside a subject name, 13px for "/30" and weights): only as an addition to a larger text.

### Named Rules

**The Weight Has Meaning Rule.** In a result, bold (600) is complete and light (400) still lacks grades. Struck through and grey does not count, and appears on Einbringung only. Never change the weight of a result for decoration.

**The Same Digits Rule.** Numbers that change or stand in columns use lining tabular figures, so that nothing shifts when a value changes.

## Layout

One centred sheet, at most 900px wide, under a header of at most 940px. Padding is 36px at the top, 72px at the sides and 56px at the bottom. The main device is the 11" iPad, then the 13" iPad and Windows laptops; phones must work.

- **700 to 1100px:** the sheet keeps 20px distance to the edge, with 48px side padding.
- **Below 700px:** the sheet fills the width with 16px side padding. Subject names move above their results and switches take the full width.
- **Below 600px:** the navigation gets its own line. The keypad changes from 8 to 4 columns.

Tables share one grid: the name takes the free space, then four columns of 64px and one of 72px. The table head sticks to the top. Each page opens with a centred title block that ends in a double rule; everything below it is aligned left.

Spacing is tight inside a group (5 to 12px) and wider between groups (18 to 28px). Section headings have 22px above and 4px below, so they belong to the rows that follow. The entry form and the docked notice reach 28px beyond the text column (16px on phones), which marks them as laid on top of the table.

### Named Rules

**The Still Target Rule.** Things you tap must not move while you tap them. Fix the width of changing numbers, reserve height for changing text, and correct the scroll position when something above opens or closes.

## Elevation & Depth

Only the sheet has a shadow, because only the sheet lies on something. Everything on it is print and therefore flat. Depth inside the sheet comes from Column Tint and from lines.

### Shadow Vocabulary

- **Sheet** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.12), 0 18px 40px -24px rgb(0 0 0 / 0.35)`): the page itself, nothing else.
- **Selected slot** (`box-shadow: 0 0 0 1.5px var(--primary)`): not a shadow but a second line that thickens the outline without moving the slot.

### Named Rules

**The Flat Print Rule.** Nothing printed on the sheet casts a shadow. If an element needs to stand out, use weight, Column Tint or a line.

## Shapes

Corners look cut, not rounded: 2px on keys, slots, selects and options. The track of a switch has 5px, so that its corner runs parallel to the field inside it. Result cells and the sheet have square corners. Circles are kept for two things: the stepper buttons and the seal.

Lines carry the form language:

- **Double rule** (3px double, Printing Black): the end of the title block and the top of the docked notice.
- **Dotted leader** (2px dotted, Field Line): from a name to its numbers.
- **Hairline** (1px, Hairline): between steps, conditions and the result of an entry.
- **Outline** (1.5px, Field Line): slots and stepper buttons.
- **Edge** (4px, Ink Blue): the left side of the open entry form, and only there.

The seal is a round stamp in Ink Blue, turned by -11 degrees at 70% opacity. It appears only when all conditions are met.

## Components

Components are printed and quiet: flat, nearly square, without shadows of their own. Pressing scales them to 0.97 in 140ms. Result cells, slots, keys and stepper buttons also turn 20% Ink Blue at once. With a mouse they turn 8% Printing Black on hover. Keyboard focus on the custom controls is a 3px Ink Blue outline with 1px offset; shadcn/ui controls keep their own 3px ring.

### Buttons

- **Text button** (Fertig, Löschen): Ink Blue, 16px at 600, at least 44px high, no background. Built on the shadcn/ui ghost button.
- **Disclosure** ("Wie wird das berechnet?"): like a text button at 18px, with a chevron that turns when open. Underlined on hover. The panel below unfolds in 220ms and closes in 160ms.
- **Stepper button:** a 56px circle with a 1.5px Field Line outline and an Ink Blue icon. Disabled at 35% opacity. Holding it repeats the step.
- **Primary button:** filled Ink Blue, 18px at 600, at least 48px high. Only for the one next step in the setup and for saving a backup, never beside the grades. While something is still open in the setup it is outlined.
- **Chip:** a subject or half-year to pick, 44px high with a 1.5px Field Line outline, filled Printing Black when chosen.

### Result Cell

The signature component: one half-year result in a row, at least 44px in both directions.

- **Complete:** bold. **Lacks grades:** regular weight. **Does not count:** grey and struck through.
- **Open:** a blue plus if the result is due, a grey dash if it comes later.
- **Current half-year:** Column Tint behind every cell of that column, on the Noten page only.
- **Selected:** filled Ink Blue with light text, while its form is open below.

### Entry Form

Unfolds under the subject, on Column Tint with a 4px Ink Blue edge. It holds a title with "Fertig", a switch if there are several ways to enter, the slots, one shared keypad and the result.

- **Slots:** 48px high and at least 48px wide, Sheet White, 1.5px outline. The active slot has an Ink Blue outline of double strength.
- **Keypad:** the points 15 to 0 as Sheet White keys, 48px high (44px on small phones), 5px apart. The value set is filled Ink Blue.
- **Select** (weight of a grade): 44px high, 1px Field Line outline, transparent.

### Switch

One of two or three options. All options are equally wide on a Column Tint track (Sheet White inside the entry form). One Printing Black field slides behind the chosen option in 200ms, and its text turns Sheet White at 600. Options that are not allowed stay visible at 40% opacity.

### Navigation

The logo with the name opens Noten, the start page. Three words sit beside it, 44px high, in Faded Print. The current page is Printing Black with a 2px underline that slides over from the previous one. The name is never underlined. The theme button sits at the far right.

### Leader Row

A subject name, an optional note in 15px, then dots up to the numbers. Use it wherever a name belongs to a value on the same line.

### Notice and Textmarker

The mascot (104px) beside a bold sentence and the reasons. It has three moods: calm, worried and delighted. The headline of a warning is Correction Red. On Fächer the notice sticks to the bottom under a double rule, so the list above stays still.

### Motion

Motion shows what changed. One curve is used for almost everything: `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`), 140 to 220ms. The seal takes 320ms and is stamped once per visit, and again after a failed condition is met. Nothing opened with the keyboard animates. With reduced motion only fades remain.

## Do's and Don'ts

### Do:

- **Do** give each page one large figure or one clear question, and close its title block with the double rule.
- **Do** keep every touch target at least 44px high and wide.
- **Do** use the CSS variables in `src/index.css`, and check every change in light and dark.
- **Do** connect a name and its value with a dotted leader. On phones, where the results sit under the name, a thin rule separates the subjects instead.
- **Do** build on the shadcn/ui components in `src/components/ui/` and set the printed look in `src/app/styles.css`.
- **Do** offer "Wie wird das berechnet?" for every calculated number.
- **Do** write the interface in German with "du" and keep the official terms.

### Don't:

- **Don't** use card grids, dashboard tiles or a playful notebook look.
- **Don't** add a second typeface or an icon where a word is clear.
- **Don't** put shadows, gradients or corners above 2px on anything printed on the sheet, except the 5px track of a switch and the round stepper buttons and seal.
- **Don't** show an assumed number as a result or use the word "Prognose". An open result is a plus or a dash.
- **Don't** show an Abiturnote when admission or passing fails. Say why instead.
- **Don't** use Textmarker Yellow outside the mascot, or place the mascot permanently beside the grades.
- **Don't** move anything while it is being tapped, and don't animate grade entry beyond the press feedback.
