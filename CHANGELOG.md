# Changelog

All notable changes to the app are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the version numbers follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- A link with `#learn=1` alone opens the start page of “Learn” and leaves the group, object and
  switches of “Explore” as they are. On a phone it opens the notes.
- A link to the portal: the sign of symcrys at the right end of the header of the app, notes, quiz and help leads to
  symcrys.org in the chosen language. It is hidden while the device is offline, and very narrow phones do not show it
  in the app itself.

### Changed

- The step “Test” of a unit asks at most five questions per level and round, two or more of them generated where
  there are any, and new ones in each further round as long as there are any. Five different questions answered
  correctly complete a level (all of them where it has fewer); the start page of “Learn” counts accordingly. The quiz
  is unchanged.
- In windows below 1000 px width or 500 px height, such as a tablet held upright, “Reset” is in “☰ Menu” with the
  other tools of the header.

### Fixed

- On a phone or tablet, a swipe that starts on a drawing scrolls the page. It still drags the object or a motif,
  places a motif with “Add”, draws with the pen, and moves the section of an enlarged drawing of “Lattice and basis” or “Design a pattern”.

## [2.0.0] - 2026-12-30

First release of the app in this repository, at [symcrys.org/plane-groups](https://symcrys.org/plane-groups/). The
entries below compare with plane-groups 1.8.2, the last release before this repository was started, and include changes made on the way
to this release. Links, saved settings and learning progress of the 1.x app do not carry over.

### Added

- **Help on “Learn”:** a part of its own with numbered pictures: overview page, unit, the steps Read, Try and Test,
  the whole notes and the quiz. “?” leads there from “Learn”, the notes and the quiz.
- **Phone:** in place of “Learn” the header leads
  to the notes and the quiz; units and experiments are left to tablet and computer, and links to them open the text
  in the notes. The quiz shows no progress there. “Lattice and basis” only shows the presets, “Design a pattern” and
  full screen are left out (a design opened by a link is still shown), and one line above the drawing holds the mode, the
  choice of group and the menu “View” with all switches and options. While an explanation runs, the drawing stays at the
  top and its text scrolls under it. Held sideways, the drawing stays on the left and everything else scrolls on the
  right.

- **App icon and help in the headers:** notes, quiz and help page carry the app icon; notes and quiz have the “?” to
  the help page.
- **Help on a phone:** the texts on “Reset”, storage and the way back no longer name experiments or units.
- **Levels in sight:** “Test” in a unit has a switch for basics, application and in depth with the progress of each;
  the quiz page shows the progress per level. Both start with the first level not yet complete.
- **⤢ in a unit:** text, experiments and questions over the whole width; a figure shown in the drawing or an
  experiment brings the drawings back.
- **Two areas, “Explore” and “Learn”,** chosen in the header. “Learn” opens a start page with the 18 units by chapter,
  the progress per unit, “Continue”, and the ways to the whole notes and the quiz (link `learn=1`).
- **Patterson symmetry** in the key data of the plane groups, explained in its ⓘ and in the notes.
- **Short explanations on hover** for every menu button, header link and entry of the key data.
- **English and German:** the app starts in English, the button in the header switches to German, under the same
  address; `?lang=de` chooses the language with the link. Interface, units, help, quiz, notes and help pictures
  exist in both languages.
- **Light or dark:** a button beside the language button, on all pages. Without a choice the pages follow the
  device; the choice stays saved in the browser.
- **18 units:** the material in portions, each with a drawing, data on it, the sections of the notes, the experiments and the quiz questions.
- **Test address via Cloudflare:** every checked state of `main` goes to the test address including the notes PDF
  (`docs/cloudflare.md`).

### Changed

- **Units** are reached through “Learn” instead of a menu; their steps are numbered, “Overview” leads back to the start
  page and “Explore ↗” carries the drawing over. The unit is chosen like a group (‹, list by chapter, ›); the toolbar
  of a unit is one line with group, “Elements” and “Object”, everything else is in “Explore”. In a narrow window a
  unit shows its text or its drawing.
- **The menus “Practise” and “Units” and the header links to notes and quiz are gone.** Experiments are in the units
  and on the help page. The first steps still open by themselves at the first visit; a button “First steps” opens them
  until the card is closed or its last step is used, also after a link or reload.
- **One ⓘ per area** (each drawing, the key data, operations, positions, basis, lattice), none in the menus any more. It
  explains the area and its controls, including those in menus and toolbars. The collapsible “Explanations” in the key
  data are gone; their texts are with the areas they describe.
- “Lattice and basis” no longer adds “of ITA” to the conventional cell and the origin, in the key data, the help
  and the tooltip; the same for the note after the transfer to “Design a pattern”. The app names the International
  Tables as its convention in the footer.
- The key data no longer name the page of the International Tables. Texts on special positions, on “Step by step”
  and on the origin of the elements name the chosen symbol, flag or circle with comma.
- **Coordinates of equivalent points:** the column of the Wyckoff positions has this title, and the pairs of the
  general position are numbered like the symmetry operations, as in the International Tables. The notes
  (section 6.2) explain the rows: the operations of the site symmetry leave the first point in place, the others
  give the other points. The German notes say “äquivalent” for equivalent points.
- **Address:** the app is published at `https://symcrys.org/plane-groups/`. Saved settings and learning
  progress do not move from the old address. The preview picture of shared links is in English and shows this address.
- **Main language English:** the notes (`notes.html`, `notes.pdf`) are in English; the German ones are under
  `notes.de.html` and `notes.de.pdf`. The web manifest is in English, the installed app is called “Plane groups”.
- **Addresses and storage in English:** pages (`skript.html` is now `notes.html`, `hilfe.html` is now `help.html`),
  anchors in the notes and on the help page, parameters and values of the link addresses (e.g. `#m=eg` becomes `#m=group`) and the
  names of the entries in browser storage. Old links give the start state; saved states, progress and the
  language choice start afresh.
- **Technology:** the app is now written in TypeScript and built with Vite; symcrys and the shared code
  of the app family are packages (crystallography-common#174). Views and offline use
  stay the same.
- **Contrast of the drawings:** the lines of the given cells, cell outlines in the notes, the boundary of a condition
  of the asymmetric unit, the paths and intermediate images of the explanations and the bricks are darker (in dark
  mode: lighter), at least 3 : 1.
- **Notes, quiz and help** have background, cards, links and selected controls in the colours of the app.
- **New layout** of the full app: one view per screen. The header is one line with the modes. One toolbar holds the
  choice of group or preset (a menu with ‹ and ›), the switches with their options (▾), “Lattice”, “Reset” (a second
  click confirms), “Share” and “Full screen”. The legend below the drawings has room for two lines and takes a
  further one if needed, the cards have a fixed height; nothing moves while a slider or a motif is dragged.
- **Full screen** keeps the toolbar; in the modes with a basis “Motif” opens basis and lattice over the drawings.
- **Language button** labelled “DE” or “EN”. Titles and headings are set in the sans serif, the serif is for symbols
  and formulas only.
- **Phone:** header in one line with the modes as a menu and “Menu”, menus as sheets that leave the drawing visible;
  in landscape the drawing fills the height.
- **Explanations on a tablet:** while an explanation runs, the symmetry diagram is shown alone; in portrait the lists
  below it give way too, and the diagram stays in place while a long text scrolls under it.
- **Calculation core** on symcrys v0.20.0 (by way of v0.19.0): symcrys now also provides the point on a Wyckoff position (#198), the text and conditions of the asymmetric unit (#195) and the notation of the operations after the International Tables (#196), until now a transcription and calculation of the app's own. Nothing changes in the app.
- **Origin of the elements:** whether an operation belongs to a mirror line or a glide line comes from symcrys instead of from a calculation of the app (#194). The display stays the same.
- **Rules after the project standard** (crystallography-common#172): `AGENTS.md` and `GUIDE.md` instead of the previous `CLAUDE.md`, literature in `docs/literatur.md`. Nothing changes in the app.
- **Shared basis** on crystallography-common v0.27.1.

### Fixed

- **Menus of the toolbar:** the options stand under a plain heading; the arrow that hid them again is gone.
- **Fill the asymmetric unit:** all copies look alike. The unit itself is highlighted only by the switch “Asym. unit”.
- The titles of the drawings are no longer cut off (for example on a tablet held sideways).
- In a unit the tools stand directly below the drawings, as in “Explore”; in “Test” the next question follows the
  feedback, worded as in the quiz.
- The notes of a unit no longer show the header and contents of the whole page while they load.
- With a mouse the hint on the asymmetric unit says “click”; the quiz links to the source code of this app.
- **Narrow window and phone:** choosing an explanation, one of its elements or “Play” while the pattern is shown now
  brings back the diagram it is drawn in.
- **Phone:** the text of an explanation follows the drawings; the group menu has a “Close” button in landscape, where
  “Share” is hidden as in portrait; the help page no longer scrolls sideways at 320 px.
- **Copy link** says whether the link was copied.
- **Notes, Fig. 3.3b:** the figure and its link showed *c*2*mm* instead of the hexagonal *p*6*mm*; a link address now
  keeps enough digits of *b*/*a* for this.
- **English experiments:** two showed German answer buttons.
- **Step by step on a special position:** when an image falls on an earlier one other than the object itself, the text no
  longer claims that the operation leaves the object in place.
- **First load:** scripts and calculation core are delivered compressed again (`public/_headers`).
- **Printing from dark mode:** pages printed while dark is shown, above all the notes, come out in the light colours,
  drawings included, instead of as pale text on white paper.
- **Full screen:** the button that leaves it is at the right of the toolbar, where the button that opens it is, instead
  of at the left.
- **German explanations of the origin of an element:** for a rotation point the text says “er”, not “sie”.
- **List of symmetry operations:** the operation with the location of its element comes before the column “Effect on
  a point” (x, y → x̄, ȳ). Before, the images of the point stood under “Coordinates” and read as coordinates of the
  operations. Step by step, help and notes are worded accordingly. The two halves of a long list become one table where they
  do not fit side by side; step by step scrolls to the current row. The column heads of the operations and of the
  Wyckoff positions stay at the top while their card scrolls.

Taken over from plane-groups 1.8.3 and 1.8.4:

- **Origin of the elements:** negative parts of translations, glide components and rotation points stand in parentheses with minus and fraction signs, *t*(½, −½) instead of *t*(½, -1/2).
- **Keyboard and screen reader:** if a button locks itself with its own action or disappears, the focus moves to a suitable free button instead of being lost.
- **Quiz:** holding the Enter key while answering skipped the feedback.
- **First steps:** after an action the focus moves to “Next” or “Done”.
- **Quiz:** “Start quiz” stays locked until the quiz is loaded; an early click reloaded the page.
- **Quiz questions** on the operation behind x̄ + ½, y and x + ½, ȳ + ½ ask what an operation does with each point x, y
  instead of what “the coordinates” describe.

In this repository:

- **Help, notes and hints** name the controls as they are in the app: the help describes the toolbar, the menus and the
  “Share” menu instead of a side bar and export buttons; the notes and the hints under disabled controls use the labels
  “Elements”, “Object” and “Asym. unit”.
- **German notes,** section on viewing directions: the names of the International Tables (secondary and tertiary
  symmetry directions), as in the English ones.
- A running quiz is kept in the tab as the keys of its questions and numbers only, no texts; anything that does not
  match the questions of the app is discarded. A quiz that is running during the update starts over.

### Removed

- **Point group without a link:** the point group of a plane group no longer links into the app “Stereographic
  Projection”. The outlines of the forms shown there mostly have a different symmetry, and the link mixed point
  groups of the plane with point groups of space.

## [1.8.2] - 2026-12-24

The app calculates with the calculation core symcrys for the first time. Visibly, snapping near intersections changes; link addresses and storage stay the same.

### Changed

- **Calculation core** symcrys v0.18.1 (Rust, as WebAssembly; crystallography-common#171, #187): operations, symmetry elements, Wyckoff positions, orbits, site symmetry, snapping and the corners of the asymmetric unit of the 17 plane groups come from symcrys (`lib/kern/`, `js/kern.js`). The earlier calculation and the transcription of ITA (2006) remain in the tests as a cross-check. Needs Safari or iPadOS 16.4 or later. On the first visit the app additionally loads the calculation core, about 1.3 MB (compressed); after that it comes from offline storage as before.
- **Snapping** (#187): if several special positions are within reach, the one with the smallest multiplicity applies, among equal ones the nearest. If two lines are within reach, for example near an intersection, the object therefore mostly jumps to the nearer one; before, the position with the fewest free parameters applied, among equal ones the one named first in the list of ITA. On the lines *x*, 2*x* and 2*x*, *x* (*p*3*m*1, *p*6*mm*) the point also lands slightly differently and is caught from a somewhat greater distance.
- **Drawings and “Origin of the elements”:** at intersections another line can lie on top; the list of elements can be ordered differently and names a different equivalent glide line in *p*3*m*1 and *p*6*mm*. The contents are the same.
- **Shared basis** on crystallography-common v0.26.0: tools for the new package of symcrys.
- **README:** “Versions and releases” refers to the family guide, section 9, for which part of the version goes up (crystallography-common#167).

## [1.8.1] - 2026-11-22

Easier to find: titles with the terms people search for, plus canonical address, preview of shared links (Open Graph) and structured data in the head of every page (shared basis crystallography-common v0.25.0). Operation, contents, link addresses and storage stay the same.

### Changed

- **Findability** (crystallography-common#164; family guide section 9): titles with the terms people search for: “Symmetrie in der Ebene – die 17 Ebenengruppen interaktiv” (“Symmetry in the Plane – the 17 plane groups, interactive”), notes, quiz and help with “– die 17 Ebenengruppen” (wording by Thomas, 22 November 2026); the descriptions of notes and quiz name the determination of the plane group, that of the notes shortened (at most 160 characters); in the head of every page canonical address, Open Graph for the preview of shared links (picture `icons/vorschau.png`, the preview picture of the repository, in the offline list) and structured data (JSON-LD, schema.org `LearningResource`), checked in `tests/common.test.mjs`. Link addresses and storage stay valid.
- **Shared basis** on crystallography-common v0.25.0 (by way of v0.24.0): check of the head (`tools/common/kopf-pruefen.mjs`); taking over the calculation core symcrys with `sync.mjs --kern` (no effect yet for this app, symcrys-ts#31).

## [1.8.0] - 2026-11-15

Notes with section numbers and references as links (shared basis crystallography-common v0.23.0); touch targets and hit circles according to the device last used, also on laptops with a touchscreen; tooltips checked in the browser run.

### Changed

- **Shared basis** on crystallography-common v0.23.0: section numbers in the notes in headings, table of contents and PDF, references such as “section 4.5” as links (a single one with its title, in lists the title as tooltip), checked in `tests/skript.test.mjs`; references such as “next section” now name the number (1.3, 1.5, 2.3, 2.4, 4.2); touch targets and hit circles on the drawing according to the device last used, also on laptops with a touchscreen; wide indent of the experiments only for two-digit numbers; tooltips of all visible controls per mode in the browser run (`tools/entwurf-pruefen.mjs`); pictures of the help page with numbers to the left of the building blocks; in the README the procedure for when the deploy fails while loading the artifact.

## [1.7.0] - 2026-11-15

Help page as a guide to using the app: overview, concepts of use, per mode sidebar, both panels and key data with numbered pictures, instructions, experiments, typical questions; every ⓘ points to the matching place; tooltips instead of `title`. README with pictures of the features; shared basis v0.22.0. Link addresses and storage stay valid.

### Added

- **Help page as a guide** (crystallography-common#114, decisions by Thomas, 15 November 2026): overview (purpose, parts, modes, layout of the app), concepts of use, per mode sidebar, panels and key data for reference with numbered pictures, the first steps and four further instructions (having a group explained step by step, asymmetric unit through its conditions, building a structure and determining its group, drawing a pattern), the experiments, eight typical questions and finally link, storage, offline, export, devices and keyboard. Texts in `js/hilfe-anleitung.js`.
- **Reference from ⓘ:** every ⓘ explanation ends with “More in Help” at the matching place of the mode.
- **Experiment from the help page:** starts in the right mode and without the “First steps” card beside it.

### Changed

- **README:** new screenshot, the features arranged by mode, each with three pictures from the app, plus notes, quiz and help page in pictures. The pictures are made by `tools/readme-bilder.mjs` from views of the app (new).
- **Tooltips instead of `title`** (gaps in the rule, family guide 5.3): choice of group in “Plane groups” and “Design a pattern”, motifs and kinds of atom, “set”, conditions of the asymmetric unit, link to the point group, “view in the mode “Plane groups””; new the cell / pattern toggles on the phone. The native `title` did not appear on the iPad and, for motifs, appeared beside the tooltip of the row.
- **Shared basis** on crystallography-common v0.22.0: help page as a guide, shared texts, references from ⓘ.

## [1.6.0] - 2026-11-15

Experiments extended: “Counting fractions” in “Plane groups”, four new ones in “Design a pattern”; experiments arranged by chapter where on average at least 2 fall to a chapter (“Lattice and basis” stays flat); shared basis v0.21.0. Link addresses and storage stay valid.

### Added

- **Experiments extended** (#109, #108, Thomas, 13 and 15 November 2026): “Counting fractions” in “Plane groups” (flags on an edge and a corner of a square cell, corner of the hexagonal cell with ⅙ and ⅓). In “Design a pattern” four new ones, six in all: “One atom in *p*1” (every lattice has 2-fold rotation points; the same pattern in *p*2), “Atom on the glide line” (no special position), “Centred cell, more images” (*cm*: four flags per cell) and “Mirror symmetric, but across” (orientation of a motif on a mirror line).

### Changed

- **Shared basis** on crystallography-common v0.21.0: experiments are arranged by chapter only if on average at least 2 fall to a chapter; “Lattice and basis” therefore stays flat (8 experiments in 5 chapters), “Plane groups” and “Design a pattern” are arranged, the same in the app and on the help page.
- **Experiments by chapter** (crystallography-common#107): every experiment names its chapter; the list is arranged by it as soon as a mode has 6 experiments and on average at least 2 fall to a chapter (shared basis v0.21.0, above). The order in “Plane groups” now follows the chapters: “*p*3*m*1 or *p*31*m*” and “Mirror line or glide line” (ch. 5) come before “General and special position” (ch. 6); “Mirror line or glide line” refers to section 5.2 instead of to the guiding questions. The help page is arranged the same way.
- **Notes, section 1.3:** the share of a corner is its angle divided by 360° (rhombus with 60° and 120°: ⅙ and ⅓).

## [1.5.0] - 2026-11-13

Operation at panel and key data: explanations (“Step by step”, “Build from generators”, “Origin of the elements”) in the header of the symmetry diagram, only one at a time, with a bar below the drawing; zoom and pan in both panels instead of magnifier and slider; “Continue in …” in the key data; hints of the sidebar in ⓘ, which now also appears with the mouse; the subtitle of panel A wraps correctly at 1024–1100 px; shared basis v0.20.0. **In old links `lupe`, `zoom`, combinations of `schritt`, `aufbau` and `herkunft` and `erkl` without `herkunft` no longer apply (start value); saved states are discarded.**

### Changed

- **Zoom and pan instead of magnifier** (#162, family guide 5.1, decision by Thomas, 13 November 2026): both panels zoom with the mouse wheel, two fingers or −, + and fit in the panel header (on the phone with two fingers only); the symmetry diagram or the structure up to 8 times. The view of panel A is moved by dragging on empty space with “Select and drag”, two fingers, space + drag (also while drawing and erasing) and the arrow keys. The magnifier and the slider “Magnification of the pattern” are dropped. **Link and storage:** new keys `zoomA` and `zoomB` (before: `lupe` and `zoom`); the centre of the view is only in storage. Old links with `lupe` or `zoom` and saved states no longer apply (start value).
- **Explanations in panel A** (#162, family guide 5.1, decision by Thomas, 13 November 2026): “Step by step”, “Build from generators” and “Origin of the elements” are chosen in the header of the symmetry diagram, only one at a time; a bar below the drawing steps through them (◀ ▶, play, ×) and names the reason when the explanation is suspended. The sections “Step by step” and “Build from generators” of the sidebar are dropped, as are the buttons in the box of the key data; the build-up now has its own box there. The explanations exclude each other: a link or saved state with two of them (`schritt`, `aufbau`, `herkunft`) no longer applies and gives the start value for all; so does an element (`erkl`) without `herkunft=1`. For “Origin of the elements” the bar names the chosen element, “play” repeats its derivation. In the box of “Step by step” the line “images so far …” is dropped; the number of different places is shown where an image coincides.
- **Panels of equal height:** side by side, symmetry diagram and pattern start at the same height, and both panels are equally tall, also when the header of the symmetry diagram has two lines. In the header of both panels the export is at the far right, the zoom before it. The legend no longer says “filling and zoom suspended …” (the locked buttons show it); “Images around the cell” without “(as ITA)”, the tooltip names ITA.
- **“Continue in “Design a pattern”” in the key data** (#162, family guide 5.1, decision by Thomas, 13 November 2026): the button stands with the determined group next to “view in the mode “Plane groups””, with the reason (when locked) or the consequence below it; the section “Continue editing” of the sidebar is dropped.
- **Hints of the sidebar into ⓘ** (#162, family guide 5.2): under locked lattice sliders and groups only the reason remains, in half a sentence (e.g. “γ is fixed in the rectangular system.”); the explanations on “Lattice”, “Fill the asymmetric unit” and on the limit of 48 images are in the ⓘ of the section. Introductions in ⓘ and tooltips without “tap”, because ⓘ now also appears with the mouse; the help page names ⓘ next to the tooltips.
- **Shared basis** on crystallography-common v0.20.0: the ⓘ on headings appears on all devices, also with the mouse (crystallography-common#140), and never wraps alone onto a new line; with the mouse its hit area is 28 px. Family guide 5.1 (explanation sequences, zoom and transitions between modes belong in the panel) and 5.2 (reason under a locked element in half a sentence); the app follows with #162.

### Fixed

- **Header of panel A** (#162): at window widths of about 1024–1100 px the subtitle in “Plane groups” ran under snapping and magnifier; it now wraps below the title.

## [1.4.0] - 2026-11-12

Sidebar and panel rearranged: toolbar as symbols above panel A, undo for motifs and strokes, “Delete all motifs”, snapping in all modes, export as a button with a menu, instructions in ⓘ and in the legend; shorter tooltips; experiments in “Design a pattern” stand on their own; narrower isosceles triangle; determination for lattices just next to a special one; shared basis v0.19.0. Link addresses and storage stay valid.

### Changed

- **Sidebar and panel** (crystallography-common#130, decision by Thomas, 12 November 2026): the sidebar says what there is; above panel A is what you do on the drawing. On a laptop the sidebar in “Lattice and basis” is 1188 instead of 1515 px tall, in “Design a pattern” 1227 instead of 1799 px, with “Basis” collapsed 739 and 778 px.
  - **Toolbar in panel A as symbols:** select and drag (arrow), add (+), draw (pen), erase (eraser); next to them the actions undo, “Remove the selected motif”, “Delete all motifs” and in the design “Delete all strokes”; snapping (magnet) and magnifier as switches next to the title, in all modes. The section “Draw” and the buttons “Remove” and “Snap” in the sidebar are dropped, as is “Snap to special positions” under “More options”.
  - **Undo for motifs and strokes:** one history per mode (up to 50 steps, only for the session) for adding, dragging, removing, deleting, properties of a motif, stroke and erasing; group, lattice and display options are not part of it. A new preset, a transfer and a link start a new history; after choosing a group in the design it remains, without states that would give too many images under the new group. Until now “Undo” only took back strokes, without history (after reloading) the last stroke.
  - **New “Delete all motifs”** (request by Thomas), “Delete everything” is now called “Delete all strokes”.
  - **Snapping** is one switch for all modes; `rast` is now also in the link of “Lattice and basis” and “Design a pattern” (until now snapping there applied only for the session). Old links stay valid.
  - **Choice of motifs as a grid** with up to 6 buttons per row, the name of each row as a small heading above it.
  - **“Mirrored” and “With joint” are absent** where the motif does not have the property, instead of locked with a reason.
  - **Instructions** from the sidebar into the ⓘ explanations and the legend of panel A; only hints on the state remain in the sidebar (e.g. locked groups, locked lattice sliders). The tooltips of the panel are shorter.
  - **Export as one button with a menu** (“Export ▾”: copy (PNG), save SVG file, save PNG file) above both panels.
- **Shared basis** on crystallography-common v0.19.0: column of the crystal systems in the choice of group 78 instead of 86 px (no visible effect here); family guide 5.3 on tooltips and experiments.
- **Shared basis** on crystallography-common v0.18.0: family guide “Sidebar and panel” (#130), export as a button with a menu, buttons as symbols.
- **Tooltips shortened** (#152, feedback by Thomas, 12 November 2026): they now name only the function or a necessary detail, without repeating the label and without reasons (family guide section 5.3); a test now checks that every control with an `id` in `index.html` has one and none is longer than 120 characters.
- **Experiments in “Design a pattern”** (#152): each stands on its own. “Motif on a rotation point” starts with the flag on the rotation point; “Same motif, different group” first asks about the flag in *p*4, then in *p*4*mm* (before, it presupposed the end of the other experiment). Likewise “Rotating a motif” in “Lattice and basis” names the starting position itself. The saved progress of the experiments is kept.
- **Shared basis** on crystallography-common v0.17.0: the path of an existing Chromium for the tools is called `CHROMIUM_PFAD` instead of `KONTRASTE_CHROME` and now also applies to the notes PDF (`tools/skript-pdf.mjs`; crystallography-common#125). Own tools: `tools/entwurf-pruefen.mjs` now reads `CHROMIUM_PFAD`.
- **Isosceles triangle narrower** (#136, request by Thomas, 12 November 2026): the apex is now about 28° instead of 47°, so that the motif is clearly distinct from the equilateral triangle in the choice. Affected are all pictures with this triangle: triangle example (notes Figs. 1.6, 4.8, 8.2a–8.4a, quiz pictures on them, help pictures), Figs. 3.1 and 3.6. Link address and determination stay the same (the points still lie symmetrically about their own mirror line).
- **Hint on the transfer into “Design a pattern”:** it now also warns when the current design has only strokes (the transfer replaces them).

### Fixed

- **Rotation slider with the keyboard** (crystallography-common#130): with snapping switched on the angle also snapped to 15° with the arrow keys, a step from 0° to 1° jumped back to 0°. Now it snaps only when dragging with the pointer.
- **Selecting without moving:** a click to select moved a motif lying outside the cell (e.g. in presets) into the cell and thereby changed basis and link. Now that happens only when the motif is dragged.
- **Choice of motifs:** the button of the flag showed only the pole; now every motif sits with the centre of its outline in the field (#136).
- **Determination for lattices just next to a special one** (#126): link values whose lattice lies less than 10⁻⁶ next to a special one gave the higher system, e.g. *b*/*a* = 1.732, γ = 150° *c*2*mm* instead of *p*2 (there the deviation acts only quadratically); in the grid of the link that is 43 values. The tolerance of the metric now only absorbs rounding errors (10⁻⁹ instead of 10⁻⁶). The cases could not be reached with the slider.
- **Superstructures with positions from the link** (#126): if the given cell is larger than the smallest and the positions have 6 digits (link), the determination often gave a group that was too low, or none. The translations of the smallest cell are now rounded, the origin is searched up to the tolerance of the positions.
- **Cell with rounding errors** (#125): the error was already fixed with 1.3.0 (there under “Centred lattices”); new is a test with the cases from the issue.

## [1.3.0] - 2026-11-12

Note: with this release link addresses and saved states change (break, MINOR): **old links no longer apply** (details under “Changed”). Link and storage are not stable during development.

### Added

- **Bricks with and without joint** (#136, request by Thomas, 12 November 2026): the brick is now a 2 : 1 rectangle, its size half the length; in the running bond (*a* = *b* = 1) size 0.5 fills its grid without gaps, so closed tilings can be built. New is the switch “With joint” (brick only): the rectangle shrinks all round by 5 % of the length, the joints are equally wide everywhere. The presets “Brickwork and paving” and the figures in the notes look as before (a test checks the corners), but now carry size = half grid length (running bond 0.5 instead of 0.475) and the switch. Link address: optional last field `f` per motif in `basis=`. **Note:** an old link or storage with bricks (size 0.95 · half grid length, without `f`) now shows shorter bricks without joint; the format stays the same, `SPEICHER_VERSION` too (as for the flag in 4a). The edge midpoints of the brick are points of their own in the determination, so that it is right for gapless bricks (otherwise *p*4*mm* instead of *c*2*mm* in the running bond). Texts (tooltip) new, to be checked by Thomas.
- **Slider of the motif size logarithmic** (#136, request by Thomas, 12 November 2026; no break: link and storage still carry the size): the slider “Size” in “Lattice and basis” and “Design a pattern” still runs from 0.02 to 1, but logarithmically (250 steps of 1.6 % each). The range of atoms (about 0.05 to 0.2) thus takes a good third of the slider instead of 15 %. The size is rounded to three significant digits. Tooltip new, to be checked by Thomas.
- **Bonds (nearest neighbours) in the mode “Design a pattern”** (#136, request by Thomas, 12 November 2026; no break of link and storage: new field, start value on): the switch from “Lattice and basis” is now also under “Show” in the design. It connects atoms (motif “Atom”) at the smallest distance, across all images of the group, in panel A and in the pattern; so particular lattices (graphene, kagome …) can be built deliberately. The transfer from “Lattice and basis” takes over the choice. Link key `bind` (written only at `0`). Pictures in notes and quiz still draw without bonds. Text of the tooltip new, to be checked by Thomas.
- **Drawing in the mode “Design a pattern”** (#136, step 5; no break of link and storage: new field with start value): the tools “Draw” and “Erase”, “Undo” and “Delete everything” are now there, combinable with motifs. Every stroke has a colour from the same choice as the motifs (kind of atom; mirror images without a colour of their own), when erasing the parts keep their colour. The strokes are in browser storage, not in the link address. Texts (hints, tooltips, ⓘ explanation) new, to be checked by Thomas.
- **First steps and experiments for “Design a pattern”** (#136, step 4c): three steps, plus “Motif on a rotation point” (replaces the one of the same name from “Lattice and basis”, which was dropped with “Hold the symmetry”) and “Same motif, different group”. New preset “Tendrils” (*p*6) under “Patterns”.
- **Ornaments as motifs, bundled choice of motifs** (#136, step 4a; #104; no break of link and storage): leaf, drop and tendril now also exist as motifs in “Lattice and basis” (chiral like the flag, so can also be placed mirrored; each alone has the symmetry 1 of its own, a test checks it). The choice is no longer a menu but one row per own symmetry with small pictures: atom, without symmetry of their own, rotational symmetry only, with mirror symmetry; name and point group are in the tooltip and in the name of the button for assistive technology, the ⓘ of the basis names the rows. As shape of the object in “Plane groups” the ornaments remain for now (they go only with the rebuild of the notes, part 4c).
- **Mode “Design a pattern”** (#136, step 4b; #121): the third mode, for designing your own patterns in a given plane group, the way crystal structures are described: choose the group (buttons per crystal system), place, drag, rotate, mirror and remove motifs; every motif appears at once with all images of the group, also when you grab an image instead of the first motif; motifs snap to rotation points and mirror lines. Group and cell stay fixed as in VESTA, the app does not determine the symmetry of the pattern; the key data show, like an atom list, per motif Wyckoff position, site symmetry and number of images per cell. A change of group keeps the motifs and rebuilds their images; the lattice follows the crystal system of the group (*b*/*a* and γ in the range of the sliders). Coinciding images: identical images appear once, different ones all remain (a flag on a rotation point shows all rotated images on top of each other); if the own symmetry of a motif does not fit the site symmetry, the key data name the superimposed images (in a crystal that would be disorder). From “Lattice and basis” the button “Continue in “Design a pattern”” carries over with the determined group; if the conventional cell or the origin differ, it converts the structure and names that in the key data. At most 48 motifs, each representative counted with the multiplicity of the general position. Link address: `m=entwurf&g=<symbol>` with `ba`, `gamma`, `basis=` (one representative per orbit), `el`, `ae` and the keys of “Display”.
- **Help page:** the mode “Design a pattern” is in the list of modes (first steps and experiments: see below).
- **Mirroring motifs** (#121, groundwork for “Design a pattern”): in the mode “Lattice and basis” flag and pinwheels can be placed as mirror images with “Mirrored” (mirrored before the rotation, for the flag, at the pole). So patterns with mirror and glide lines can be built from chiral motifs too. For the other motifs the switch is locked because their mirror image is the same motif. The key data name mirrored motifs. Link address: optional last field `m` per motif in `basis=` (without `m` not mirrored).
- **“Display”, filling and magnifier in both modes** (#136, step 3): the mode “Lattice and basis” now has the section “Display” as in “Plane groups”: colour symmetry elements by viewing direction (panel A and pattern), symmetry elements in the pattern, pattern as wallpaper (without cell and elements; the motifs keep their colours), fill the asymmetric unit of the determined group (panel A and pattern; locked without motifs, with reason) and the magnification of the pattern. The **magnifier** above the symmetry diagram or the structure also acts there: double magnification around the chosen motif, or around the centre of the cell if none is chosen; while dragging the view stays put. The link has the same keys as in “Plane groups” (`farb`, `mel`, `tap`, `fuell`, `lupe`, `zoom`).

### Changed

- **Notes, help page and tooltips on drawing in the design** (#136, step 6): the boxes “In the app” in ch. 6 and 7 name “Draw” in the mode “Design a pattern” (it no longer exists in “Plane groups”); tooltip and ⓘ explanation of the mode name strokes; pictures of the help page made anew. Texts to be checked by Thomas.
- **“Draw your own” is dropped in “Plane groups”** (#136, step 5; note: strokes from “Plane groups” saved in the browser are lost, the link address never had them): draw, erase, undo and delete everything have moved into the mode “Design a pattern”. “Plane groups” keeps the filled asymmetric unit (“Display”). The fields `zeichnen`, `radieren` and `striche` of the state are dropped.
- **Ornaments only as motifs** (#136, step 4c; note: old links and saved states with `form=blatt`, `tropfen`, `ranke` show the flag again): in the mode “Plane groups” leaf, drop and tendril no longer exist as shapes of the object, only as motifs in “Design a pattern” and “Lattice and basis”. The figures with ornaments in ch. 7 and 9 of the notes and one quiz question show the new mode, Figs. 8.2f to 8.4f the preset “Tendrils”.
- **Break of link and storage** (#136, step 4b, MINOR; link and storage are not stable during development, family guide section 8): “Hold the symmetry” in “Lattice and basis” has moved into the mode “Design a pattern” (switch, section, choice of group, the link key `sg` and the storage field `festeGruppe` are dropped; the two experiments “Motif on a rotation point” and “More symmetry by chance” and the first-steps step for it are dropped, the new version follows in 4c). Old links with `sg=` open the structure without a held group. The storage version goes up to 3: a saved state with v2 is discarded. Coinciding images follow the new rule (all different ones remain, before only that of the identity). The paragraph of the notes on this is adapted, the new version of the chapters follows in 4c.
- **Flag with its foot on the position** (#136, step 4a; note: saved structures and links with flags in “Lattice and basis” shift by one unit): the flag now sits as in “Plane groups” with its foot on the position and turns about it, instead of about the centre of the pole; the ornaments, however, about their centre.
- **“Display” for all modes** (#136, step 3; no break of link and storage): the section is now at the bottom of the sidebar of both modes. “Fill the asymmetric unit” moved from “Draw your own” into “Display”; the magnification of the pattern under “Show” in “Lattice and basis” is dropped, it is in “Display” (same field `zoom`). The symmetry elements in “Lattice and basis” are now coloured by viewing direction by default as in “Plane groups” (can be switched off with “Colour by viewing direction”); figures in notes and quiz stay as they were. The magnifier is a switch of its own above the symmetry diagram or the structure and no longer belongs to the group “Draw, erase”.
- **Removal for the mode “Design a pattern”** (#136, step 2; crystallography-common#126): “Break the symmetry” in the mode “Plane groups” is dropped (switch, key data on the remaining symmetry, colours by orbit); there only lattice and object within the crystal system change now. The mode “Lattice and basis” keeps the free lattice. The extinctions are dropped altogether (column of the Wyckoff table, section in the key data, data and calculation, box in ch. 6 of the notes); they belong in the diffraction app (crystallography-common#73). One lattice range for all modes: *b*/*a* 0.5–2, γ 60–150° (until now in “Plane groups” 0.6–1.6 and 95–125°); in “Plane groups” the metric can thereby happen to be higher than that of the system (e.g. *b* = *a* in the rectangular system), the group stays the chosen one. Legacy cleaned up: the parameter and the state `warum` are called `herkunft` (link `herkunft=1`, file `js/herkunft-text.js`), and the first steps no longer read the value “1” from v1.0 as “eg”. **Old links with `brechen=1` or `warum=1` and the state saved by the app so far no longer apply:** the version of the storage format goes up to 2, an older state is discarded (start state); quiz progress and experiments are kept.
- **Island as a rounded rod:** the motif “Island (elongated)” (2*mm*) has, instead of an ellipse, the shape of the nanomagnets in artificial spin-ice and toroidal lattices: a rod with semicircular ends, length to width about 3 : 1 (cf. J. Lehmann, *Toroidal Order in Magnetic Metamaterials*, Springer Theses 2022, Fig. 6.2, p. 118). Colour, size, symmetry and link address stay; affected are the spin-ice presets, notes Figs. 3.1, 3.2c, 3.4b and 3.5b and the quiz pictures of question bs-2-01 and of the generated questions on spin ice (generator `struktur`), also in the Moodle export.
- **Contrasts in figures** (#114, family guide section 5.4): labels reach 4.5 : 1, light and dark. The axis names *a*, *b*, *a*′, *b*′ in the mode “Lattice and basis” have a halo in the paper colour and stay readable on motifs (notes Figs. 7.4, 7.7, 8.4). In “Origin of the elements” only the paths of the two partial operations are dimmed in the overall view, no longer their letters (notes Figs. 4.6, 4.7b). In the notes the names of the cells in Fig. 1.3 have a halo.
- **Shared basis** on crystallography-common v0.16.0: hints for mouse or touch follow the device last used, ⓘ appears from the first tap (crystallography-common#114); the list of experiments is indented a little further (room for two-digit numbers). The arrangement of experiments by chapter (crystallography-common#107) and the check of the tooltips are ready but not yet switched on here.

### Fixed

- **CI, deploy and release without apt** (crystallography-common#128): the browser for the notes PDF is installed without `--with-deps`, that is, without system packages through `apt`; on 11 November 2026 the jobs failed several times because the runner could not reach the package sources of Ubuntu. All characters of the notes outside the own fonts are covered by the DejaVu font of the runner (checked in CI).
- **Centred lattices in “Lattice and basis”:** if the given cell already is the conventional one, the structure no longer shows a second cell *a*′, *b*′, also when the determination returns it as 0.9999999999999999 times because of rounding errors (for *cm* and *c*2*mm* from self-built structures).
- **Shared basis** on crystallography-common v0.15.1: tooltips also appear on laptops with a touchscreen when working with mouse or keyboard (before, they stayed away when the browser reported the touchscreen as the primary pointing device; crystallography-common#114).

## [1.2.0] - 2026-11-08

Help page with the first steps as illustrated instructions and the list of experiments; section “Experiments” with fixed and generated learning experiments, progress as in the quiz; notes ch. 8 “Determining plane groups” with quiz questions, Conway signature as a chapter of its own, 9; glide reflection more precise in the notes; quiz after the cross-check; choice of mode with the keyboard; one check for link and storage; announcement of symbols for screen readers and contrasts after WCAG 2.2; shared basis v0.15.0.

### Added

- **Help page** (crystallography-common#24, #56): “?” in the header now leads to the page `hilfe.html`, built like the notes. Per mode the first steps as instructions, each step with a picture of the operation (a detail, with the control framed) and “Show in the app”; then the experiments as a list with their question and “Try in the app”, which opens the app and starts the experiment. The first steps still appear in the app on the first visit of a mode, “?” no longer opens them. Pictures are made by `tools/common/hilfe-bilder.mjs`; a test checks that pictures and pictured controls are there.

- **More experiments** (#109): per mode now 8 fixed ones instead of 3 (plus, in the mode “Plane groups”, the generated tasks on multiplicity), each on a typical misconception, ordered after the chapters of the notes; the generated tasks now come directly after “General and special position”. “Plane groups”: where a glide reflection leads (*pg*), two reflections give a translation (*pm*, with “Origin of the elements”), rotation points of different order in *p*6 (3- and 2-fold from the 6-fold one and the translations), point group of a plane group (*pg* → *m*, *p*4*gm* → 4*mm*), *p*3*m*1 or *p*31*m* (do all 3-fold rotation points lie on mirror lines?). “Lattice and basis”: counting lattice points in the centred cell (4 · ¼ + 1 = 2), removing motifs (*p*4 → *p*2, a subgroup remains), offset rows (*p*2*mm* → *c*2*mm* → *p*2), square metric without 4-fold rotation points (running bond), colour belongs to the pattern (h-BN → graphene). A test checks the statements against the app.
- **Quiz questions on ch. 8 “Determining plane groups”** (#102): six questions of level 1 and five of level 2 on the four learning goals: guiding questions and diagram (highest order, pattern “Pinwheel”), the pairs *p*3*m*1/*p*31*m*, *p*4*mm*/*p*4*gm*, *c*2*mm*/*p*2*mg*, typical mistakes (colour overlooked for h-BN, mirror instead of glide line, overlooked rotation points in the running bond) and cell and position of the elements (*c*2*mm*, origin of *p*2*mg*, the elements of *p*4*mm*, whose position only belongs to the result). Plus the generator `leitfragen` (level 2): a pattern is described by the answers to the guiding questions, the group is asked for; one question per group, distractors are the groups that differ least, the hint names their differing answer. A test reads the description independently and checks path and hints against the symmetry elements. Ch. 8 is now in the chapter choice of the quiz, the notes link “Check the learning goals in the quiz” (levels 1 and 2). The questions name the flow chart and the guiding questions explicitly instead of by numbers or branches, so that they are understandable without the notes beside them. All questions and the generator are approved by Thomas.
- **Link between ch. 8 and ch. 9** (#85): ch. 8 ends with a transition to the Conway signature as a second way to the same 17 groups; in the key data “Conway signature” leads into the notes (ch. 9).
- **Generated experiments** (#109, crystallography-common#92): “At how many sites?” keeps setting new tasks on multiplicity, like the generators in the quiz; at the end is “New task”, in the list ↻. Every Wyckoff position of the plane groups from p2 on whose images can lie inside the cell: general, on a mirror line, on a rotation point, also with mirror lines (33 tasks; positions on edges and corners are left out, among them all 6-fold points). The object lies so that the images are well separated and a general point is not on a glide line; where it gets tight, the task shows the object half as large. Solution through multiplicity times order of the site symmetry. Code in `js/experimente.js`; a test checks every task against the app.
- **Progress of the experiments as in the quiz** (crystallography-common#91): the list remembers for each experiment whether all guesses were right last time (✓) or it was only played through (○), also after reloading, with overview and “Delete progress”. “Reset all settings” leaves the progress as it does the quiz. Storage `ebenen-experimente`.

### Changed

- **Shared basis** on crystallography-common v0.15.0: mechanics of the help page (`hilfe-seite.js`, `hilfe.css`, `tools/common/hilfe-bilder.mjs`); “?” on touch devices 40 px in size.
- **Shared basis** on crystallography-common v0.14.0: overbars are read “quer” by screen readers (German for “bar”; crystallography-common#82), also in the announcement of the experiments (crystallography-common#90). Colours (light) slightly darker for contrast after WCAG 2.2, selection fields with a clearer border (crystallography-common#65); plus the tool `tools/common/kontraste.mjs`. Findings in the figures of the notes: #114.
- **Shared basis** on crystallography-common v0.13.0 (with v0.12.0): progress of the experiments (`ablauf.js`), which “Reset all settings” spares (tooltip updated), and the mechanism for generated experiments; saved quiz progress with `fragen` as a list now counts as unusable (until now nothing was saved after it).
- **Experiments and shorter first steps** (#56, crystallography-common#87): new section “Experiments” at the top of the sidebar with three small learning experiments per mode: first choose a guess, then try it out by button, then observation and short explanation with a link into the notes, plus “Before/after”. “Plane groups”: general and special position (*p*4*mm*, the object inside the cell, so that exactly that many places are seen), mirror or glide line in *p*4*gm*, asymmetric unit (*p*4*mm*, *c*2*mm*). “Lattice and basis”: equal atoms give a centred cell (*pm* → *cm*), a rotated motif gives *p*2*mg*, graphene (two atoms in the basis). The first steps are short operating steps with the same mechanics (by button, skippable); the last one opens the experiments. They call the panels by name instead of “left/right”. Texts in `js/hilfetexte.js`, a test checks addresses, anchors and statements against the app. Shared mechanics from `lib/common/js/ablauf.js`.
- **Choice of mode with the keyboard** (crystallography-common#68, family guide section 5.4): the buttons “Plane groups” and “Lattice and basis” now behave like tabs. Left and right arrow keys, Home and End change the mode. Only the chosen mode is in the focus order, the controls below are connected to it (`aria-controls`). The `<main>` stays the main landmark.
- **Shared basis** on crystallography-common v0.11.0 (from v0.10.0): guided sequences (`ablauf.js`) for first steps and experiments; the helper class `.sr` is in `base.css`.
- **Shared basis** on crystallography-common v0.10.0: `modusTabs`, shared helper `esc`. The places with `innerHTML` have been looked through (crystallography-common#64): values from link and storage do not get in raw. These are symbols from the list of the 17 groups, presets, motifs and `form` from their tables, numbers and `erkl` by pattern. Otherwise everything comes from the data of the app itself. Saved lattice parameters and `schritt` are not yet fully checked (#96).
- **Quiz after the cross-check** (#33, four independent reviewers): no right answer was wrong. Two hints that were wrong on the subject are corrected (gm-2-04: a translation also carries the point over; tk-1-03: alternating offset by another amount gives *p*2*mg*, not *p*2). In addition ambiguities and clarifications; 27 questions are changed. Chirality means neither mirror nor glide lines (tk-3-02, notes section 7.3). Instead of “class” it says “coset”, with source Schwarzenbach (eg-3-02, notes in-depth section 5.4). tk-3-03 and tk-3-04 no longer link to flag patterns; tk-3-04 shows the tiles as a picture, without rotation points. In the generators the hints name only the steps the symbol needs (punktgruppe). The hints say that a distractor has no glide lines, and the explanation says where the glide lines lie (gleit-ungenannt). The question on the order says “for some pairs” (reihenfolge). For the running bond there is a sentence on the cell that happens to be square (verband). All are approved by Thomas; for gl-2-08 the explanation on the derivation in the app became clearer in the process.
- **Glide reflection more precise** (#33, after an external review of the quiz): notes section 4.1 and the questions gl-1-02 and gl-1-08 said the left and right footprint were offset “by half a step length”; they are offset by one step, half the period of the track; it repeats after a double step. The glide component is now called “half a lattice period along the line”, half of the shortest lattice translation in that direction (notes sections 4.1, 4.4, summary; gl-1-01, gl-2-08). In the derivation of the 17 groups “some or all” mirror lines are replaced by glide lines (notes section 5.1, ch. 7; eg-1-01). All five questions are approved by Thomas; gl-1-01 got a clearer explanation in the process.
- **Shared basis** on crystallography-common v0.9.0: in the quiz the limits for generated questions (30 % per generator, 50 % in total) apply strictly as long as the chosen length is reachable; otherwise never more generated than hand-written questions. Overbars are read out as “−” by screen readers; the legend wraps on the phone instead of scrolling invisibly; in the notes PDF Figs. 7.3 and 7.5 each stand on one page.
- **Numbers outside their range** (#98, family guide 5.2, decision by Thomas, 6 November 2026): in link and storage lattice parameters (also when breaking the symmetry and in the mode “Lattice and basis”), magnification, object size and motif size are set to the nearest valid value instead of being replaced by the start value, e.g. `ba=9` to 1.6. Not a number or missing: still the start value. Rotation angles of motifs are converted to 0° up to below 360°; until now a saved angle such as 800° became 0° in the link. If `ba` or γ of a structure is missing in storage, 1 or 90° applies as in the link, instead of discarding the structure. Integer choices (`schritt`, `aufbau`, colour) and coordinates beyond the safety limit stay as before.
- **Data separate from code, first step** (#55, family guide section 9): the names of the crystal systems stood three times in the code (`main.js`, `struktur.js`, `brechen.js`); now they come from `SYSTEME` in `js/ebenengruppen.js`. The names of the Bravais lattices stood twice (`main.js`, `struktur.js`); they now stand together with the texts on the origin also in `js/ebenengruppen.js`. Nothing changes visibly: choice, key data, legend and the texts on breaking the symmetry are the same before and after (compared). A test checks the names.
- **Data separate from code, second step** (#55, family guide section 9): the symmetry directions of the lattices (ITA Tab. 2.2.4.1) now stand as data in `js/ebenengruppen.js` instead of in `js/symmetrie.js`. Until now the legend (colours of the normals) took them from a second table of its own in `main.js` with partly different signs; now it comes from the same source as the assignment of the lines. Visibly this changes the notation of some directions in the legend, same lines, now as in ITA: square [11̄], [11] instead of [11], [1̄1]; hexagonal [1̄1̄] instead of [11] and [11̄], [12], [2̄1̄] instead of [1̄1], [12], [21]. The note on the Conway signature in the key data is in `js/symbole.js` next to the signatures. Decomposition and cost of a signature, which only the test needed, are now in the test instead of the data file.
- **New preset “Groups of three”** in the mode “Lattice and basis”, group “Patterns” (#38, #86): groups of three atoms around the lattice points on position 3*c* of *p*31*m*. Until now no preset had the group *p*31*m*; the notes (ch. 8) need it as an example.
- **Notes ch. 8 “Determining plane groups”** (#38): how to find the plane group of a pattern. The chapter contains the procedure and the five guiding questions. Added to this is the flow chart after the algorithm of Brian Sanderson, newly drawn. Six examples are worked through in three steps: pattern, elements found, cell. The groups are *p*2*mg*, *p*3*m*1, *p*31*m*, *p*4*gm*, *p*2*gg* (presets) and the pure rotation group *p*6 (wallpaper of tendrils, ch. 7); h-BN also shows why the colour counts. Then come typical mistakes and the last step to cell and position of the elements. In the notes panel B of a pattern can now appear without cell and with the symmetry elements (`strukturTafelB`, `tafelB` with `tapeteElemente` and `nurZelle`; options only for the notes, the app is unchanged). The diagram stands as data in `js/bestimmen.js`. A test checks it against the symmetry elements of all 17 groups.
- **Notes: Conway signature as a chapter of its own** (ch. 9, in depth; Thomas, 6 November 2026; #85): the section stood until now as an in-depth part at the end of ch. 7. Now it is a chapter of its own at the end of the notes, with prerequisites, learning goals, three sections (features and signature, cost and Magic Theorem, exactly 17 signatures), summary and sources. The text is unchanged except for the introduction. Links to `skript.html#conway` still lead there. The four quiz questions on it now belong to ch. 9 and are called sc-3-01 to sc-3-04 (before tk-3-06, -07, -08, -10); Thomas approved them again after the move (6 November 2026). Fig. 9.1 (Thomas, 6 November 2026) shows the four features on three ornament patterns of our own, as Conway does in ch. 2 with examples: *p*4*gm* (4*2: rotation point without a mirror line, corner of a kaleidoscope), *cm* (*×: kaleidoscope, miracle as a path from the motif to the mirror image across a glide line) and *p*1 (o: wonder). The marks are drawn by the sketch `conway` in `js/skript.js` from the symmetry elements and operations of the group.

### Fixed

- **Origin for p1:** the key data showed “arbitrary” (German “beliebi*g*”) with an italic g, because all letters m and g were set in italics. Now only the symbols are (e.g. “on 2 1 *g*” for p2mg). Found in the review of #100.
- **One check for link and storage** (#96, crystallography-common#63): `zustandPruefen()` in `js/zustand.js` checks all fields with their dependencies; the browser storage (`ausSpeicher`) and the link address (`hashAnwenden`) both go through it. Newly checked: the lattice parameters from storage (only the free parameters of the system, in the ranges of the sliders, the others fixed; an invalid value made the app hang), `schritt` up to 25, the object within ±10⁶, the conditions of the asymmetric unit without duplicates, “Break the symmetry” never in the oblique system (in storage it used to remain; changing to *p*1 or *p*2 with broken symmetry now switches it off), the free metric replaced instead of pushed to the limit; from storage only the fields of the state. Round-trip tests (`tests/rundlauf.test.mjs`): state → link → state, state → storage → state, spoiled storage → valid state, limits and dependencies the same on both paths, reset before and after reloading the same.
- **“Reset” after a link** (#81): in the mode “Lattice and basis” the link address of a changed structure contained no preset; after opening the link or reloading, “Reset” reset to the triangle example instead of to the actual preset. The address now always contains `v=…`; old links without `v` behave as before.

## [1.1.0] - 2026-11-05

“Origin of the elements” (formerly “Why is this there?”) as a switch in the section “Build from generators”; explanations in the symmetry diagram with the object in a fixed size; the object has the same ratio to the cell in the lattice in both panels; first steps per mode, new for “Lattice and basis”; “Reset all settings” at the bottom of the sidebar; selected and locked buttons uniform; type check and ESLint; shared basis v0.8.1.

### Added

- **ESLint** as CI job `lint` with the shared rules (`eslint.config.mjs`, `tools/common/eslint-basis.mjs`; family guide section 9). The job `typen` installs the packages too.
- **First steps for “Lattice and basis”** (#56): four steps on the triangle example (*pm* → *cm* → *p*2*mg*, with a note on the change in the key data) and for building your own.
- **Type check with TypeScript** through JSDoc types (`tsconfig.json`, CI job `typen`; crystallography-common#19, step 1). Checked strictly are the calculation cores `symmetrie.js`, `ebenengruppen.js`, `punktoperationen.js`, `herkunft.js`, `bestimmung.js`, `asymmetrie.js`, `struktur.js` and `brechen.js`, with `Vec2`/`Mat2` from the shared basis. Marked types separate Cartesian lattice vectors from fractional coordinates (`Kartesisch<Vec2>`: `metrik()`, `kart()`, `bruchVon()`, `bestimme()`) and angles in degrees (`Grad`: γ, angles of the point operations and motifs). Nothing changes in behaviour (tests, Moodle export byte-identical, results of the cores for all 17 groups and app, notes and quiz in the browser the same before and after).

### Changed

- **Shared basis** on crystallography-common v0.8.1 (by way of v0.8.0): selected and locked buttons (`.tools`, `.seg`) now come from `lib/common/css/app.css`; the own rules for them are dropped. Nothing changes in the look (the same values; locked tool buttons no longer colour their border on hover).
- **“Why is this there?” is now called “Origin of the elements”** (#72) and is a switch in the section “Build from generators” instead of a button above the symmetry diagram. It explains the symmetry elements, not object or drawing; above the diagram draw, erase and magnifier remain. The link address stays (`warum=1`, `erkl=`). Notes (section 4.4 with Fig. 4.6, section 4.5) and README adapted.
- **Explanations in the symmetry diagram** (#71): as soon as “Step by step”, the build-up from generators or “Origin of the elements” is active, the diagram shows the object in a fixed size, like the flags of the explanations; for “Origin of the elements” already on switching it on, not only with a chosen element. Your own drawing and the filled asymmetric unit are hidden in the diagram (they stay in the pattern); the tools “Draw” and “Erase” are deselected, “Fill the asymmetric unit” and the magnifier stay selected and are suspended; all are locked and pale, and legend and hints name the reason. On leaving, drawing, filling and magnifier come back. Until now only a running explanation hid the drawing. A link with an unknown element no longer locks anything. Figures of the notes with these explanations are as in v1.0.1 again.
- **Size of the object in the lattice:** the object (flag, comma, ornament) has the same ratio to the cell in symmetry diagram and pattern, like a drawing. Until now it was fixed in pixels and 2 to 3 times as large in the pattern as in the diagram; a pattern could hardly be built deliberately that way, especially together with “Draw”. The pattern stays as it was (also figures of the notes and quiz pictures of the pattern). In the diagram the object is larger, and with an object the cell becomes smaller (margin so that an object with its foot on the cell edge stays fully visible); the slider “Size” therefore also changes the view of the diagram. The magnifier enlarges the object along with it and now exactly twofold. Dragging grabs the whole object, not only the foot, and the object no longer jumps to the pointer. In quiz and notes pictures of the diagram the flag also follows the lattice, no longer the size of the symbols. “Step by step” and “Origin of the elements” draw their flags as before. The link parameter `og` now refers to the cell in the diagram; old links are not converted, because `og` has so far only been set for the pattern (notes Fig. 7.x) and the pattern stays the same.
- **“Reset all settings”** (crystallography-common#48): the button is now at the bottom of the sidebar outside the sections, as in the stereo app, instead of in the section “Display”. It deletes all saved settings except the progress in the quiz and reloads the app without a link address; so expanded sections and the panel on the phone are also as on the first visit again.
- **Shared basis** on crystallography-common v0.7.0: `alleEinstellungenZuruecksetzen` (`lib/common/js/seite.js`); on the PDF see “Fixed”.
- **Shared basis** on crystallography-common v0.6.0: the layout of the panels now comes from `lib/common/css/app.css`; the own rules for it are dropped. Nothing changes in behaviour (position and styles of all elements the same before and after, checked).
- **Shared basis** on crystallography-common v0.5.0: checked helpers for elements of the page (`lib/common/js/seite.js`). The app uses them instead of its own conversions (`$`, `eingabe`, `knopf`, `element`, `elemente`; the panels `#bild-a`/`#bild-b` are SVG and go through `grafik`; in `struktur-ui.js` the selection list is called `auswahl` as everywhere). If an element is missing or of another kind, the page reports it with the ID on first access. Otherwise nothing changes (app clicked through in all modes, also with broken symmetry, notes and quiz in the browser, desktop and phone).
- **Shared basis** on crystallography-common v0.4.0: rules for ESLint (`tools/common/eslint-basis.mjs`). Nothing changes in behaviour.
- **Types cleaned up** (#62): saved data from the browser are typed as `unknown` in `pruefeStruktur` (`zustand.js`) and when loading the free metric (`main.js`), so the type check demands every checking step; the checking helpers (`istObjekt`, `imBereich`, `zahlenpaar`) exist once in `zustand.js`. `grad` and `gitter` exist once in `zeichnung.js` instead of twice in `zustand.js` and `vorgaben.js`. In the tests shared helpers `tests/hilfen.mjs` instead of five copies of `da`; questions and recalculations in the quiz test with fixed types instead of `any`. Otherwise nothing changes in behaviour (compared with the old version with 200 000 random inputs); on saved motifs see “Fixed”.
- **ESLint findings fixed**, without change in behaviour: unused import in `main.js`; in `skizzen.js` `teil()` sets letters in italics without control characters as markers (same result).
- **Shared basis** on crystallography-common v0.3.1: in the type of the quiz questions `pruefung.art` is optional; plus changes to the family guide. In `js/quiz-gen.js` the conversion `pruefungOhneArt` is thereby dropped. Nothing changes in behaviour (Moodle export byte-identical).
- **First steps per mode:** the card appears on the first visit of a mode, not for the mode in which a link opens the app; closing with × or “?” counts as seen. Whoever closed the previous ones sees only the new ones. “Reset all settings” shows them again. On the phone every step shows the panel in which it acts.
- **Shared basis** on crystallography-common v0.3.0: types for the type check with TypeScript (JSDoc; `lib/common/js/typen.js`, types of the quiz in `quiz-core.js`), new in the offline list. Nothing changes in behaviour (Moodle export byte-identical, quiz, notes and helpers the same in the browser, checked).
- **README:** the section “Links to views” is now called “Link addresses”, as in the family guide; type check under “Tests”.
- **Type check, step 2:** interface, notes, quiz, tools and tests typed strictly too; no `// @ts-nocheck` any more, `tests/` in the type check. Types of the state (`Zustand` in `zustand.js`), of the explanations and elements shown (`zeichnung.js`), of the questions (`Frage`, `Generator` from the shared basis). Nothing changes in behaviour: tests, Moodle export byte-identical, text of the notes PDF the same, app (98 link addresses, operation of both modes, phone, dark), notes and quiz in the browser the same before and after.
- **`js/symmetrie.js`:** `elemente()` builds the lines from an intermediate type instead of setting fields afterwards and removing them with `delete` (same result, also the order of the fields).

### Fixed

- **“Step by step” with “Origin of the elements”:** with the origin of an element shown, the controls were free but had no effect. Now “Step by step” is suspended as soon as “Origin of the elements” is switched on: locked, stays selected, reason below; after switching off it acts again. Locked buttons in button groups (back, next, play and others) are now pale. Running playback of the steps stops as soon as “Step by step” is suspended, on choosing an element and on changing the group (before, it went on with the number of steps of the old group).
- **PDF of the notes** (crystallography-common#43): Fig. 2.3 now stands on one page instead of being spread over a page break.
- **Source on Conway** (#42): edition clarified (A K Peters/CRC Press 2016, e-book of the 2008 edition) and all page numbers checked against the book. Question tk-3-10 named pp. 29–30; the reasoning is on pp. 34–35 (now “Tab. 3.1, p. 29; pp. 34–35”; question checked again and approved). In the notes (sources of section 7.6) the miracle more precisely: pp. 24–25 instead of 23–25. Year in `js/symbole.js` 2016 as in the notes.
- **Saved state, mode “Lattice and basis”** (#62): a motif that is not text was not safely discarded. An object without conversion to text (e.g. `{"toString":1}`) made the check abort, and the saved structure remained unchecked; a list such as `["atom"]` was read as a name. Such entries are now dropped.

## [1.0.1] - 2026-11-04

Check of the saved state, shared basis v0.2.0, detailed README and common GitHub appearance of the app family. Nothing visible changes for users.

### Added

- **README** after the common outline of the app family: screenshot, use (browser, home screen, offline, local), conventions, structure, tests, releases, sources, origin (with the help of Claude Code, subject approval by the author), feedback, citing. The table of link addresses is complete (`zoom`, `og`, `tap`, `lupe`, ornaments for `form`, mode `struktur`).
- **`SECURITY.md`** and templates for issues (error, remark on the subject matter of notes or quiz, suggestion), as in all repositories of the family.
- **`CITATION.cff`:** short version and keywords.
- **`docs/screenshot.png`** (README) and **`docs/social-preview.png`** (preview picture for shared links).
- **CodeQL** as workflow (advanced setup after `crystallography-common/vorlagen`): without tests and the copy of the shared files.

### Changed

- **Shared basis** on crystallography-common v0.2.0: ⓘ explanations escape the text of the controls, the Moodle export escapes quotation marks in alternative texts (both findings of CodeQL; display and Moodle export are unchanged, checked).

### Fixed

- **Saved state:** when loading from browser storage, `aufbau`, `erkl`, `form`, `zellen` and the switches were not checked; manipulated storage could bring HTML into the page through the legend. They are now checked like the link address (`gespeichertPruefen` in `js/zustand.js`, test; finding of CodeQL).

## [1.0.0] - 2026-11-03

First release: app with the modes “Plane groups” and “Lattice and basis”, notes with seven chapters and practice quiz, for the lecture on the plane groups.

### Added

- **Data and calculation core of the 17 plane groups** after ITA Vol. A (2006), Part 6: symbols, crystal system, Bravais lattice, point group, origin, asymmetric unit, operations, generators, Wyckoff positions with oriented site symmetry, extinctions. Reading, combining and describing operations as in ITA; all symmetry elements of the cell, also the glide lines that the symbol does not name. Tests against ITA for all 17 groups.
- **Mode “Plane groups”:** symmetry diagram of the unit cell (optionally 2 × 2 cells) with the symbols of ITA, optionally coloured by viewing direction; object (flag, circle with comma or ornament) with all images, draggable, snapping to special positions; pattern; key data like an ITA page with Schoenflies symbol, Conway signature and “set” for each Wyckoff position; lattice parameters within the crystal system.
  - **Asymmetric unit** with conditions that can be tapped one by one; “Fill the asymmetric unit” shows the gapless tiling.
  - **Images around the cell** as in the diagrams of ITA; **magnifier** around the object.
  - **Step by step:** the object with each operation of the ITA list, then with the lattice translations; at the end the multiplicity of the Wyckoff position remains.
  - **Build from generators** and **“Why is this there?”:** elements step by step from the generators; a tapped element shows from which two operations it follows (*C* = *A* ∘ *B*), with the path of the flag and the rule, lattice copies with original and shift.
  - **Draw your own** with eraser and “Undo”: strokes appear with all operations of the group.
  - **Break the symmetry:** *b*/*a* and γ without being bound to the crystal system, with the remaining subgroup in the standard setting, conventional cell and orbits of the remaining symmetry.
  - **Pattern as wallpaper** and **ornaments** (leaf, drop, tendril) as object; magnification of the pattern and size of the object.
  - **Link into the app “Stereographic Projection”** (from v1.12.0): the point group as a pedion with a face pattern.
- **Mode “Lattice and basis”:** structure of lattice and motifs with their own symmetry in four colours; the app determines the plane group in the standard setting with conventional cell and origin, plus position, Wyckoff position and site symmetry per motif. Presets: Bravais lattices, triangle example, 2D materials (graphene, h-BN, MoS₂, kagome, Lieb), Archimedean tilings, brickwork and paving, artificial spin ice.
- **Copy and save** per panel (image to the clipboard, SVG, PNG) and **links to views:** state readable in the address (format in the README).
- **Notes** “Symmetry in the Plane”, chapters 1–7: lattice, unit cell and basis; symmetry of the lattice; lattice and motif; glide reflection and combination; the 17 plane groups; positions; wallpapers, ornaments and art (with in-depth parts on tiles and the Alhambra, Escher, colour symmetry and the Conway signature). Figures from the code of the app, each with a link into the app; in-depth parts marked; as PDF.
- **Quiz** on all chapters: 100 reviewed questions (level 1: 42, level 2: 40, level 3: 18) and 11 question generators (among others diagram, position, point group, structure, pattern, coordinates), pictures from the code of the app, answers recalculated in the test; export for Moodle.
- **Interface** for laptop, iPad and phone, light and dark colour scheme; **offline use** as a web app.

## [0.1.0] - 2026-10-30

### Added

- Framework from the template of crystallography-common.

[Unreleased]: https://github.com/symcrys/plane-groups/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/symcrys/plane-groups/releases/tag/v2.0.0
[1.8.2]: https://github.com/manganite/plane-groups/compare/v1.8.1...v1.8.2
[1.8.1]: https://github.com/manganite/plane-groups/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/manganite/plane-groups/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/manganite/plane-groups/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/manganite/plane-groups/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/manganite/plane-groups/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/manganite/plane-groups/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/manganite/plane-groups/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/manganite/plane-groups/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/manganite/plane-groups/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/manganite/plane-groups/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/manganite/plane-groups/compare/v0.1.0...v1.0.0
