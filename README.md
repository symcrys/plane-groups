# Symmetry in the Plane

[![CI](https://github.com/symcrys/plane-groups/actions/workflows/ci.yml/badge.svg)](https://github.com/symcrys/plane-groups/actions/workflows/ci.yml)
[![Deploy](https://github.com/symcrys/plane-groups/actions/workflows/deploy.yml/badge.svg)](https://github.com/symcrys/plane-groups/actions/workflows/deploy.yml)
[![Release](https://img.shields.io/github/v/release/symcrys/plane-groups)](https://github.com/symcrys/plane-groups/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Interactive learning app for an introduction to crystallography, which grew out of the crystallography lecture at ETH Zurich: the symmetry of periodic patterns in the plane, from lattice and unit cell to the 17 plane groups with Wyckoff positions and asymmetric unit. It comes with notes and a practice quiz. For laptop, iPad and phone; runs in the browser, as a web app on the home screen and offline.

Part of a family of learning apps with a shared basis: [crystallography-common](https://github.com/manganite/crystallography-common).

### [Open the app: symcrys.org/plane-groups](https://symcrys.org/plane-groups/)

Not published yet: the links to symcrys.org in this file work once the app is served there. Until then the current state of `main` is at [test.symcrys.org/plane-groups/](https://test.symcrys.org/plane-groups/).

![Symmetry diagram and pattern of the plane group p4gm with flags in general position, next to them the choice of the 17 plane groups and the three explanations above the symmetry diagram](docs/screenshot.png)

## Features

Two areas, chosen in the header: **Explore** (the drawings and everything around them) and **Learn** (the material step by step).

“Explore” has three modes with one question each: understand (“Plane groups”), analyse (“Lattice and basis”), create (“Design a pattern”). A toolbar above the drawings holds the choice of group or preset, the switches with their options and the menus. The symmetry diagram or the structure and the pattern are side by side, with the key data next to or below them.

### Plane groups

<table>
<tr><td width="33%"><img src="docs/readme/group-step.png" alt="Symmetry diagram of p4mm, step 4 of “Step by step”"></td><td width="33%"><img src="docs/readme/group-derivation.png" alt="Origin of a 4-fold rotation point in p4gm"></td><td width="33%"><img src="docs/readme/group-pattern.png" alt="Pattern of p4gm with symmetry elements"></td></tr>
<tr><td>“Step by step” in <i>p</i>4<i>mm</i></td><td>“Origin of the elements” in <i>p</i>4<i>gm</i></td><td>Pattern with symmetry elements</td></tr>
</table>

Choice of the 17 plane groups in a menu ordered by crystal system, with ‹ and › for the previous and next one.

- **Symmetry diagram:** unit cell (optionally 2 × 2 cells) with all symmetry elements and the symbols of the International Tables for Crystallography, Vol. A. This includes the glide lines that the symbol does not name (e.g. in c2mm and p4mm). Optionally coloured by viewing direction.
- **Object in general position** (flag, or circle with comma as in ITA) with all its images, draggable. Near a rotation point or a mirror line it snaps in. The key data then name the Wyckoff position, site symmetry and multiplicity.
- **Images around the cell**, optionally as in the general-position diagrams of ITA: also the images in the margin around the cell, so that the clusters of images around corners and edges are complete.
- **Asymmetric unit** can be shown. Its conditions in the key data (e.g. “0 ≤ x ≤ ½”) can be tapped one by one: the symmetry diagram shades where the chosen conditions hold and highlights their boundary lines; all of them together give the asymmetric unit.
- **Pattern:** part of the infinite pattern with a highlighted unit cell.
- **Key data like an ITA page:** symbols, crystal system, Bravais lattice, point group, Patterson symmetry, origin, asymmetric unit, symmetry operations, Wyckoff positions. Each Wyckoff position can be approached directly with “set”.
- **Lattice parameters** free within the crystal system: *b*/*a* (oblique, rectangular), γ (oblique).
- **Explanations above the symmetry diagram** (chosen in the header of panel A, only one at a time; bar below the drawing):
  - **Step by step:** the object is mapped by each symmetry operation in turn, in the order of the list in ITA (for centred groups with (½, ½)+ as 1′, 2′, …), finally by the lattice translations. The images first lie where the coordinates of the list point, also outside the cell; the path shows how the operation acts. If an image falls on an earlier one (special position), the explanation names the number of different places so far; at the end the multiplicity of the Wyckoff position remains. The row of the current operation is marked in the key data.
  - **Build from generators:** the symmetry elements appear step by step. First come the generators of ITA (“Generators selected”), then what follows from their combinations with the lattice translations. New elements are highlighted.
  - **“Origin of the elements”:** choosing an element shows from which two operations it follows (*C* = *A* ∘ *B*). The flag runs through the steps and the matching rule is named (e.g. “Reflection + translation oblique to the mirror line = glide reflection”), together with the derivation from the generators. If the element is only a lattice copy of another one (e.g. the rotation points at the corners of the cell), the explanation shows the original and the shift instead.

### Lattice and basis

<table>
<tr><td width="33%"><img src="docs/readme/structure-hbn.png" alt="Structure of h-BN with the symmetry elements of the determined group p3m1"></td><td width="33%"><img src="docs/readme/structure-tiling.png" alt="Archimedean tiling 3.4.6.4"></td><td width="33%"><img src="docs/readme/structure-brickwork.png" alt="Herringbone bond of bricks"></td></tr>
<tr><td>h-BN: group determined from lattice and basis</td><td>Tiling 3.4.6.4</td><td>Herringbone bond</td></tr>
</table>

A structure made of a lattice (*b*/*a*, γ free) and a basis of motifs with their own symmetry (atom; without symmetry of their own flag, leaf, drop, tendril; rotational symmetry only pinwheels 2, 3, 4, 6; with mirror symmetry isosceles triangle m, brick and elongated island 2mm, equilateral triangle 3m, square 4mm, hexagon 6mm), chosen in rows by their own symmetry, in four colours (kinds of atom). Motifs can be placed, dragged (snapping to twelfths of the cell), rotated, mirrored (flag, ornaments and pinwheels), resized and removed; “Undo” takes back changes to the motifs, “Delete all motifs” empties the basis. Tools and actions are below the drawings, snapping is above the structure.

- **Determining the symmetry:** the app determines the plane group in the standard setting of ITA with conventional cell (*a*′, *b*′) and origin, and shows the symmetry elements and the asymmetric unit on top of it. The key data name the position, Wyckoff position and site symmetry of each motif and, after a change, how the group has changed. A button opens the group in the mode “Plane groups”.
- **Presets:** the five Bravais lattices; a triangle example in three stages (pm → cm → p2mg); 2D materials in top view (graphene, h-BN, MoS₂ 1H, kagome, Lieb lattice); the Archimedean tilings 4.8.8, 3.4.6.4, 3.3.4.3.4 and 3.3.3.3.6 (chiral); brickwork and paving of 2 : 1 bricks (stack bond, running bond, offset by a third, herringbone and basketweave); artificial spin ice (square, kagome, pinwheel). Bonds between nearest neighbours optional.

### Design a pattern

<table>
<tr><td width="33%"><img src="docs/readme/design-draw.png" alt="Design in p4gm with leaves, atoms and drawn strokes"></td><td width="33%"><img src="docs/readme/design-pattern.png" alt="Pattern of the design as wallpaper"></td><td width="33%"><img src="docs/readme/design-tendrils.png" alt="Pattern of tendrils and drops in p6"></td></tr>
<tr><td>Drawing in <i>p</i>4<i>gm</i></td><td>the same pattern as wallpaper</td><td>Tendrils and drops in <i>p</i>6</td></tr>
</table>

Design a pattern of your own in a given plane group. You choose the group (buttons per crystal system); group and cell stay fixed, the app does not determine the symmetry. Motifs as in “Lattice and basis” (same choice, colours, size, rotating, mirroring, snapping to rotation points and mirror lines) appear at once with all their images under the group; dragging, rotating and removing an image act on the motif (the representative of its orbit). Identical images appear once, different ones all remain: a motif without the site symmetry of its position shows several images on top of each other there. The key data are listed as for an atom list: per motif Wyckoff position, site symmetry, number of images (and of the superimposed ones). The lattice follows the crystal system of the group. From “Lattice and basis”, “Continue in “Design a pattern”” carries over with the determined group (converted to the conventional cell and origin of ITA if necessary). At most 48 motifs, each representative counted with the multiplicity of the general position. **Drawing:** drag with the tool “Draw” in panel A: every stroke appears with all operations of the group, in panel A and in the pattern, in the colour of the chosen kind of atom (mirror images in the same one). “Erase” removes the parts passed over, on the original and on all copies at once, and a stroke keeps its colour; “Undo” takes back strokes, erasing and changes to the motifs, “Delete all strokes” removes all strokes, “Delete all motifs” all motifs. Strokes and motifs can be combined; the tools “Select and drag”, “Add”, Draw and Erase exclude each other. The strokes stay saved in the browser (also when the group is changed) but are not part of the link address.

### In all modes

- **Pattern as wallpaper:** the pattern without cell and elements; free zoom. Ornaments (leaf, drop, tendril) exist as motifs in “Design a pattern” and “Lattice and basis”.
- **Display options in all modes:** colour by viewing direction and symmetry elements in the pattern (▾ next to “Elements”), fill the asymmetric unit (▾ next to “Asym. unit”; in “Lattice and basis” that of the determined group, not possible without motifs), pattern as wallpaper (“Wallpaper” above the pattern; in “Plane groups” in one colour, in “Lattice and basis” in the colours of the motifs).
- **Full screen:** the drawings with the toolbar; in the two modes with a basis, “Motif” opens basis and lattice over the drawings.
- **Reset** in the toolbar (on the phone in “Menu”, in a unit in the header) deletes all settings after a second click; quiz and experiments stay.
- **Zoom and pan** (#162, in all modes): both drawings with the mouse wheel or two fingers; “Show the whole drawing” (pattern: “Initial size”) appears while a drawing is zoomed, − and + are there for the keyboard. Panel A up to 8 times, centred on the object or the chosen motif unless the view has been moved; the view is moved with space + drag, two fingers, dragging on empty space with “Select and drag”, and the arrow keys (panel A in focus). During an explanation the zoom of panel A is suspended.
- **Key data** with Schoenflies symbol and Conway signature.
- **Copy and save** each drawing (“Share” menu): image to the clipboard, as SVG or PNG; not on the phone.
- **Help:** first steps per mode on the first visit to “Explore”, experiments for guessing and trying out (in the units of “Learn” and on the help page), tooltips and ⓘ explanations; “?” leads to the [help page](https://symcrys.org/plane-groups/help.html), a guide to using the app (overview, concepts of use, per mode toolbar, drawings and key data with numbered pictures, instructions, experiments, typical questions, link, storage and devices); every ⓘ points to the matching place.

### Learn

The start page of “Learn” lists the 18 units by chapter, each with its number of experiments and questions and the progress stored in the browser; from there “Continue” leads back to the unit last shown, and links lead to the whole notes and to the quiz across chapters. A unit shows the drawing with its key data and beside it two or three numbered steps: **Read**, **Try** (where the unit has experiments) and **Test**. “Test” has a switch per level (basics, application, in depth) with its progress and starts with the first level not yet complete. In a narrow window a switch shows either the text or the drawing. “Overview” leads back to the start page, “Open in Explore” (in a narrow window the button “Explore”) carries the drawing over.

A phone (the device, not a narrow window) has neither units nor experiments: the header leads to the notes and the quiz, and a link with `u=` or `?experiment=` opens the first section of the unit in the notes. “Lattice and basis” shows the presets without tools, “Design a pattern” only shows designs opened by a link, there is no full screen, and the switches and options are in the menu “View”. Held sideways, “Explore” shows the drawing on the left and everything else on the right.

### Notes, quiz and help

<table>
<tr><td width="33%"><img src="docs/readme/notes.png" alt="Notes, section on glide reflection, with table of contents"></td><td width="33%"><img src="docs/readme/quiz.png" alt="Start page of the quiz with levels and chapters"></td><td width="33%"><img src="docs/readme/help.png" alt="Help page with a numbered picture of the design panel"></td></tr>
<tr><td>Notes for reference, with learning goals per chapter</td><td>Quiz in three levels</td><td>Help page: guide to using the app</td></tr>
</table>

- **[Notes](https://symcrys.org/plane-groups/notes.html)** in nine chapters: lattice, unit cell and basis; symmetry of the lattice; lattice and motif; glide reflection and composition; the 17 plane groups; positions; wallpapers, ornaments and art; determining plane groups; the Conway signature (in depth). The figures are drawn by the code of the app, each with a link into the app; in-depth parts are marked. Also as a [PDF](https://symcrys.org/plane-groups/notes.pdf) and attached to every release.
- **[Quiz](https://symcrys.org/plane-groups/quiz.html)** on all chapters in three levels (1 basics, 2 application, 3 in depth; level 3 means more material, not necessarily harder questions): hand-written questions and question generators, pictures from the code of the app, immediate feedback with a link into the notes and into the matching view of the app. Each level shows how many of its questions were last answered correctly, and the first level not yet complete is chosen. By default only questions whose subject matter has been reviewed appear; “Also show unreviewed questions” (or `quiz.html?draft`) adds the drafts. Progress stays in the browser only.

## Use

### In the browser

The app runs in current versions of Safari, Chrome, Edge and Firefox: **https://symcrys.org/plane-groups/**. No installation is needed. Settings stay saved in the browser; “Copy link” creates a link to exactly the current view, for example for slides.

### As a web app on the home screen

The app can be started like an installed app, with its own icon and without the browser bar:

- **iPad and iPhone (Safari):** open the app, tap the share icon (square with an arrow pointing up), then **“Add to Home Screen”** and **“Add”**.
- **Android (Chrome):** open the app, tap the menu **⋮**, then **“Add to Home screen”** or **“Install app”**.
- **Laptop (Chrome or Edge):** open the app, click the **“Install app”** icon in the address bar (Chrome), or menu **…** → **Apps** → **“Install this site as an app”** (Edge).

### Offline

After the first visit a service worker keeps all files; the app then also works without a network, in the browser as on the home screen. When a new version appears, the app loads it the next time it is opened with a network and restarts once; settings are kept.

### Running locally

The app is a static website in TypeScript; [Vite](https://vite.dev/) builds it into `dist/`. Node.js 22.18 or later is needed.

1. Get the files: on the [release page](https://github.com/symcrys/plane-groups/releases/latest) download **Source code (zip)** under “Assets” and unpack it, or
   ```bash
   git clone https://github.com/symcrys/plane-groups.git
   ```
2. In the folder, install the packages and start the development server:
   ```bash
   npm ci
   npm run dev
   ```
3. Open the address shown (usually **http://localhost:5173**) in the browser.

The built version as it is delivered: `npm run build`, then `npm run preview`. Double-clicking `index.html` is not enough.

## Languages

The app starts in English; the button in the header switches to German, under the same address. The choice stays saved in the browser (`plane-groups-language`). `?lang=de` or `?lang=en` before the `#` chooses the language with the link, e.g. `?lang=de#m=group&g=p4gm`. The notes have one page and one PDF per language: `notes.html` and `notes.pdf` (English), `notes.de.html` and `notes.de.pdf` (German).

## Light and dark

The pages follow the setting of the device; the button beside the language button switches between light and dark. The choice stays saved in the browser (`plane-groups-theme`) and also survives “Reset”; choosing what the device shows anyway drops it, so that the pages follow the device again.

## Link addresses

The state is readable in the address, e.g. `#m=group&g=p4gm&x=0.12&y=0.31`. Only what differs from the start state is written; switches with `1` (on) and `0` (off). The link addresses are an interface (notes, quiz, other apps of the family; test `tests/state.test.ts`). While the app is in development they may change: a key that changes its meaning gets a new name, and old links give the start value (family guide, section 8). They become stable only with the final form of the app.

| Key | Meaning | Values (start value bold) |
|---|---|---|
| `m` | mode | **`group`** (plane groups), `structure` (lattice and basis) or `design` (design a pattern), keys below |
| `u` | unit (area “Learn”) | `1`–`18`; **none** |
| `learn` | start page of “Learn” (only without `u`) | **`0`**, `1` |
| `g` | plane group | symbol as in ITA, e.g. `p4gm`, `p31m`; **`p2mg`** |
| `x`, `y` | position of the object in fractional coordinates | number or fraction (e.g. `1/3`; special positions are written as fractions), **`0.12`**, **`0.31`** |
| `el` | symmetry elements | `0`, **`1`** |
| `obj` | object in general position | `0`, **`1`** |
| `au` | asymmetric unit | **`0`**, `1` |
| `cells` | cells in the symmetry diagram | **`1`**, `2` (2 × 2) |
| `form` | shape of the object | **`flag`**, `comma` (circle with comma as in ITA) |
| `os` | size of the object (factor; in the lattice, in both panels in the same ratio to the cell) | 0.5–3, **1** |
| `snap` | snapping while dragging (in all modes): to special positions (“Plane groups”, “Design a pattern”), to twelfths of the cell and 15° (“Lattice and basis”, “Design a pattern”) | `0`, **`1`** |
| `orbit` | images around the cell (as in ITA) | **`0`**, `1` |
| `fill` | asymmetric unit filled and repeated (in all modes) | **`0`**, `1` |
| `col` | colour by viewing direction (in all modes) | `0`, **`1`** |
| `pe` | symmetry elements in the pattern (in all modes) | **`0`**, `1` |
| `wall` | pattern as wallpaper (without cell and elements; in “Plane groups” in one colour; in all modes) | **`0`**, `1` |
| `zoomB` | zoom of the pattern (panel B, in all modes) | 0.5–3, **1** |
| `zoomA` | zoom of the symmetry diagram or the structure (panel A, in all modes); the centre of the view is only in storage | 1–8, **1** |
| `step` | step by step (at most one of the three explanations `step`, `build`, `derivation`; two or three together give the start value for all) | **`0`** (off), operation `1` … *N* of the list, *N* + 1 lattice translations |
| `build` | build from generators | **`0`** (off), step `1`, `2`, … |
| `derivation` | “Origin of the elements” | **`0`**, `1` |
| `aup` | tapped conditions of the asymmetric unit | numbers from `0` in the order of the ITA page, e.g. `0,2`; **empty** |
| `explain` | explained element (only with `derivation=1`) | e.g. `4;1/2,1/2` (4-fold rotation point at ½, ½), `m;1/4,0;0,1` (mirror line through ¼, 0 in direction [01]), `g;…` (glide line) |
| `ba` | *b*/*a* (oblique and rectangular only) | 0.5–2; **1.25** (oblique) or **1.35** (rectangular) |
| `gamma` | γ in degrees (oblique only) | 60–150; **105** |

In the mode “Lattice and basis” (`m=structure`):

| Key | Meaning | Values (start value bold) |
|---|---|---|
| `p` | preset the structure starts from (target of “Reset”); always written by the app, `triangle1` if missing | identifier from `src/presets.ts`, e.g. `graphene`, `a33434`, `asi-pinwheel`; **`triangle1`** |
| `ba`, `gamma` | lattice, if lattice or basis differ from the preset | 0.5–2 and 60–150 |
| `basis` | basis, if changed: motifs separated by `;`, each `motif,color,x,y,angle[,size][,m][,f]`; `m`: mirrored (before the rotation, chiral motifs only: flag, ornaments, pinwheels; without `m` not mirrored); `f`: with joint (brick only; without `f` it fills its rectangle without gaps) | e.g. `atom,0,1/3,2/3,0;atom,1,2/3,1/3,0` (h-BN), `flag,0,1/5,3/10,30;flag,0,4/5,3/10,150,m` (*pm*); motifs as in `src/motifs.ts`, colour `0`–`3`, angle in degrees |
| `sel` | symmetry elements | `0`, **`1`** |
| `scell` | conventional cell | `0`, **`1`** |
| `sau` | asymmetric unit | **`0`**, `1` |
| `sbonds` | bonds between nearest neighbours | `0`, **`1`** |
| `col`, `pe`, `wall`, `fill`, `snap`, `zoomA`, `zoomB` | display options and zoom: the same keys and values as in the mode `group` (above); `fill` fills the asymmetric unit of the determined group | as above |

In the mode “Design a pattern” (`m=design`; without a valid group `g` the empty design in *p*4*mm*, without reinterpretation):

| Key | Meaning | Values (start value bold) |
|---|---|---|
| `g` | plane group of the design | symbol, e.g. `p4gm`; **`p4mm`** |
| `ba`, `gamma` | lattice, where the crystal system leaves it free and it differs from the start lattice of the system; if the lattice does not fit the system (to 0.0005 or 0.005°), the start lattice applies | 0.5–2 and 60–150 |
| `basis` | one representative per orbit, the app writes out the images (format as in “Lattice and basis”); at most 48 motifs written out, surplus ones at the end are dropped. Example: `m=design&g=p4mm&basis=flag,0,1/10,1/5,0` (eight flags) | **empty** |
| `el` | symmetry elements | `0`, **`1`** |
| `au` | asymmetric unit | **`0`**, `1` |
| `bonds` | bonds between nearest neighbours (atoms of all images) | `0`, **`1`** |
| `col`, `pe`, `wall`, `fill`, `snap`, `zoomA`, `zoomB` | display options and zoom as above; `fill` fills the asymmetric unit of the chosen group | as above |

## Conventions

- Diagrams as in International Tables for Crystallography, Vol. A (2006), sections 2.2.6.1 and 2.2.6.4: *a* points down, *b* to the right, origin at the top left.
- Symbols of the symmetry elements, coordinates (bar instead of minus, fractions), symmetry operations and Wyckoff positions as in ITA Part 6; the reflection conditions of ITA are missing, they belong to diffraction (crystallography-common#73). The glide lines that the symbol does not name are drawn as well.
- Plane groups in the standard setting of ITA; determined groups (mode “Lattice and basis”) with conventional cell *a*′, *b*′ and origin.
- Crystal systems of the plane: oblique, rectangular, square, hexagonal (German term “rechteckig” as in Hoffmann).
- Decimal comma in German, decimal point in English and in the link address.
- Choices of the app itself: range of the lattice sliders in all modes (*b*/*a* 0.5–2, γ 60–150°; it does not exclude a higher metric, e.g. *b* = *a* in the rectangular system, the group stays the chosen one); images of the object blue for the same handedness, orange as a mirror image; names of the operations in the point groups (reflections named by the normal of the line, notes section 4.4).

## Development

### Structure

| File | Content |
|---|---|
| `index.html`, `src/main.ts` | interface and control of the app: state, controls, panels, key data |
| `src/state.ts` | state and link address (interface, see above) |
| `src/zoom.ts` | zooming and panning the panels (mouse wheel, two fingers, buttons, space, arrow keys) |
| `src/plane-groups.ts` | the 17 plane groups after ITA Part 6: what symcrys does not have (number, names, crystal system, lattice, page, origin) |
| `src/symmetry.ts` | plane groups as the app computes with them: operations and their composition, symmetry elements in the cell, positions; the crystallography behind it comes from symcrys (`src/core.ts`) |
| `src/core.ts` | plane groups from the calculation core [symcrys](https://github.com/manganite/symcrys) (npm package, version in `package.json`) in the form of the app |
| `src/asymmetric-unit.ts` | asymmetric unit: the region its conditions (from symcrys) allow |
| `src/drawing.ts` | SVG drawings: symmetry diagram (panel A) and pattern (panel B), without DOM |
| `src/text.ts`, `src/symbols.ts` | notation of the key data as in ITA; Schoenflies symbols and Conway signatures |
| `src/steps.ts`, `src/derivation.ts`, `src/derivation-text.ts` | “Step by step”, “Build from generators” and “Origin of the elements” |
| `src/point-operations.ts` | operations of the plane point groups, named as in the notes |
| `src/structure.ts`, `src/structure-ui.ts`, `src/determination.ts`, `src/motifs.ts`, `src/presets.ts` | mode “Lattice and basis”: panels and key data, controls, determination of the plane group, motifs, presets |
| `src/determine.ts` | guiding questions and flow chart after Sanderson (notes ch. 8), checked against the symmetry elements of all 17 groups |
| `src/help-texts.ts` | texts of the tooltips and ⓘ explanations, first steps and experiments |
| `src/learn.ts`, `src/unit.ts`, `src/units.ts` | area “Learn”: the two areas and the start page, the view of a unit, the 18 units |
| `help.html`, `src/help-main.ts`, `src/help-data.ts`, `public/help/` | help page: first steps as instructions with pictures, experiments as a list (order of `EXPERIMENTS` also for the app); pictures with `npm run help-images` |
| `tools/readme-images.ts`, `docs/screenshot.png`, `docs/readme/` | pictures of this README: screenshot and pictures of the features, each a view of the app (`IMAGES`); renewed with `node tools/readme-images.ts` |
| `notes.html` (English), `notes.de.html` (German), `src/notes.ts`, `src/sketches.ts` | notes; figures from link addresses of the app, sketches for notes and quiz |
| `quiz.html`, `src/quiz.ts`, `src/quiz-chapters.ts` | quiz: procedure from `packages/shared/`, chapters and storage of this app |
| `src/quiz-bank.ts`, `src/quiz-gen.ts`, `src/quiz-image.ts` | hand-written questions (with source and review status), generators for generated questions, pictures from the app |
| `tools/moodle-export.ts`, `tools/notes-pdf.ts` | Moodle export and PDF of the notes |
| `tools/check-design.ts` | browser run for “Design a pattern” (operation with the mouse) |
| `tools/quiz-source.ts` | questions and pictures for the shared question list of the app family (crystallography-common, `fragenliste/`) |
| `src/version.ts`, `sw.ts` | version number, service worker for offline use (the list of files is written by the build) |
| `public/` | files delivered unchanged: web manifest, icons and preview picture of shared links (`preview.png`, Open Graph), pictures of the help page, licence texts, headers for Cloudflare |
| `packages/shared/` | shared basis of the app family as a package of its own (`crystallography-shared`, npm workspace): styles, fonts, help, quiz, building blocks of the notes, formatting, tools, tests |
| `tests/` | automatic tests (Node, without a test library); shared helpers in `tests/helpers.ts` |
| `vite.config.ts`, `tsconfig.json`, `eslint.config.mjs` | build, type check (TypeScript, strict), ESLint |
| `docs/` | concepts of the app (`konzept-2d-app.md`, `konzept-muster-entwerfen.md`), pictures for README and GitHub, test address via Cloudflare (`cloudflare.md`) |
| `wrangler.jsonc` | delivery of `dist/` via Cloudflare; uploaded by GitHub (`.github/workflows/ci.yml`) |

### Shared basis

The app belongs to a family of learning apps with the same look, the same operation and notes and quiz built the same way; the [family guide](https://github.com/manganite/crystallography-common/blob/main/LEITFADEN.md) is in [crystallography-common](https://github.com/manganite/crystallography-common). What can be shared lies here in the package `packages/shared/`, taken over from crystallography-common v0.26.0 (commit 8b0f1ee) and rewritten in TypeScript since. The app includes it as `crystallography-shared/…`.

The calculation core [symcrys](https://github.com/manganite/symcrys) comes as an npm package in a fixed version; a new version: `npm install symcrys@X.Y.Z --save-exact`. Changes to calculations belong in symcrys.

### Tests

```bash
npm test
```

Checked are the data of all 17 plane groups against the calculation (ITA Part 6), the drawings (metric, assignment of the lines to the viewing directions), Schoenflies symbols and signatures, “Step by step”, the origin of the elements from the generators, “Draw” in the mode “Design a pattern”, the mode “Lattice and basis” (structures of all 17 groups are recognised, also with a shifted origin and another scale; tolerances just next to special metrics and positions), the link addresses (there and back), the quiz questions (structure, relation to the notes, pictures, answers recalculated after books, Moodle export) as well as release consistency (version, changelog, pages of the build), the shared package, the plane groups from symcrys against the transcription of ITA (2006, `tests/ita2006.ts`) and the earlier calculation of the app (`tests/previous.ts`), and that app, notes and README contain no references to courses. The same tests run on every pull request in GitHub Actions, together with type check, ESLint, build, check of the offline list, of the PDF version of the notes and of the operation in the browser.

Further commands (versions of the tools in `package.json`):

```bash
npm run typecheck            # type check (tsc)
npm run lint             # ESLint, rules in packages/shared/tools/eslint-base.mjs
npm run build            # builds into dist/
node tools/check-build.ts   # offline list covers the built app
```

- Notes as PDF: `npm run pdf` (after the build; needs Playwright with Chromium)
- Pictures of the help page: `npm run help-images`
- Browser tests of the shared building blocks: `npm run test:browser`
- Quiz for Moodle: `node tools/moodle-export.ts quiz.xml` (English; German with `--lang de`; with `--draft` also the unreviewed questions)
- Checking the operation in the browser: `npm run build`, then `npm run check:browser` (clicking and dragging with the mouse, link, key data, console; needs Playwright with Chromium). Also runs in CI.
- Review and feedback on the quiz: in the shared question list of the app family (crystallography-common, `fragenliste/`). A question only becomes “reviewed” once its subject matter has been approved there.

### Versions and releases

The app follows [Semantic Versioning](https://semver.org/); changes are listed in the [CHANGELOG](CHANGELOG.md). Every change goes through a branch and a pull request into `main` (`main` is protected; CI must be green). The live site changes only with a release:

1. Release PR: raise the version in `src/version.ts`, `package.json` (then `npm install`, so that `package-lock.json` follows) and `CITATION.cff` (with `date-released`) (which number goes up: family guide, section 9); in `CHANGELOG.md` move the entries under `## [Unreleased]` under a new heading `## [x.y.z] - YYYY-MM-DD` and add the links at the end.
2. After the merge, set the tag on the latest state of `main`:
   ```bash
   git fetch && git log --oneline -1 origin/main     # is this the release PR?
   git -c user.email=6277652+manganite@users.noreply.github.com tag -a vX.Y.Z -m "vX.Y.Z" origin/main
   git push origin vX.Y.Z
   ```

   The noreply address is needed because GitHub otherwise rejects a tag with a private e-mail address (GH007).

The tag starts two workflows: `release.yml` creates the GitHub release with the notes from the changelog and the notes of the app as PDF, `deploy.yml` checks the state and publishes it on GitHub Pages. Serving the app at symcrys.org/plane-groups/ is not set up yet ([#10](https://github.com/symcrys/plane-groups/issues/10)): until it is, do not tag a release.

If `deploy.yml` fails in the step “Deploy to GitHub Pages” with “Fetching artifact metadata failed” although “Upload artifact” succeeded, “Re-run” does not help: the repeated job (in the same run) uploads the artifact once more and then fails with “Multiple artifacts named "github-pages"”. Instead, start a new run on the tag: under Actions choose the workflow “Deploy to GitHub Pages”, “Run workflow”, under “Use workflow from” the tag under “Tags”, or with

```bash
gh api -X POST repos/symcrys/plane-groups/actions/workflows/deploy.yml/dispatches -f ref=vX.Y.Z   # answer 204 without content
```

(happened with the release of 12 November 2026, crystallography-common#142).

## Basis and sources

- International Tables for Crystallography, Vol. A, 5th ed., ed. Th. Hahn, Springer, Dordrecht 2006, section 2.2 and Part 6: diagrams, symbols, symmetry operations, Wyckoff positions, asymmetric unit; basis of the data and tests.
- W. Borchardt-Ott, H. Sowa: *Kristallographie. Eine Einführung für Studierende der Naturwissenschaften*, Springer, Berlin 2018, [doi:10.1007/978-3-662-56816-3](https://doi.org/10.1007/978-3-662-56816-3): terms (lattice, basis, unit cell, plane groups, point positions).
- F. Hoffmann: *Faszination Kristalle und Symmetrie. Einführung in die Kristallographie*, Springer Fachmedien, Wiesbaden 2016, [doi:10.1007/978-3-658-09581-9](https://doi.org/10.1007/978-3-658-09581-9): patterns in everyday life and art, brickwork, tilings, lattice planes.
- J. H. Conway, H. Burgiel, C. Goodman-Strauss: *The Symmetries of Things*: signatures (orbifold notation), colour symmetry.

The sources of each chapter are given in the notes.

## Origin

The domain author is Thomas Lottermoser (ETH Zurich). Code, notes and quiz were created with the help of [Claude Code](https://claude.com/claude-code), an AI tool by Anthropic. Statements about the subject rest on the sources named and are, where possible, recalculated in tests. The author approves the subject matter of notes and quiz; quiz questions appear only after this approval.

## Feedback

Please report errors, remarks on the subject matter of notes and quiz and suggestions as an [issue](https://github.com/symcrys/plane-groups/issues/new/choose). Do not report security vulnerabilities publicly but as described in [SECURITY.md](SECURITY.md).

## Citing

Whoever mentions the app in teaching or publications finds the details in [`CITATION.cff`](CITATION.cff) or on GitHub under “Cite this repository”.

## Licence

The app is under the MIT licence ([`LICENSE`](LICENSE)). The fonts in `packages/shared/fonts/` are under the SIL Open Font License 1.1 (licence texts included).
