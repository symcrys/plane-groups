# Rules of the app “Symmetry in the Plane”

Binding, in addition to the [family guide](https://github.com/manganite/crystallography-common/blob/main/LEITFADEN.md) (German). States what holds;
reasons are in issues and pull requests (up to 24 December 2026: `docs/entscheidungen-bis-2026-12.md`).

## Quiz

- **Levels in sight:** in a unit a switch per level with its progress, and the questions of that level alone; on the
  quiz page a progress per level that counts all its questions (a unit counts at most five), while a quiz of level 2 or
  3 still mixes in the lower levels. Both start with
  the first level not yet complete (a link with `level` or a choice by hand stays). A “level” link of the notes in a
  unit opens that level, or the quiz of the chapter if the unit has no question of it.
- **Round of a unit:** five questions per unit and level, fewer where the level has fewer; at least two of them
  generated where there are any, the rest written by hand, filled up with generated ones where those are too few or
  already correct. A new round brings new questions at random as long as there are any, those last wrong before the
  correct ones. Five different questions answered correctly complete a level, all of them where it has fewer. The whole quiz has no
  such limit.
- Review and feedback in the shared question list ([procedure](https://github.com/manganite/crystallography-common/blob/main/docs/quiz-vorschau.md));
  this app supplies its questions through `tools/quiz-source.ts`.
- **Preview of the app** (not public): artifact https://claude.ai/artifact/KTA1WqaG68wj964pRJXP2i.
- The right answer is not recognisable by its length or level of detail (test).
- Questions teach general conventions, not “what the app does”.
- Picture questions with neutral image text (no separate screen reader variant).
- **IDs:** chapter code – level – number (`gl-2-03`); codes gb, gs, gm, gl, eg, pl, tk, bs (ch. 8), sc (ch. 9).
  Gaps are allowed, so that IDs stay stable; if a question changes its level, it gets the next free number
  of the new level. Renaming also means migrating `befunde`.
- `tests/quiz.test.ts`: learning goal verbatim in the learning goals or the summary of the chapter; level 3 exactly
  when the learning goal is under “In depth”; notes anchor in the same chapter; levels 1 and 2 never refer to
  an in-depth part; every chapter has at least 4 questions of level 1 (in-depth chapters have level 3 only).
- Questions from books: recalculate the answers in the test with the code of the app (`tests/quiz-books.test.ts`).
- **Image specifications:** `#…` panel A, `B#…` panel B (pattern); the ending `@k` sets the symbol size;
  `sketch:3m|2mm|4mm|6mm|tile-p2` are sketches from the notes (`tile-p2` without rotation points, Fig. 7.6c). Take them apart only with `decompose()` from
  `src/quiz-image.ts` (`applyHash` does not tolerate the `@`).
- **Images:** symbols, lines and axis names uniform (`K_QUESTION` 1.8, `K_ANSWER` 2, `K_PATTERN` 1.15,
  `K_SKETCH` 1.25 in `src/quiz-image.ts`; the tile 1, it fills the picture); flags only in the pattern with `K_PATTERN`, in panel A they follow the lattice.
- **Matrices and vectors** in quiz texts only with `mat()` from `src/quiz-bank.ts`. No block elements in question and
  explanation texts (test). Helpers there: `ov()` overbar, `sym()` symbol in italics, `LZ` collects the learning goals.

## Terms and notation

- **Languages:** the app starts in English, the button in the header (or `?lang=de`) chooses German; the address
  stays the same. Every visible text exists in both languages and is changed with both: in the code `t(de, en)`
  (`@symcrys/app-kit`, `js/language`), in the pages English with `data-de`. The notes have one file per language
  (`notes.html` English, `notes.de.html` German) with the same anchors. Web manifest in English only.
- Page titles: “Symmetry in the Plane – the 17 plane groups, interactive”; notes, quiz and help with “– the
  17 plane groups”, German accordingly with “Symmetrie in der Ebene”. The name of the app (header, Moodle,
  notes PDF) is “Symmetry in the Plane” and “Symmetrie in der Ebene”.
- German: **“rechteckig”** (as Hoffmann) for rectangular; “rechtwinklig” only as Borchardt-Ott's term.
- Decimal comma in German, decimal point in English; overbar instead of minus where crystallography uses it.
- **No LaTeX:** formulas in HTML (italics, Unicode, `<sub>`/`<sup>`, `.ov`).
- **Operations of the point groups** as in Thomas' lecture, for all 10 plane point groups
  (`src/point-operations.ts`, notes 4.4): rotations 1, 2, +*n*, −*n*. Reflections with the normal of the line as
  index: 2*mm*: *m*_a, *m*_b; 4*mm* also *m*_{a+b}, *m*_{a−b}. 6*mm*: per axis *a*ᵢ (a₃ = −(a+b)) two
  lines, ⊥ or ∥ on the *m* says whether the line is perpendicular or parallel to *a*ᵢ; *p*3*m*1 has the *m*^⊥,
  *p*31*m* the *m*^∥. Exception 3*m*: *m*₁–*m*₃.
- **Triangle example:** apices along *b* (ITA standard setting); stages pm → cm → p2mg (fixed test case).

## Content

- **Modes** with one question each: understand (“Plane groups”), analyse (“Lattice and basis”), create (“Design a
  pattern”). No training mode of its own for the task type from
  `docs/konzept-2d-app.md`, section 1a; “Lattice and basis” has to show its steps.
  - **Diffraction** belongs in an app of its own (crystallography-common#73): no extinctions in the key data here;
    the notes name the “Reflection conditions” of ITA only as part of the description of the page, with a
    reference to diffraction.
  - **Determining** is not a mode of its own but notes and guided determination (#38). The Conway signature is
    determined only in the notes (#85); it stays in the key data.
  - **Symmetry breaking** only in “Lattice and basis”; the other modes change the lattice only within the
    crystal system.
  - **One lattice range for all modes** (`LATTICE_RANGE` in `src/state.ts`: *b*/*a* 0.5–2, γ 60–150°). In
    “Plane groups” the group stays the chosen one even if the metric happens to be higher; the hint in the section
    “Lattice” says so.
  - **Display options the same in all modes** (at “Elements”, at “Asym. unit” and above the pattern): the same switches, fields and
    link keys (`COMMON_TOGGLES` in `src/state.ts`), plus snapping; switches that only “Plane groups” has
    are not in the link of the other modes. Start value `col=1`; figures in notes and quiz state
    `colors: false` explicitly. The wallpaper shows neither cell nor symmetry elements; bonds follow their
    own switch. “Fill” in “Lattice and basis” fills the asymmetric unit
    of the determined group and is locked without motifs. The zoom of panel A computes
    the same in all modes (`zoomViewport`); without a shifted centre that is the object or the chosen motif, otherwise the
    centre of the cell; while dragging and drawing the view stays put.
  - Extensions: Escher #86 and #37, surfaces #39, two-colour patterns #40.
- **Notes ch. 7:** “Tiles and the Alhambra”, “Escher”, “Colour” are in depth; questions on them and the generator
  `parquet` are level 3.
- **Notes ch. 8 “Determining plane groups”:** flow chart after the algorithm of Brian Sanderson (version by
  D. Bar-Natan), own drawing from `src/determine.ts` (`flowchart` in `sketches.ts`), test against the elements
  of all 17 groups (`tests/determine.test.ts`). Worded independently, not as a summary of Hoffmann
  (only in the sources); no table next to the diagram. Examples in three steps: pattern without cell and
  elements (Fig. 8.2), elements found without cell (Fig. 8.3, `structurePanelB` with `cell: false,
  elements: true`), cell (Fig. 8.4); the error “colour overlooked” on h-BN (→ *p*6*mm*); sixth example *p*6 as
  an ornament (preset `tendrils`). Guiding question 3: “Is there a glide line?”. Where the diagram asks, the
  “no” groups have no glide lines at all (test). Preset “Groups of three” (*p*31*m*), name without the group.
  The generator `guidingQuestions` and the guided determination (#38) use the same data.
- **Quiz on ch. 8:** ch. 8 has no in-depth part, links only to levels 1 and 2. No generator of its own
  “pattern → group”; `guidingQuestions` (level 2) asks for the group from the answers to the guiding questions; the
  answers come from the symmetry elements (`keyAnswers` in `src/quiz-gen.ts`, checked independently in `tests/determine.test.ts`). Questions call the diagram “flow chart for
  determining the plane group (Notes, ch. 8)”, in German „Flussdiagramm zur Bestimmung der Ebenengruppe (Skript, Kap. 8)“
  (sentence structure free), and the guiding questions by the wording of `KEY_QUESTIONS` (test), never only by
  number; no link to the diagram before answering.
- **Everything on the Conway signature** is in ch. 9, the in-depth chapter at the end of the notes (`data-level` on the chapter, anchor `#conway`);
  questions sc-3-…. Fig. 9.1: sketch `conway` with `data-variant` 4*2, *x, o; marks in accent2, motifs blue
  (wall=1), elements in ink (col=0), positions from `symmetry.ts`.
- **Alhambra:** connect Archimedean tilings and the Alhambra only through the notion of tiling; that
  Alhambra mosaics rest on Archimedean tilings is not established.
- **Colour symmetry:** 17 ordinary + 46 black-and-white + 17 grey = 80 groups. Paramagnet: grey group.
  Black-and-white group with a colour-changing translation only in antiferromagnets, never in ferromagnets. Comparison
  colour ↔ moment in the plane only qualitative (a mirror line reverses a moment ⊥ plane).
- Only describe and link Escher (works protected).

## Motifs (“Lattice and basis” and “Design a pattern”)

- **Choice by own symmetry** in four rows: atom; without symmetry of their own; rotational symmetry only; with
  mirror symmetry (`MOTIF_ROWS`, test against `symmetry`). Buttons with picture, name and point group in tooltip and
  `aria-label`.
- Isosceles triangle narrow (apex about 28°, test at most 40°).
- **Ornaments** (leaf, drop, tendril; `ORNAMENTS` in `src/drawing.ts`) exist only as motifs; they are chiral.
  Objects in “Plane groups” are flag and circle with comma; the circle with comma is not a motif. Every ornament
  carries 4 or 5 points of different kinds on its path, so that it does not feign symmetry (test: each alone
  gives *p*1).
- **Anchor point:** the same objects have the same anchor point (position, pivot) in all modes. The flag sits with
  its foot on the position, the other motifs with their centre; likewise new objects that occur in several modes.
- **Mirror images:** a basis entry has `angle` and `mirror`. For achiral motifs the field and the switch
  “Mirrored” are absent.
- **Brick:** 2 : 1 rectangle, without joint it tiles without gaps; “With joint” shrinks it by a fraction of its size. The
  edge midpoints are points of the determination.
- **Size** logarithmic from 0.02 to 1; the size of the object in “Plane groups” linear.

## Mode “Design a pattern”

Format of link and storage in the README. Group and cell stay fixed (as in VESTA): every motif and every stroke
appears with all operations; the app does not determine the symmetry of the pattern.

- **State:** field `design`, independent of `structure`. One **representative** per orbit, the images are written out by
  `src/orbits.ts` (their orientation too). Changes to an image go to the representative through the
  inverse operation. Start design empty in *p*4*mm*.
- **Coinciding images:** different images all remain, identical ones appear once; the key data name
  superimposed ones.
- **Change of group:** representatives and strokes remain, the images are rebuilt; the lattice remains if it fits
  the system, otherwise the start lattice applies. No lattice remembered per system.
- **Transfer from “Lattice and basis”** (“Continue in “Design a pattern””): the determined group is in the
  design in the standard setting of ITA; if cell or origin differ, it is converted (the key data name the
  change of setting); a left-handed cell is made right-handed first. If metric or motif size are outside the
  sliders or the limit would be exceeded, the button is locked, with the reason. The transfer replaces the design
  including strokes (hint); there is no way back. Place: in the key data next to the determined group (`nextHTML` in
  `src/structure-ui.ts`, tooltip through `setTip`).
- **Limit** of 48 written-out images (`BASIS_LIMIT`); a representative counts with the multiplicity of the
  general position, wherever it lies.
- **Invalid from link or storage:** an unknown or missing group gives the empty start design, a lattice that does not
  fit gives the start lattice of the system.
- **Bonds** as in “Lattice and basis”, on by default; pictures in notes and quiz state `bonds: false`.
- **Drawing** (tools “Draw”, “Erase”, only here): strokes in fractional coordinates, repeated with all
  operations, colour as for the motifs. **Only in storage, not in the link**; a
  link leaves the strokes in place.
- **Checking the operation** in the browser: `tools/check-design.ts` (CI job `pdf`).
- **Help, notes, quiz:** 8 to 12 experiments in “Plane groups” and “Lattice and basis”, at least 5 in “Design a
  pattern” (aim about 6; test). Figures in ch. 7 and 9 go through `m=design` with a motif in
  general position as wallpaper; Fig. 7.1a stays in “Plane groups”.

## Areas “Explore” and “Learn”

- **Two areas,** chosen in the header: “Explore” (German “Erkunden”: the three modes) and “Learn” (“Lernen”: start page
  and units). Which one is shown follows from the state: a unit or `learn` is “Learn”. The link of a unit opens the
  unit. A way into “Learn” from outside is `#learn=1`, which leaves the state of “Explore” as it is (a link with `m`
  gives the whole state); on a phone it leads to the notes. The part “Explore” is not named after the International Tables.
- **Header of the other pages** (notes, quiz, help): the app icon left of the name, as in the app; notes and quiz end
  with the “?” to the help page.
- **Link to the portal:** every page ends its header at the right with the sign of symcrys, a link to symcrys.org in
  the chosen language (`.portal-link` and `initPortalLink` of `@symcrys/app-kit`), away from the app icon. In the app it
  stands behind `.headtools`, not in the menu; on notes, quiz and help it is the last element of `.headtools` and on
  narrow screens stands in the line of the title. It is hidden offline, and below 360 px width in the header of the app. On a phone held sideways the header is only
  the right column (from about 300 px) and stays one line with the sign: closer spacing, not leaving it out.
- **Help:** “Learn”, the notes and the quiz have their own part of the help page after the modes (`PARTS` in
  `src/help-guide.ts`); “?” leads there from each of them (`help.html#learn`, `#learn-notes`, `#learn-quiz`). A
  change of their controls changes that part and its pictures.
- **Start page** (`src/learn.ts`): the units by chapter, “Continue” with the unit last shown (only in storage,
  `lastUnit`), the whole notes and the quiz. Progress counts the questions of levels 1 and 2 last answered correctly,
  for a unit with only level 3 those (marked “In depth”), at most five per level.
- **Unit:** the steps are numbered (Read, Try, Test; Try only with experiments). Below 720 px width a switch shows either
  the text or the drawing; a link to a figure or “Show in the drawing” switches to the drawing, an action of an
  experiment does not, so that its observation stays in view. From 1000 px width the reading column takes a third,
  like each of the two drawings, and at least 400 px.
- **Toolbar of a unit:** one line from 720 px: “‹ Overview”, the choice of the unit (built like that of the group: ‹,
  list by chapter, ›), group or preset, “Elements”, “Object”, “Explore ↗”. No other switches, menus, “Share” or “Full
  screen” in a unit: they are in “Explore”.
- **⤢ in the reading column** (from 720 px): the column alone over the whole width. It stays from unit to unit, is
  neither in the link nor in storage, and ends when something acts in the drawing: a figure link, “Show in the
  drawing”, an experiment.

## Phone

A phone has less room, so it gets less, not a squeezed copy. Elsewhere in this file a layout rule “on the phone” means
a window below 720 px; this section is about the phone as a device.

- **What a phone is:** the device, not the width of the window: touch is the primary pointer and the shorter side of
  the screen is below 600 px (`@symcrys/app-kit`, `js/phone`; pages carry `<html data-phone>`). A tablet held upright
  and a narrow window on a laptop keep everything. Layout by width stays with media queries.
- **Held sideways: two columns** in “Explore” (`<html data-sideways>`, also checked against the orientation of the
  device, so a narrow split screen of a phone held upright stays upright). The drawing with its step buttons is fixed on
  the left at the full height; everything else scrolls on the right: header, controls, switch of the drawing, legend and
  texts. Panel A or B as chosen, no two drawings; “Explanation” and “Wallpaper” stand beside that switch; menus open as
  a sheet over the right column, ⓘ of the drawing over the left. Below 600 px width the logo is left out and the
  controls are smaller. Notes, quiz and help are read as upright.
  The web manifest sets no orientation, as it would bind tablets too. Whether the device is a phone is decided when a
  page loads (a foldable keeps it until the next load).
- **No units, no experiments:** “Learn” gives way to the notes and the quiz in the header; the first steps lose the
  step to “Learn”; the help page leaves both out (`phoneHelp`). A link to a unit or an experiment leads to the unit’s first
  section of the notes (`src/phone-scope.ts`).
- **“Explore” shows, it does not edit:** “Plane groups” as elsewhere; “Lattice and basis” with its presets only (no
  tools, no basis and lattice cards, no dragging, no transition into the design); “Design a pattern” is not offered,
  but a link with `m=design` (notes, quiz) shows its design without the choice of group. A stored design without a link
  opens “Plane groups”. No full screen.
- **One line of controls** above the drawing (upright): the mode (menu), the choice of group (in the same line from 360 px width)
  or preset (on a line of its own), and “View” with the switches, their options, “Lattice” and “Snap”
  (`src/phone-view.ts`).
  This menu is the exception to “there is no display menu”.
- **An explanation is read under its drawing** (upright): while one runs, the drawing with its step buttons stays at the
  top and is smaller; the switch, the legend and the text scroll (`css/index.css`).
- **Texts follow:** first steps, ⓘ explanations and help leave out what is missing or say that it is
  (`src/phone-scope.ts`). The pictures of the help are those of the larger screens.
- **Quiz:** questions and results; no progress per chapter and no counts on the levels. Answers are still stored, and
  the button to delete them stays.

## Toolbar, drawings and key data (family guide, section 5.1)

- **Heights:** from 720 px width the legend below the drawings has room for two lines and the cards below them have a
  fixed height, so the cards start at the same place in all modes. A longer legend takes a further line. While a pointer
  is down the legend keeps its height, so a slider or a motif stays under the finger while it is dragged. On the phone
  the legend of the modes with a basis has room for every preset from 320 px width; with more entries (asymmetric unit
  filled) it takes a further line and never scrolls. A row that does not apply stays in its place, hidden.
- **Toolbar** above the drawings: what is shown. The choice of group (menu, with ‹ and › for the previous and next
  one) or preset (with restore), the switches, the “Lattice” menu (“Plane groups”), “Reset” (in narrow windows in “☰ Menu”), “Share” and “Full screen”.
- **Menus by subject:** ▾ next to a switch holds the options of its subject (“Elements”, “Object”, “Asym. unit”); there
  is no display menu. A reset of one subject sits in its menu.
- **At the drawing:** what one does with it. In the header of the left drawing “2 × 2”, “Explanation” (“Plane groups”),
  snap and “show alone”; above the pattern “Wallpaper” and “show alone”. In the modes with a basis the tools (select,
  add, draw, erase, undo, remove, delete) are below the drawings.
- **One screen** from 1000 × 620 px: only the cards and the key data scroll, and the key data are a column on the
  right. Smaller windows scroll as a page, with the key data below. From 720 px the two drawings stand side by side.
- **Full screen:** the drawings with toolbar and tools; in the modes with a basis “Motif” opens basis and lattice over
  the drawings. “Back” stands at the right of the toolbar, where “Full screen” was.
- **First visit:** the sheet with the first steps of a mode opens by itself (only in “Explore”, not on the phone) and
  does not scroll the page. The button “First steps” stays until the card is closed with × or its last step is used; after a link, or a reload of a
  changed view, it offers the card without opening the sheet.
- **Narrow windows:** below 1000 px width (or 500 px height) “Reset”, language, light or dark, help and the offered first steps are in “☰
  Menu”; the areas stay in the header. On the phone (below 720 px) the mode is a menu (below 480 px in a second line of the header; on a phone as a device in the line of controls, see “Phone”), one drawing is shown with a switch
  above it, and “Share” (export, copy link) is absent.
- **Undo** for motifs and strokes, one history per mode, only for the session; group, lattice and display options
  are not part of it. A history belongs to one state object; preset, transfer and link start a new one.
  Choosing a group in the design keeps it and only discards states that exceeded the limit.
  Snapping to 15° on the rotation slider only with the pointer (arrow keys ±1°).
- **Delete buttons:** “Delete all motifs” (both modes with a basis) and “Delete all strokes” (design).
- **Snapping** is one state for all modes; in “Plane groups” it is inactive without an object.
- **Hints in menus and cards** only about the state, under locked elements only the reason in half a sentence
  (`LATTICE_FIXED` in `src/help-texts.ts`); explanations in ⓘ. What a tap on the drawing does is said by the legend.
- **One ⓘ per visible area** (each drawing, the key data, each card), none in menus and none on single elements.
  It explains the area; the controls in menus and toolbars are with the drawing they act on. No collapsible blocks
  of explanations in the cards (`SECTIONS` in `src/help-texts.ts`).
- **Menus:** the options stand openly under a plain heading; only the menu “View” of a phone folds its sections.
- **“Fill the asymmetric unit”** colours the unit and all its images alike; the unit itself is highlighted only by the
  switch “Asym. unit”.
- No hint “filling and zoom suspended” in the legend. “Images around the cell” without “(as ITA)”; the label
  and its tooltip name no standard.

## Drawing, explanations, zoom

- **Size of the object:** flag and comma are fixed in the lattice (`objectScale` in `src/drawing.ts`), in
  both panels, with zoom and with 2 × 2 cells in the same ratio. The margin grows until an object with its foot
  on the cell edge is fully visible, the same for every position.
- **Explanations in the symmetry diagram** (“Step by step”, “Build from generators”, “Origin of the elements”):
  object in a fixed size, no filled asymmetric unit in the diagram (it stays in the pattern), filling and zoom
  are suspended (`explaining` in `src/drawing.ts`) from the moment they are switched on; both stay set and act again afterwards.
- **Explanations in panel A:** in the header the menu “Explanation” with a choice of three buttons, at most one
  selected, a second click deselects; below the drawing a bar (◀ step *n* of *N* ▶, play, ×). The detailed text of a step
  is in the key data. The number of different places is shown where an image coincides, and in the last step.
  A selected explanation that is suspended stays selected; the bar names the reason, for unselected, locked ones
  the legend does. A link or storage with several explanations gives the start value for all.
- **Explanations on a tablet** (touch by the device used last, window from 720 × 620 px; `diagramAlone` in `src/frame.ts`): while an explanation
  runs in the full app, the symmetry diagram is shown alone, as if “show alone” were pressed; the button shows it and
  undoes it, and ending the explanation restores what was shown before. In portrait the lists below the diagram give way
  as well, and the diagram stays in place while a long text scrolls under it. Units, where the text has its own box,
  phones (upright or lying flat) and use with a mouse are not affected.
- **“Origin of the elements”:** state and link `derivation`, texts `src/derivation-text.ts`, calculation `src/derivation.ts`,
  control `explain-derivation`. A selected element (`explain`) exists only with it; links with `explain` need
  `derivation=1` (`tests/links-explanation.test.ts`). Without elements it is locked but stays
  selected, and the selected element is not drawn until the elements are on again. Without an element the bar
  shows the hint, with an element its name; play repeats the sequence.
- **Zoom and pan** (`src/zoom.ts`): both panels with mouse wheel or two fingers; no slider. “Show the whole drawing” (pattern: “Initial
  size”) appears at the bottom right of a drawing while it is zoomed; −, + and the value in % are there for the keyboard
  and show as soon as one of them has the focus. Panning panel A: dragging on empty space with “Select and drag”, two
  fingers, space + drag (also while drawing), arrow keys (`tabindex`). Panel B zooms about the centre of the cell,
  cannot be panned. Zoom in link and storage (`zoomA`, `zoomB`), the centre only in storage; a link leaves it,
  `zoomViewport` keeps it within the whole view. Range panel A 1–8, panel B 0.5–3, step 1.25. The two-finger gesture
  listens on the touched element because the panel removes elements when it redraws.

## Experiments

- In experiments on multiplicity the object lies, where possible, on a symmetry element inside the cell,
  not on its edge (`tests/walkthrough.test.ts`). Counting fractions is practised by the experiment “Counting fractions”
  (ch. 1); generated variants (positions in #108) are not commissioned.
- Each has a `chapter` (the one it mainly practises), per mode in the order of the chapters (“Mirror line
  or glide line” ch. 5).
- **“Design a pattern”:** one misconception each on the chosen group (one atom in *p*1 already has the
  symmetry *p*2), on the glide line (no special position), on centring (more images than operations of the
  point group) and on the orientation of a motif on a mirror line. An action stays in the mode (a
  change of mode ends the experiment). Atoms in the glide task with `bonds=0`.
- **Generated experiments** (`src/experiments.ts`): “At how many sites?” asks for the multiplicity for every Wyckoff position
  of every plane group (except p1); positions whose points always have an image on an edge or corner are left out (list: #108). The app
  chooses the point whose images lie furthest apart and away from the edge and from the other elements;
  coordinates as fractions with denominator 5, 8, 10 or 12; where the images are close, `os=0.5`.

## Calculation core symcrys

`symcrys` is the npm package of manganite/symcrys (Rust with WebAssembly) in a fixed version; Vite builds the
`.wasm` file in. The connection is in `src/core.ts`. Problems and ideas about symcrys are filed there as
issues; what is missing does not become a calculation in the app.

- From symcrys: operations, centring, generators, the kind of arbitrary operations and the line a
  reflection or glide reflection belongs to, symmetry elements, orbits,
  site symmetry, Wyckoff positions and points on them, snapping, corners and conditions of the asymmetric unit,
  the notation “Symmetry operations” of ITA (`describe`; *a* and *b* only for +½, otherwise *g* with a vector).
- In the app: presentation and texts, the form `{ R, t }`, the text of a line (`lineText`), the generators
  in the order of the app (centring last), the region that the conditions of the asymmetric unit
  allow (`src/asymmetric-unit.ts`, link `aup`), the determination of the group of a pattern
  (`src/determination.ts`, symcrys#376) and `pointGroup` (`src/symmetry.ts`).
- **Snapping** by the rule of symcrys: among the positions within the tolerance the one with the smallest multiplicity, among
  equal ones the nearest (distance per coordinate).
- **Cross-check:** `tests/ita2006.ts` and `tests/previous.ts`, compared in `tests/core.test.ts`, the line of an
  operation in `tests/derivation.test.ts`. `src/plane-groups.ts` holds only what symcrys does not have.
- **Order of the elements:** rotation points by coordinates, lines by direction, within that the one closest to the origin
  first (“Origin of the elements” names the first of each class).

## Data separate from code (family guide, section 9)

- Data files: `plane-groups.ts`, `symbols.ts`, `determine.ts`, `quiz-bank.ts`, `help-texts.ts`,
  `help-guide.ts`, `presets.ts`.
- `presets.ts` is an exception (construction helpers and expressions instead of literals), secured by
  `tests/structure.test.ts`. Lookup by identifier (`planeGroup(id)`, `preset(id)`) stays in the data file.
- In the code: shapes of the motifs and ornaments (`motifs.ts`, `ORNAMENTS`, `FLAG`), fonts in `sketches.ts`.
- `help-data.ts` is code: it puts together modes, first steps and experiments; app and help page take
  the list `EXPERIMENTS` from there.
- `derivation.ts`, `derivation-text.ts`, `text.ts` compose sentences from computed parts.

## Conventions

- **Storage:** service worker cache `plane-groups-`, state `plane-groups-appState`, quiz `plane-groups-quiz`, first
  steps `plane-groups-intro` (modes seen, e.g. `group,structure`), experiments `plane-groups-experiments` (stays on
  reset like the quiz), language `plane-groups-language` (stays as well), light or dark `plane-groups-theme` (stays as well;
  no entry: as the device). The prefix `plane-groups-` stays (common origin of the apps). If the format
  of the state changes, `STORAGE_VERSION` (`src/state.ts`) goes up and a state of another version is discarded; unknown
  values in `plane-groups-intro` do not count.
- **Link addresses** are an interface, not yet stable: a break is allowed (MINOR, CHANGELOG “Changed” with a
  note), old code for converting is dropped. The values are in `src/state.ts` (`TOGGLES`, `SHAPES`,
  `ZOOM_RANGE`, `ZOOM_A_RANGE`, `OBJECT_RANGE`).
- **Numbers from link and storage:** slider values (lattice, “Lattice and basis”, zoom, object and motif size) are set to
  the nearest valid value, rotation angles to 0° up to below 360°. `step` and `build` are integer choices:
  outside 0 … 25 and 0 … 20 respectively the start value. Coordinates beyond ±10⁶ (basis ±10³) likewise. New fields belong
  in `checkState` and `tests/roundtrip.test.ts`.
- **Bonds** from the periodic cell (`bondsBasis`): determined once per pair of the basis and carried over to the
  images.

- **Contrast of drawings** (WCAG 1.4.11): what is needed to understand a drawing reaches 3 : 1 in light and dark, by its
  fill or its outline. Below that may stay what only supports: the white rim of symbols, frames of the pictures, tints
  inside an outline, the wide band behind a line, the elements stepped back during an explanation, the auxiliary lines
  in quarters of the coordinate figure, and disabled buttons. A page reads the colours of its drawings when it draws
  them, so after a change of light or dark it draws again (`onThemeChange`).
- **Print** is always light: dark colours stand under `@media screen`, and `theme.ts` switches to light while printing
  so that the drawings are drawn again.

## Pitfalls

- Local tests with HTML fragments run in quirks mode; errors such as `<table>` in `<p>` only show in
  standards mode.
- **Tolerances of the determination** (`src/determination.ts`): positions with `TOL` = 10⁻⁴, metric with 10⁻⁹ relative; no
  larger tolerance of the metric. Translations of the smallest cell rounded to multiples of 1/*N*, origin solvable up to
  `TOL` (`tests/tolerances.test.ts`).
- Known errors in books: `docs/literatur.md`.

## Concepts

`docs/konzept-2d-app.md` and `docs/konzept-muster-entwerfen.md` (German) have a status header and are not
kept up to date. New decisions are recorded here, open points in the issues (e.g. #38).
