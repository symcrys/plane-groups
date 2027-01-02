// Texts of the help page (shared guide §5.3, crystallography-common#114): purpose, modes, operating concepts of the
// app, areas for reference, further guides, typical questions and additions to the shared texts. Data file (shared
// guide §9). Put together in src/help-data.ts; shared texts in @symcrys/app-kit js/help-shared. The help page
// explains the operation; for the technical terms it refers to the notes.
//
// Areas: the entries with `showIt` get a number in the image (order of the list); `id` is the anchor `<mode>-<id>`,
// target of the references from the ⓘ (`help` in SECTIONS, src/help-texts.ts). What is the same in several modes is
// written once as a constant and as an area per mode (order of the page).

import { t } from '@symcrys/app-kit/js/language.js';
import type { HelpArea, HelpEntry, HelpPart, HelpQuestion, HelpText } from '@symcrys/app-kit/js/help-page.js';
import type { Walkthrough, ImageAction } from '@symcrys/app-kit/js/walkthrough.js';

/** Purpose of the app (overview). */
export const PURPOSE = t(`<p>Die App zeigt, wie sich ein ebenes Muster aus Gitter und Motiv aufbaut und welche Symmetrie es hat. Man kann
  damit die 17 Ebenengruppen mit ihren Symmetrieelementen, Lagen und Operationen erkunden, die Gruppe einer selbst
  gebauten Struktur bestimmen lassen und Muster in einer gewählten Gruppe entwerfen. Neben jeder Zelle steht ein
  Ausschnitt des unendlichen Musters. Der Bereich <a href="#learn">„Lernen“</a> führt in 18 Einheiten durch den
  Stoff.</p>`, `<p>The app shows how a plane pattern is built from a lattice and a motif and which symmetry it has. You can use it
  to explore the 17 plane groups with their symmetry elements, positions and operations, to have the group of a structure
  you built determined, and to design patterns in a chosen group. Next to each cell there is a part of the infinite
  pattern. The area <a href="#learn">“Learn”</a> leads through the subject in 18 units.</p>`);

/** What the modes are for (id as in help-data.ts). */
export const MODE_PURPOSE = {
  group: t('Verstehen: eine Ebenengruppe wählen und ihr Symmetriegerüst, ihre Lagen und Operationen erkunden, auch Schritt für Schritt.', 'Understand: choose a plane group and explore its symmetry diagram, its positions and operations, also step by step.'),
  structure: t('Analysieren: eine Struktur aus Gitter und Motiven aufbauen; die App bestimmt ihre Ebenengruppe.', 'Analyse: build a structure from a lattice and motifs; the app determines its plane group.'),
  design: t('Gestalten: in einer gewählten Gruppe Motive setzen und Striche zeichnen; jedes erscheint mit allen Operationen der Gruppe.', 'Design: place motifs and draw strokes in a chosen group; each appears with all operations of the group.'),
};

/** Operating concepts of the app (after the shared ones). */
export const CONCEPTS: HelpText[] = [
  {
    id: 'panels',
    title: t('Zelle und Muster', 'Cell and pattern'),
    text: t(`<p>Tafel A zeigt eine Elementarzelle: in „Ebenengruppen“ das Symmetriegerüst, in „Gitter und Basis“ die Struktur
      mit gegebener und konventioneller Zelle, in „Muster entwerfen“ den Entwurf. Dort bedient man: Objekt oder Motive
      ziehen, setzen, zeichnen. Tafel B zeigt einen Ausschnitt des unendlichen Musters, das daraus entsteht.</p>`, `<p>Panel A shows one unit cell: in “Plane groups” the symmetry diagram, in “Lattice and basis” the structure with
      the given and the conventional cell, in “Design a pattern” the design. This is where you work: drag, place and draw
      the object or motifs. Panel B shows a part of the infinite pattern that results from it.</p>`),
  },
  {
    id: 'explanations',
    title: t('Erklärungen im Symmetriegerüst', 'Explanations in the symmetry diagram'),
    text: t(`<p>Im Modus „Ebenengruppen“ stehen über dem Symmetriegerüst unter „Erklärung“ drei Erklärungen: <b>Schritt für Schritt</b> bildet
      das Objekt mit jeder Operation einzeln ab, <b>Aufbau aus Erzeugenden</b> lässt die Symmetrieelemente nacheinander
      entstehen, <b>Herkunft der Elemente</b> zeigt zu einem angetippten Element, aus welchen zwei Operationen es folgt.
      Es wirkt immer nur eine; ein zweiter Klick wählt sie ab. Die Leiste auf der Zeichnung schaltet ihre Schritte
      durch (◀ ▶), spielt sie ab oder schliesst die Erklärung (×). Während einer Erklärung ruhen Zoom und Füllen. Auf dem Tablet steht dann das Symmetriegerüst allein; ⤢ holt das Muster zurück.</p>`, `<p>In the mode “Plane groups”, “Explanation” above the symmetry diagram offers three explanations: <b>Step by step</b>
      maps the object with one operation after the other, <b>Build from generators</b> lets the symmetry elements appear
      one after another, <b>Origin of the elements</b> shows, for an element you tap, from which two operations it
      follows. Only one is active at a time; a second click deselects it. The bar on the drawing moves through its steps
      (◀ ▶), plays them or closes the explanation (×). Zoom and filling pause during an explanation. On a tablet the symmetry diagram is then shown alone; ⤢ brings the pattern back.</p>`),
  },
  {
    id: 'snap',
    title: t('Einrasten', 'Snap'),
    text: t(`<p>Der Schalter „Einrasten“ im Kopf von Tafel A lässt beim Ziehen springen: das Objekt in „Ebenengruppen“ auf
      Drehpunkte und Spiegellinien, ein Motiv im Entwurf zuerst dorthin, sonst auf Zwölftel der Zelle, ein Motiv in
      „Gitter und Basis“ auf Zwölftel. In beiden Modi mit Basis rastet zudem die Drehung eines Motivs am Regler auf 15°
      ein. In „Ebenengruppen“ ruht der Schalter ohne Objekt.</p>`, `<p>With the switch “Snap” in the header of panel A, dragging jumps into place: the object in “Plane groups” to
      rotation points and mirror lines, a motif in the design first there, otherwise to twelfths of the cell, a motif in
      “Lattice and basis” to twelfths. In both modes with a basis, turning a motif with the slider also snaps to 15°. In
      “Plane groups” the switch pauses when there is no object.</p>`),
  },
  {
    id: 'orbit',
    title: t('Motive im Entwurf', 'Motifs in the design'),
    text: t(`<p>Im Entwurf erscheint jedes Motiv mit allen Bildern der Gruppe; zusammen bilden sie eine Bahn. Ziehen, Drehen
      und Entfernen eines Bildes wirken auf die ganze Bahn. Gleiche Bilder erscheinen einmal; liegt ein Motiv ohne die
      Lagesymmetrie seiner Lage auf einem Symmetrieelement, liegen mehrere Bilder übereinander. Höchstens 48 Bilder;
      Gruppen, mit denen es mehr würden, sind gesperrt.</p>`, `<p>In the design each motif appears with all its images under the group; together they form an orbit. Dragging,
      turning and removing one image act on the whole orbit. Identical images appear once; if a motif without the site
      symmetry of its position lies on a symmetry element, several images lie on top of one another. At most 48 images;
      groups that would give more are disabled.</p>`),
  },
  {
    id: 'areas',
    title: t('Erkunden und Lernen', 'Explore and Learn'),
    text: t(`<p>Die App hat zwei Bereiche, gewählt in der Kopfzeile. <b>Erkunden</b> sind die Zeichnungen mit den drei
      Modi: Hier stellt man ein, was man sehen will. <b>Lernen</b> führt durch den Stoff, mit Lesetext, Experimenten und
      Fragen neben der Zeichnung; was man dort tun kann, steht unter <a href="#learn">„Lernen“</a>.</p>`, `<p>The app has two areas, chosen in the header. <b>Explore</b> is the drawings with the three modes: here you set up
      what you want to see. <b>Learn</b> leads through the subject, with reading text, experiments and questions next to
      the drawing; what you can do there is described under <a href="#learn">“Learn”</a>.</p>`),
  },
  {
    id: 'transitions',
    title: t('Zwischen den Modi', 'Between the modes'),
    text: t(`<p>Aus „Gitter und Basis“ und „Muster entwerfen“ öffnet „im Modus „Ebenengruppen“ ansehen“ in den Kenndaten die
      Gruppe mit Symmetriegerüst, Lagen und Operationen. „In „Muster entwerfen“ weiterbearbeiten“ übernimmt eine Struktur
      mit ihrer bestimmten Gruppe in den Entwurf und ersetzt ihn; einen Weg zurück gibt es nicht. Ein Wechsel über die Tabs
      lässt den Stand jedes Modus stehen.</p>`, `<p>From “Lattice and basis” and “Design a pattern”, “view in the mode “Plane groups”” in the key data opens the
      group with symmetry diagram, positions and operations. “Continue in “Design a pattern”” takes a structure with its
      determined group into the design and replaces it; there is no way back. Switching with the tabs keeps the state of
      each mode.</p>`),
  },
];

/** Entries that are the same in several modes. */
const RESET_E = { showIt: '#reset-all', name: t('Zurücksetzen', 'Reset'), text: t('Alle Einstellungen auf den Startzustand der App; ein zweiter Klick bestätigt. Quiz und Experimente bleiben. In schmalen Fenstern und am Handy steht der Knopf im Menü „☰“, in einer Einheit auf breiten Fenstern in der Kopfzeile.', 'All settings back to the start state of the app; a second click confirms. Quiz and experiments are kept. In narrow windows and on the phone the button is in the “☰” menu, in a unit on wide windows it is in the header.') };
const SHARE_E = { showIt: '#m-share > summary', name: t('Menü „Teilen“', '“Share” menu'), text: t('Link auf diese Ansicht und die Zeichnungen als Bild.', 'Link to this view and the drawings as images.') };
const MODES_E = { showIt: '.header .tabs', name: t('Modi', 'Modes'), text: t('Ebenengruppen, Gitter und Basis, Muster entwerfen. Jeder Modus behält seinen Stand.', 'Plane groups, Lattice and basis, Design a pattern. Each mode keeps its state.') };
const FULLSCREEN_E = { showIt: '#fullscreen-on', name: t('Vollbild', 'Full screen'), text: t('Die Zeichnungen so gross wie möglich, mit der Werkzeugzeile; in den Modi mit Basis öffnet „Motiv“ Basis und Gitter. „Zurück“ oder Esc beendet es.', 'The drawings as large as possible, with the toolbar; in the modes with a basis, “Motif” opens basis and lattice. “Back” or Esc ends it.') };
const LARGE_A = { showIt: '.p-a [data-large]', name: t('Allein zeigen', 'Show alone'), text: t('⤢ zeigt diese Zeichnung allein und gross, ein zweiter Klick wieder beide.', '⤢ shows this drawing alone and large, a second click both again.') };
const ZOOM = { name: t('Zoom', 'Zoom'), text: t('Mit zwei Fingern oder dem Mausrad. Mit Zoom verschieben zwei Finger, Leertaste + Ziehen oder die Pfeiltasten den Ausschnitt; „Ganze Zeichnung zeigen“ bzw. „Startgrösse“ erscheint dann unten rechts. Für die Tastatur erscheinen dort auch + und −, sobald einer den Fokus hat.', 'With two fingers or the mouse wheel. When zoomed, two fingers, space + drag or the arrow keys move the view; “Show the whole drawing” or “Initial size” then appears at the bottom right. For the keyboard, + and − also appear there as soon as one of them has the focus.') };
const SNAP = { showIt: '#tool-snap', name: t('Einrasten', 'Snap'), text: t('Schalter: beim Ziehen auf besondere Stellen springen (siehe Bedienkonzepte).', 'Switch: jump to special places while dragging (see “How the controls work”).') };
const LEGEND = { showIt: '#legend', name: t('Legende', 'Legend'), text: t('Zeichen und Farben der Zeichnung und was ein Klick oder Tippen tut; was die Zeichen fachlich bedeuten, erklärt das <a href="notes.html#diagrams">Skript, Abschn. 5.3</a>.', 'Symbols and colours of the drawing and what a click or tap does; what the symbols mean is explained in the <a href="notes.html#diagrams">notes, sec. 5.3</a>.') };
const DESIGN = '#m=design&g=p4mm&basis=flag,0,1/10,1/5,0';

/** Sheets and menus, one area per mode. */
const menus = (mode: 'group' | 'structure' | 'design'): HelpArea[] => [
  {
    id: 'menu-elements', mode: mode, title: t('Optionen „Elemente“', '“Elements” options'), viewport: '#m-elements > .menu',
    entryList: [{ id: 'elements', showIt: '#sec-elements > summary', name: t('Elemente', 'Elements'), text: t('Gleich in allen Modi: nach Blickrichtung färben, Symmetrieelemente auch im Muster.', 'The same in all modes: colour by viewing direction, symmetry elements in the pattern too.') }],
  },
  ...(mode === 'group' ? [{
    id: 'menu-object', mode: mode, title: t('Optionen „Objekt“', '“Object” options'), viewport: '#m-object > .menu',
    entryList: [{ id: 'object', showIt: '#sec-object > summary', name: t('Objekt', 'Object'), text: t('Form (Fähnchen oder Kreis mit Komma), Lage x, y in Bruchteilen der Zelle, Grösse, Bilder rund um die Zelle wie in den International Tables und „Objekt zurücksetzen“.', 'Shape (flag or circle with comma), position x, y in fractions of the cell, size, images around the cell as in the International Tables, and “Reset object”.') }],
  }] : []),
  {
    id: 'menu-au', mode: mode, title: t('Optionen „Asym. Einheit“', '“Asym. unit” options'), viewport: '#m-au > .menu',
    entryList: [{ id: 'au', showIt: '#sec-au > summary', name: t('Füllen', 'Fill'), text: t('Die asymmetrische Einheit füllen und mit allen Operationen vervielfältigen.', 'Fill the asymmetric unit and reproduce it with all operations.') }],
  },
  {
    id: 'share', mode: mode, title: t('Menü „Teilen“', '“Share” menu'), viewport: '#m-share > .menu',
    entryList: [
      { showIt: '#copy-link', name: t('Link kopieren', 'Copy link'), text: t('Link auf diese Ansicht. Der Stand wird im Browser auch von selbst gespeichert.', 'Link to this view. The state is also saved in the browser automatically.') },
      { showIt: '#export-a', name: t('Zeichnung als Bild', 'Drawing as image'), text: t('Die linke Zeichnung kopieren oder als SVG- bzw. PNG-Datei speichern.', 'Copy the left drawing or save it as an SVG or PNG file.') },
      { showIt: '#export-b', name: t('Muster als Bild', 'Pattern as image'), text: t('Das Muster kopieren oder als SVG- bzw. PNG-Datei speichern.', 'Copy the pattern or save it as an SVG or PNG file.') },
    ],
  },
];
/** The pattern is the same in all modes; one area per mode, so that it comes after the drawing. */
const PANEL_B: HelpEntry[] = [
  { showIt: '.p-b .headChip', name: t('Tapete', 'Wallpaper'), text: t('Das Muster ohne Zelle und Symmetrieelemente.', 'The pattern without cell and symmetry elements.') },
  { showIt: '.p-b [data-large]', name: t('Allein zeigen', 'Show alone'), text: t('⤢ zeigt das Muster allein und gross, ein zweiter Klick wieder beide.', '⤢ shows the pattern alone and large, a second click both again.') },
  { showIt: '#image-b', name: t('Muster', 'Pattern'), text: t('Ausschnitt des unendlichen Musters; hervorgehoben ist die Elementarzelle bzw. in „Gitter und Basis“ die konventionelle Zelle.', 'Part of the infinite pattern; the unit cell is highlighted, or in “Lattice and basis” the conventional cell.') },
  ZOOM,
];

/** Areas for reference (per mode). */
export const AREAS: HelpArea[] = [
  // plane groups
  {
    id: 'header', mode: 'group', title: t('Kopfzeile', 'Header'), viewport: '.header',
    entryList: [
      MODES_E,
      { showIt: '#areas', name: t('Erkunden und Lernen', 'Explore and Learn'), text: t('Die zwei Bereiche der App (siehe Bedienkonzepte).', 'The two areas of the app (see “How the controls work”).') },
      { showIt: '#m-steps > summary', name: t('Erste Schritte', 'First steps'), text: t('Öffnet die ersten Schritte des Modus; verschwindet, sobald die Karte geschlossen ist.', 'Opens the first steps of the mode; gone once the card is closed.') },
      { showIt: '.header [data-theme-switch]', name: t('Hell oder Dunkel', 'Light or dark'), text: t('Wechselt zwischen heller und dunkler Darstellung; ohne Wahl gilt die Einstellung des Geräts.', 'Switches between light and dark; without a choice the setting of the device applies.') },
    ],
  },
  {
    id: 'bars', mode: 'group', title: t('Leisten oben', 'Bars at the top'), viewport: '.bars',
    entryList: [
      { id: 'group', showIt: '#m-group > summary', name: t('Ebenengruppe', 'Plane group'), text: t('Menü mit einem Knopf je Gruppe, geordnet nach Kristallsystem; ‹ und › gehen zur vorigen bzw. nächsten.', 'Menu with one button per group, ordered by crystal system; ‹ and › go to the previous or next one.') },
      { showIt: '#content .chips', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, Objekt und asymmetrische Einheit ein- und ausblenden; ▾ neben jedem öffnet die Optionen dazu.', 'Show and hide symmetry elements, object and asymmetric unit; ▾ next to each opens its options.') },
      { showIt: '#m-lattice > summary', name: t('Menü „Gitter“', '“Lattice” menu'), text: t('Achsenverhältnis und Winkel.', 'Axis ratio and angle.') },
      RESET_E, SHARE_E, FULLSCREEN_E,
    ],
  },
  ...menus('group'),
  {
    id: 'menu-lattice', mode: 'group', title: t('Menü „Gitter“', '“Lattice” menu'), viewport: '#m-lattice > .menu',
    entryList: [{ id: 'lattice', showIt: '#sec-lattice > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ, soweit das Kristallsystem sie freigibt; die Gruppe bleibt erhalten.', 'b/a and γ, as far as the crystal system leaves them free; the group stays.') }],
  },
  {
    id: 'panel-a', mode: 'group', title: t('Symmetriegerüst', 'Symmetry diagram'), viewport: '.figs', urlState: '#m=group&step=2',
    entryList: [
      { showIt: '#m-explanation > summary', name: t('Erklärung', 'Explanation'), text: t('„Schritt für Schritt“, „Aufbau aus Erzeugenden“, „Herkunft der Elemente“; höchstens eine ist gewählt (siehe Bedienkonzepte).', '“Step by step”, “Build from generators”, “Origin of the elements”; at most one is selected (see “How the controls work”).') },
      { showIt: '.p-a .headChip', name: '2 × 2', text: t('Vier Elementarzellen statt einer. In einem schmalen Fenster unter ▾ neben „Elemente“, am Handy im Menü „Ansicht“.', 'Four unit cells instead of one. In a narrow window under ▾ next to “Elements”, on a phone in the menu “View”.') },
      SNAP, LARGE_A,
      { showIt: '#image-a', name: t('Symmetriegerüst', 'Symmetry diagram'), text: t('Eine Elementarzelle mit allen Symmetrieelementen und dem Objekt mit seinen Bildern. Das Objekt lässt sich ziehen; eine Stelle antippen setzt es dorthin.', 'One unit cell with all symmetry elements and the object with its images. The object can be dragged; tapping a place puts it there.') },
      { showIt: '#explain-bar', name: t('Leiste der Erklärung', 'Bar of the explanation'), text: t('Schritt zurück und weiter, die Nummer des Schritts, „Abspielen“ und Schliessen; nur, solange eine Erklärung gewählt ist.', 'Step back and forward, the number of the step, “Play” and close; only while an explanation is selected.') },
      LEGEND, ZOOM,
    ],
  },
  { id: 'panel-b', mode: 'group', title: t('Muster', 'Pattern'), viewport: '.p-b', entryList: PANEL_B },
  {
    id: 'keyData', mode: 'group', title: t('Kenndaten', 'Key data'), viewport: '#info',
    text: t('<p>Aufgebaut wie eine Seite der International Tables (siehe <a href="notes.html#ita-page">Skript, Abschn. 6.4</a>).</p>', '<p>Laid out like a page of the International Tables (see <a href="notes.html#ita-page">notes, sec. 6.4</a>).</p>'),
    entryList: [
      { showIt: '#info .info-head', name: t('Symbol', 'Symbol'), text: t('Hermann-Mauguin-Symbol, Nummer und Kristallsystem der Gruppe.', 'Hermann–Mauguin symbol, number and crystal system of the group.') },
      { showIt: '#info .posBox', name: t('Lage des Objekts', 'Position of the object'), text: t('Wyckoff-Lage, Lagesymmetrie und wie oft das Objekt je Zelle erscheint.', 'Wyckoff position, site symmetry and how often the object appears per cell.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe, Patterson-Symmetrie, Signatur nach Conway, Operationen je Zelle, Ursprung, asymmetrische Einheit.', 'Bravais lattice, point group, Patterson symmetry, Conway signature, operations per cell, origin, asymmetric unit.') },
      { showIt: '#info .auParts', name: t('Bedingungen der asymmetrischen Einheit', 'Conditions of the asymmetric unit'), text: t('Eine Bedingung antippen: Das Symmetriegerüst zeigt, wo sie erfüllt ist; alle zusammen ergeben die asymmetrische Einheit.', 'Tap a condition: the symmetry diagram shows where it holds; all together give the asymmetric unit.') },
    ],
  },
  {
    id: 'cards', mode: 'group', title: t('Operationen und Lagen', 'Operations and positions'), viewport: '.cards',
    entryList: [
      { showIt: '#card-ops', name: t('Symmetrieoperationen', 'Symmetry operations'), text: t('Jede Operation mit ihrer Nummer nach den International Tables: ihre Art und, falls vorhanden, der Ort ihres Symmetrieelements, daneben ihre Wirkung auf einen Punkt, also wohin sie den Punkt <i>x</i>, <i>y</i> bringt.', 'Each operation with its number as in the International Tables: its kind and, where it has one, the location of its symmetry element, next to it its effect on a point, that is, where it takes the point <i>x</i>, <i>y</i>.') },
      { showIt: '#card-positions', name: t('Lagen', 'Positions'), text: t('Die Wyckoff-Lagen mit den Koordinaten äquivalenter Punkte; in der allgemeinen Lage tragen sie die Nummern der Symmetrieoperationen. „setzen“ legt das Objekt auf eine Lage.', 'The Wyckoff positions with the coordinates of equivalent points; in the general position they carry the numbers of the symmetry operations. “set” puts the object at a position.') },
    ],
  },
  // Lattice and basis
  {
    id: 'bars', mode: 'structure', title: t('Leisten oben', 'Bars at the top'), viewport: '.bars',
    entryList: [
      { id: 'structure', showIt: '#s-preset', name: t('Vorgabe', 'Preset'), text: t('Eine fertige Struktur laden; ↺ stellt sie wieder her.', 'Load a ready-made structure; ↺ restores it.') },
      { showIt: '#content .chips', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, konventionelle Zelle, asymmetrische Einheit und Bindungen ein- und ausblenden; ▾ neben „Elemente“ und „Asym. Einheit“ öffnet Optionen.', 'Show and hide symmetry elements, conventional cell, asymmetric unit and bonds; ▾ next to “Elements” and “Asym. unit” opens options.') },
      RESET_E, SHARE_E, FULLSCREEN_E,
    ],
  },
  ...menus('structure'),
  {
    id: 'panel-a', mode: 'structure', title: t('Struktur', 'Structure'), viewport: '.figs',
    entryList: [
      SNAP, LARGE_A,
      { showIt: '#image-a', name: t('Struktur', 'Structure'), text: t('Gegebene Zelle (a, b) und konventionelle Zelle (a′, b′) mit den Symmetrieelementen der bestimmten Gruppe.', 'Given cell (a, b) and conventional cell (a′, b′) with the symmetry elements of the determined group.') },
      LEGEND, ZOOM,
    ],
  },
  {
    id: 'tools', mode: 'structure', title: t('Werkzeuge', 'Tools'), viewport: '.toolbar',
    entryList: [
      { showIt: '#s-tool-shift', name: t('Werkzeuge', 'Tools'), text: t('<b>Wählen und ziehen</b>: Motiv antippen wählt es, Ziehen verschiebt es, Ziehen ins Leere verschiebt bei Zoom den Ausschnitt. <b>Hinzufügen</b>: eine Stelle antippen setzt ein neues Motiv mit den Einstellungen der Basis.', '<b>Select</b>: tapping a motif selects it, dragging moves it, dragging empty space moves the view when zoomed. <b>Add</b>: tapping a place puts a new motif there with the settings of the basis.') },
      { showIt: '#undo', name: t('Bearbeiten', 'Edit'), text: t('<b>Rückgängig</b> nimmt die letzte Änderung an den Motiven zurück, <b>Entfernen</b> und <b>Alle Motive</b> leeren die Basis teilweise oder ganz.', '<b>Undo</b> takes back the last change of the motifs, <b>Remove</b> and <b>All motifs</b> empty the basis partly or completely.') },
    ],
  },
  {
    id: 'construction', mode: 'structure', title: t('Basis und Gitter', 'Basis and lattice'), viewport: '.construction',
    entryList: [
      { id: 'basis', showIt: '#sec-basis > summary', name: t('Basis', 'Basis'), text: t('Form und Farbe des Motivs, Drehung, Gespiegelt (nur bei chiralen Motiven), Grösse; gilt für das gewählte Motiv, ohne Wahl für das nächste neue.', 'Shape and colour of the motif, rotation, mirrored (chiral motifs only), size; applies to the selected motif, without a selection to the next new one.') },
      { id: 'sLattice', showIt: '#sec-sLattice > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ der gegebenen Zelle, ohne Bindung an ein Kristallsystem; zwei Knöpfe setzen quadratische bzw. hexagonale Metrik.', 'b/a and γ of the given cell, not tied to a crystal system; two buttons set a square or hexagonal metric.') },
    ],
  },
  { id: 'panel-b', mode: 'structure', title: t('Muster', 'Pattern'), viewport: '.p-b', entryList: PANEL_B },
  {
    id: 'keyData', mode: 'structure', title: t('Kenndaten', 'Key data'), viewport: '#info',
    entryList: [
      { showIt: '#info .info-head', name: t('Bestimmte Gruppe', 'Determined group'), text: t('Symbol, Nummer und Kristallsystem der Gruppe, die die App aus Gitter und Basis bestimmt; „im Modus „Ebenengruppen“ ansehen“.', 'Symbol, number and crystal system of the group that the app determines from lattice and basis; “view in the mode “Plane groups””.') },
      { showIt: '#info #s-next', name: t('In „Muster entwerfen“ weiterbearbeiten', 'Continue in “Design a pattern”'), text: t('Übernimmt die Struktur mit ihrer Gruppe in den Entwurf und ersetzt ihn; darunter, was dabei geschieht oder warum es nicht geht.', 'Takes the structure with its group into the design and replaces it; below, what happens in doing so or why it is not possible.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe, Operationen je Zelle, konventionelle Zelle und Ursprung.', 'Bravais lattice, point group, operations per cell, conventional cell and origin.') },
      { showIt: '#info > .tabwrap', name: t('Basis', 'Basis'), text: t('Je Motiv seine Lage in beiden Zellen, Wyckoff-Lage und Lagesymmetrie; nach einer Änderung auch, wie sich die Gruppe geändert hat.', 'For each motif its position in both cells, Wyckoff position and site symmetry; after a change also how the group has changed.') },
    ],
  },
  // design a pattern
  {
    id: 'bars', mode: 'design', title: t('Leisten oben', 'Bars at the top'), viewport: '.bars', urlState: DESIGN,
    entryList: [
      { id: 'designGroup', showIt: '#m-design-group > summary', name: t('Ebenengruppe', 'Plane group'), text: t('Die Gruppe des Entwurfs; ‹ und › gehen zur vorigen bzw. nächsten.', 'The group of the design; ‹ and › go to the previous or next one.') },
      { showIt: '#content .chips', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, asymmetrische Einheit und Bindungen ein- und ausblenden; ▾ neben „Elemente“ und „Asym. Einheit“ öffnet Optionen.', 'Show and hide symmetry elements, asymmetric unit and bonds; ▾ next to “Elements” and “Asym. unit” opens options.') },
      RESET_E, SHARE_E, FULLSCREEN_E,
    ],
  },
  ...menus('design'),
  {
    id: 'panel-a', mode: 'design', title: t('Entwurf', 'Design'), viewport: '.figs', urlState: DESIGN,
    entryList: [
      SNAP, LARGE_A,
      { showIt: '#image-a', name: t('Entwurf', 'Design'), text: t('Elementarzelle mit den Symmetrieelementen der gewählten Gruppe, den Motiven und Strichen.', 'Unit cell with the symmetry elements of the chosen group, the motifs and strokes.') },
      LEGEND, ZOOM,
    ],
  },
  {
    id: 'tools', mode: 'design', title: t('Werkzeuge', 'Tools'), viewport: '.toolbar', urlState: DESIGN,
    entryList: [
      { showIt: '#s-tool-shift', name: t('Werkzeuge', 'Tools'), text: t('<b>Wählen und ziehen</b>: ein Bild antippen wählt seine Bahn, Ziehen verschiebt sie. <b>Hinzufügen</b>: eine Stelle antippen setzt ein neues Motiv mit allen Bildern. <b>Zeichnen</b>: Ziehen zeichnet einen Strich in der Farbe der Atomsorte, mit allen Operationen der Gruppe. <b>Radieren</b>: Ziehen entfernt die überfahrenen Stücke der Striche, an allen Kopien zugleich.', '<b>Select</b>: tapping an image selects its orbit, dragging moves it. <b>Add</b>: tapping a place puts a new motif there with all its images. <b>Draw</b>: dragging draws a stroke in the colour of the atom type, with all operations of the group. <b>Erase</b>: dragging removes the parts of the strokes you pass over, on all copies at once.') },
      { showIt: '#undo', name: t('Bearbeiten', 'Edit'), text: t('<b>Rückgängig</b> nimmt die letzte Änderung an Motiven oder Strichen zurück, <b>Entfernen</b> das gewählte Motiv mit allen Bildern; <b>Alle Motive</b> bzw. <b>Alle Striche</b> löschen, das jeweils andere bleibt. Striche stehen nur im Speicher des Browsers, nicht im Link.', '<b>Undo</b> takes back the last change of motifs or strokes, <b>Remove</b> deletes the selected motif with all its images; <b>All motifs</b> and <b>All strokes</b> delete these, the others stay. Strokes are only in the storage of the browser, not in the link.') },
    ],
  },
  {
    id: 'construction', mode: 'design', title: t('Basis und Gitter', 'Basis and lattice'), viewport: '.construction', urlState: DESIGN,
    entryList: [
      { id: 'basis', showIt: '#sec-basis > summary', name: t('Basis', 'Basis'), text: t('Wie in „Gitter und Basis“; die Einstellungen gelten für die ganze Bahn des gewählten Motivs.', 'As in “Lattice and basis”; the settings apply to the whole orbit of the selected motif.') },
      { id: 'sLattice', showIt: '#sec-sLattice > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ, soweit das Kristallsystem der Gruppe sie freigibt.', 'b/a and γ, as far as the crystal system of the group leaves them free.') },
    ],
  },
  { id: 'panel-b', mode: 'design', title: t('Muster', 'Pattern'), viewport: '.p-b', urlState: DESIGN, entryList: PANEL_B },
  {
    id: 'keyData', mode: 'design', title: t('Kenndaten', 'Key data'), viewport: '#info', urlState: DESIGN,
    entryList: [
      { showIt: '#info .info-head', name: t('Gewählte Gruppe', 'Chosen group'), text: t('Symbol, Nummer und Kristallsystem; gewählt, nicht bestimmt; „im Modus „Ebenengruppen“ ansehen“.', 'Symbol, number and crystal system; chosen, not determined; “view in the mode “Plane groups””.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe, Operationen je Zelle.', 'Bravais lattice, point group, operations per cell.') },
      { showIt: '#info > .tabwrap', name: t('Motive', 'Motifs'), text: t('Je Motiv Wyckoff-Lage, Lagesymmetrie und Zahl der Bilder, auch der übereinanderliegenden.', 'For each motif Wyckoff position, site symmetry and number of images, including those on top of one another.') },
    ],
  },
];

/** A stroke in the cell for the images of the guide “draw” (tool and strokes are not in the address). */
const STROKE: ImageAction[] = [{ click: '#s-tool-draw' }, { drag: '#image-a', points: [[0.42, 0.3], [0.5, 0.36], [0.56, 0.46], [0.58, 0.56]] }];

/** Further guides (only on the help page). */
export const GUIDES: Walkthrough[] = [
  {
    id: 'explain', mode: 'group', title: t('Eine Gruppe Schritt für Schritt erklären lassen', 'Have a group explained step by step'),
    steps: [
      { question: t('<b>„Schritt für Schritt“ wählen.</b> Schritt 1 zeigt das Objekt selbst (Identität); jeder weitere bildet es mit der nächsten Operation der Liste ab, zuletzt mit den Gittertranslationen.', '<b>Choose “Step by step”.</b> Step 1 shows the object itself (identity); each further step maps it with the next operation of the list, finally with the lattice translations.'), action: { text: t('In <i>p</i>4<i>mm</i> starten', 'Start in <i>p</i>4<i>mm</i>'), hash: '#m=group&g=p4mm&step=1' }, showIt: '#explain-step' },
      { question: t('<b>Durchschalten.</b> ◀ und ▶ auf der Zeichnung gehen einen Schritt zurück oder weiter, „Abspielen“ läuft alle ab. Die Kenndaten markieren die Zeile der Operation.', '<b>Step through.</b> ◀ and ▶ on the drawing go one step back or forward, “Play” runs through all of them. The key data mark the row of the operation.'), action: { text: t('Schritt 4 zeigen', 'Show step 4'), hash: '#m=group&g=p4mm&step=4' }, showIt: '#explain-bar' },
      { question: t('<b>„Herkunft der Elemente“.</b> Ein Symmetrieelement antippen: Die App zeigt, aus welchen zwei Operationen es folgt, und das Objekt läuft die Schritte ab.', '<b>“Origin of the elements”.</b> Tap a symmetry element: the app shows from which two operations it follows, and the object goes through the steps.'), action: { text: t('Herkunft eines Drehpunkts', 'Origin of a rotation point'), hash: '#m=group&g=p4mm&derivation=1&explain=4;1/2,1/2' }, showIt: '#explain-derivation' },
      { question: t('<b>Beenden.</b> × in der Leiste schliesst die Erklärung, ebenso ein zweiter Klick auf den gewählten Knopf.', '<b>Finish.</b> × in the bar closes the explanation, and so does a second click on the selected button.'), showIt: '#explain-bar' },
    ],
  },
  {
    id: 'asymmetric', mode: 'group', title: t('Die asymmetrische Einheit über ihre Bedingungen finden', 'Find the asymmetric unit from its conditions'),
    steps: [
      { question: t('<b>Asymmetrische Einheit einblenden.</b>', '<b>Show the asymmetric unit.</b>'), action: { text: t('In <i>p</i>4<i>mm</i> einblenden', 'Show it in <i>p</i>4<i>mm</i>'), hash: '#m=group&g=p4mm&au=1' }, showIt: '#opt-au' },
      { question: t('<b>Eine Bedingung antippen.</b> Sie steht in den Kenndaten unter „Asymmetrische Einheit“; das Symmetriegerüst schattiert, wo sie erfüllt ist. Weitere antippen: Zusammen ergeben sie die asymmetrische Einheit.', '<b>Tap a condition.</b> It is listed in the key data under “Asymmetric unit”; the symmetry diagram shades where it holds. Tap more of them: together they give the asymmetric unit.'), action: { text: t('Erste Bedingung zeigen', 'Show the first condition'), hash: '#m=group&g=p4mm&au=1&aup=0' }, showIt: '#info .auParts' },
    ],
  },
  {
    id: 'determine', mode: 'structure', title: t('Eine Struktur aufbauen und ihre Gruppe bestimmen lassen', 'Build a structure and have its group determined'),
    steps: [
      { question: t('<b>Von einer Vorgabe ausgehen.</b> Die Auswahl „Vorgabe“ lädt Gitter und Basis; „Vorgabe wiederherstellen“ kehrt zu ihr zurück.', '<b>Start from a preset.</b> The choice “Preset” loads lattice and basis; “Restore preset” returns to it.'), action: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=structure&p=triangle1' }, showIt: '#s-preset' },
      { question: t('<b>Motive setzen.</b> Mit „Hinzufügen“ eine Stelle antippen; Form, Farbe, Drehung und Grösse stehen im Abschnitt „Basis“.', '<b>Place motifs.</b> With “Add”, tap a place; shape, colour, rotation and size are in the section “Basis”.'), previous: [{ click: '#s-tool-add' }], showIt: '#s-tool-add' },
      { question: t('<b>Motive verschieben.</b> Mit „Wählen und ziehen“ ein Motiv antippen und ziehen; „Einrasten“ hilft, Zwölftel der Zelle zu treffen.', '<b>Move motifs.</b> With “Select”, tap a motif and drag it; “Snap” helps to hit twelfths of the cell.'), showIt: '#image-a' },
      { question: t('<b>Gruppe ablesen.</b> Die Kenndaten nennen nach jeder Änderung die bestimmte Gruppe, ihre konventionelle Zelle und je Motiv die Lage.', '<b>Read off the group.</b> After every change the key data name the determined group, its conventional cell and for each motif the position.'), showIt: '#info .info-head' },
      { question: t('<b>Weiterbearbeiten.</b> „In „Muster entwerfen“ weiterbearbeiten“ übernimmt die Struktur mit ihrer Gruppe in den Entwurf.', '<b>Continue working.</b> “Continue in “Design a pattern”” takes the structure with its group into the design.'), showIt: '#info #s-next' },
    ],
  },
  {
    id: 'draw', mode: 'design', title: t('Ein Muster in einer Gruppe zeichnen', 'Draw a pattern in a group'),
    steps: [
      { question: t('<b>Gruppe wählen.</b> Gruppe und Zelle bleiben danach fest.', '<b>Choose a group.</b> Group and cell then stay fixed.'), action: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=design&g=p4gm' }, showIt: '#m-design-group > summary' },
      { question: t('<b>Werkzeug „Zeichnen“ wählen</b> und eine Farbe (Atomsorte) im Abschnitt „Basis“.', '<b>Choose the tool “Draw”</b> and a colour (atom type) in the section “Basis”.'), previous: [{ click: '#s-tool-draw' }], showIt: '#s-tool-draw' },
      { question: t('<b>In der Zelle ziehen.</b> Jeder Strich erscheint sofort mit allen Operationen der Gruppe, in der Zelle und im Muster.', '<b>Drag in the cell.</b> Each stroke appears at once with all operations of the group, in the cell and in the pattern.'), previous: STROKE, showIt: '#image-a' },
      { question: t('<b>Korrigieren.</b> „Radieren“ entfernt überfahrene Stücke, „Rückgängig“ den letzten Schritt. Eine andere Gruppe wählen behält die Striche; ihre Bilder entstehen neu.', '<b>Correct.</b> “Erase” removes the parts you pass over, “Undo” the last step. Choosing another group keeps the strokes; their images are created anew.'), previous: STROKE, showIt: '#undo' },
    ],
  },
];

/** A unit whose pictures show all three steps (it has experiments and questions of several levels). */
const UNIT = '#m=group&g=p4mm&u=8';

/** The learning area as its own part of the page, after the modes: it is no mode. */
export const PARTS: HelpPart[] = [
  {
    id: 'learn', title: t('Lernen', 'Learn'), urlState: UNIT,
    purpose: t('Der Stoff in 18 Einheiten: lesen, ausprobieren, prüfen, mit der Zeichnung daneben. Dazu das ganze Skript und das Quiz über mehrere Kapitel.', 'The subject in 18 units: read, try, test, with the drawing next to you. In addition the whole notes and the quiz across chapters.'),
    areas: [
      {
        id: 'start', title: t('Übersicht', 'Overview page'), urlState: '#m=group&learn=1',
        text: t('<p>„Lernen“ in der Kopfzeile öffnet die Übersicht, aus einer Einheit heraus „‹ Übersicht“.</p>', '<p>“Learn” in the header opens the overview page; from a unit, “‹ Overview” does.</p>'),
        entryList: [
          { showIt: '#learn-home .lh-go', name: t('Anfangen bzw. Weiterlernen', 'Start or Continue'), text: t('Öffnet die Einheit 1 bzw. die zuletzt geöffnete.', 'Opens unit 1, or the one you opened last.') },
          { showIt: '#learn-home .lh-top a[href^="notes"]', name: t('Ganzes Skript', 'Whole notes'), text: t('Alle Lesetexte am Stück (siehe unten).', 'All reading texts in one piece (see below).') },
          { showIt: '#learn-home .lh-top a[href="quiz.html"]', name: t('Quiz über mehrere Kapitel', 'Quiz across chapters'), text: t('Gemischte Fragen, etwa zur Prüfungsvorbereitung (siehe unten).', 'Mixed questions, for example to prepare for an exam (see below).') },
          { showIt: '#learn-home .lh-unit[data-unit="1"]', name: t('Einheiten', 'Units'), text: t('Nach Kapiteln geordnet; antippen öffnet die Einheit. Jede Karte nennt, was in ihr steckt; die Zahl der Fragen ist die einer Runde je Stufe zusammen. Rechts steht, sobald Fragen richtig beantwortet sind, wie viele von wie vielen, und ✓, wenn alle gezählten es sind. „Vertiefung“ kennzeichnet Einheiten, die nur Fragen der Stufe 3 haben.', 'Ordered by chapter; tap one to open it. Each card says what is in it; the number of questions is that of one round of each level together. Once questions are answered correctly, the right side says how many of how many, and ✓ when all counted ones are. “In depth” marks units that only have questions of level 3.') },
          { showIt: '#learn-home .lh-note', name: t('Stand', 'Progress'), text: t('Gezählt werden die zuletzt richtig beantworteten Fragen der Stufen 1 und 2, bei Einheiten zur Vertiefung die der Stufe 3, je Stufe höchstens fünf. Der Stand bleibt auf diesem Gerät.', 'Counted are the questions of levels 1 and 2 last answered correctly, for in-depth units those of level 3; at most five per level. Progress stays on this device.') },
        ],
      },
      {
        id: 'unit', title: t('Eine Einheit: Zeile oben und Zeichnung', 'A unit: top line and drawing'), viewport: '.bars',
        text: t('<p>Beim Öffnen zeigt die Zeichnung die erste Abbildung der Einheit, sofern sie eine zur App hat, und lässt sich bedienen wie in „Erkunden“. Darunter stehen Kenndaten, Operationen und Lagen bzw. Kenndaten und „Basis und Gitter“ als Reiter. Daneben (in einem Fenster unter 1000 px Breite darunter) stehen die Schritte der Einheit.</p>', '<p>When a unit opens, the drawing shows the first figure of the unit, if it has one for the app, and works as in “Explore”. Below it, key data, operations and positions, or key data and “Basis and lattice”, are tabs. Next to it (below it in a window narrower than 1000 px) are the steps of the unit.</p>'),
        entryList: [
          { showIt: '#e-overview', name: t('‹ Übersicht', '‹ Overview'), text: t('Zurück zur Übersicht.', 'Back to the overview page.') },
          { showIt: '.e-pick', name: t('Einheit', 'Unit'), text: t('‹ und › gehen zur vorigen bzw. nächsten Einheit, ▾ öffnet die Liste nach Kapiteln.', '‹ and › go to the previous or next unit, ▾ opens the list by chapter.') },
          { showIt: '#m-group > summary', name: t('Gruppe', 'Group'), text: t('Die gezeigte Ebenengruppe wechseln, etwa zum Vergleich. Zeigt die Einheit eine Struktur oder einen Entwurf, steht hier die Vorgabe bzw. die Gruppe des Entwurfs.', 'Change the plane group shown, for example to compare. If the unit shows a structure or a design, the preset or the group of the design is here.') },
          { showIt: '#content .chips', name: t('Elemente, Objekt', 'Elements, Object'), text: t('Symmetrieelemente und Objekt ein- und ausblenden. Die übrigen Schalter und Optionen dieser Zeile stehen in „Erkunden“; die Knöpfe an den Zeichnungen bleiben.', 'Show and hide symmetry elements and object. The other switches and options of this line are in “Explore”; the buttons at the drawings stay.') },
          { showIt: '#e-explore', name: t('Erkunden ↗', 'Explore ↗'), text: t('Dieselbe Zeichnung in „Erkunden“, mit allen Schaltern, „Teilen“ und „Vollbild“.', 'The same drawing in “Explore”, with all switches, “Share” and “Full screen”.') },
          { name: t('Schmales Fenster', 'Narrow window'), text: t('Unter 720 px Breite sieht man entweder den Lernteil oder die Zeichnung; „Lernen“ und „Zeichnung“ schalten um. „Erkunden ↗“ fehlt dort; nach „Erkunden“ führt der Bereich in der Kopfzeile.', 'Below 720 px width you see either the learning part or the drawing; “Text” and “Drawing” switch. “Explore ↗” is not there; the area in the header leads to “Explore”.') },
        ],
      },
      {
        id: 'read', title: t('Schritt 1: Lesen', 'Step 1: Read'), viewport: '.e-panel',
        entryList: [
          { showIt: '#e-tabList', name: t('Schritte', 'Steps'), text: t('<b>Lesen</b>, <b>Ausprobieren</b> und <b>Prüfen</b>; ohne Experimente sind es zwei Schritte. Man kann jederzeit zwischen ihnen wechseln.', '<b>Read</b>, <b>Try</b> and <b>Test</b>; without experiments there are two steps. You can switch between them at any time.') },
          { showIt: '#e-large', name: '⤢', text: t('Text, Experimente oder Fragen über die ganze Breite, ein zweiter Klick wieder mit Zeichnung. Es bleibt von Einheit zu Einheit, bis man in der Zeichnung etwas zeigen lässt oder ein Experiment wählt. In schmalen Fenstern (unter 720 px) gibt es den Knopf nicht.', 'Text, experiments or questions over the whole width, a second click with the drawing again. It stays from unit to unit until you have something shown in the drawing or choose an experiment. Narrow windows (below 720 px) do not have the button.') },
          { showIt: '#e-sections', name: t('Abschnitte', 'Sections'), text: t('Die Abschnitte des Skripts, die zur Einheit gehören, je nach Einheit mit „Einstieg“ und „Rückblick“ des Kapitels.', 'The sections of the notes that belong to the unit, depending on the unit with the “Introduction” and “Review” of the chapter.') },
          { showIt: '#e-notes iframe', name: t('Text', 'Text'), text: t('„In der Zeichnung zeigen“ unter einer Abbildung stellt die Zeichnung darauf ein. „Stufe 1“ usw. am Ende eines Kapitels öffnet die Fragen der Einheit auf dieser Stufe, oder das Quiz, wenn die Einheit dort keine hat.', '“Show in the drawing” below a figure sets the drawing accordingly. “level 1” and so on at the end of a chapter opens the questions of the unit at this level, or the quiz if the unit has none there.') },
          { showIt: '#e-next', name: t('Weiter', 'Next'), text: t('Zum nächsten Abschnitt, nach dem letzten zum nächsten Schritt.', 'On to the next section, after the last one to the next step.') },
        ],
      },
      {
        id: 'try', title: t('Schritt 2: Ausprobieren', 'Step 2: Try'), viewport: '.e-panel',
        open: [{ click: '#e-tabList [data-r="tryOut"]' }, { click: '#e-content [data-walkthrough]' }],
        text: t('<p>Die Experimente der Einheit: erst vermuten, dann ausprobieren. Zuerst steht die Liste; antippen öffnet eines. ✓ in der Liste heisst, dass die Vermutungen zuletzt zutrafen, ○, dass es durchgespielt wurde; ↻ stellt jedes Mal eine neue Aufgabe.</p>', '<p>The experiments of the unit: guess first, then try. First there is the list; tap one to open it. In the list, ✓ means that your guesses were right last time, ○ that you have played it through; ↻ sets a new task each time.</p>'),
        entryList: [
          { showIt: '.e-panel .walkthrough-question', name: t('Frage', 'Question'), text: t('Worum es in diesem Schritt geht.', 'What this step is about.') },
          { showIt: '.e-panel .walkthrough-guess', name: t('Vermutung', 'Guess'), text: t('Eine Antwort wählen, bevor man ausprobiert.', 'Choose an answer before you try.') },
          { showIt: '.e-panel .walkthrough-do', name: t('Ausprobieren', 'Try it'), text: t('Stellt die Zeichnung entsprechend ein. Danach stehen darunter Beobachtung und Erklärung, und die richtige Vermutung ist markiert.', 'Sets the drawing accordingly. Then observation and explanation appear below, and the right guess is marked.') },
          { showIt: '.e-panel .walkthrough-nav', name: t('Blättern', 'Moving on'), text: t('Zurück, zur Liste aller Experimente der Einheit, weiter bzw. „Fertig“.', 'Back, to the list of all experiments of the unit, next or “Done”.') },
        ],
      },
      {
        id: 'test', title: t('Schritt 3: Prüfen', 'Step 3: Test'), viewport: '#e-content',
        open: [{ click: '#e-tabList [data-r="check"]' }],
        text: t('<p>Die Fragen zur Einheit, eine nach der anderen, höchstens fünf je Runde und Stufe: zuerst die noch nie beantworteten, dann die zuletzt falschen. Jede weitere Runde bringt neue, solange es welche gibt. Der Stand ist derselbe wie im Quiz.</p>', '<p>The questions on the unit, one after the other, at most five per round and level: first those never answered, then those last answered wrongly. Each further round brings new ones as long as there are any. The progress is the same as in the quiz.</p>'),
        entryList: [
          { showIt: '#e-content .e-lv', name: t('Stufe', 'Level'), text: t('Grundlagen, Anwendung oder Vertiefung, soweit die Einheit Fragen dazu hat; daran, wie viele Fragen zuletzt richtig waren, höchstens von fünf, ✓ wenn die Stufe vollständig ist. Vorgewählt ist die erste Stufe, die noch nicht vollständig ist.', 'Basics, application or in depth, as far as the unit has questions of them; with each, how many questions were last right, out of at most five, ✓ when the level is complete. The first level not yet complete is preselected.') },
          { showIt: '#e-content .e-answers', name: t('Antworten', 'Answers'), text: t('Antippen antwortet sofort. Sind mehrere Antworten möglich, erst wählen, dann „Prüfen“.', 'Tapping answers at once. If several answers are possible, choose them first, then “Check”.') },
          { name: t('Rückmeldung', 'Feedback'), text: t('Ob richtig, mit Erklärung und Quelle; Wo angeboten, springt „Im Skript nachlesen“ zum Abschnitt und „In der Zeichnung zeigen“ stellt die Zeichnung ein. Weiter mit „Nächste Frage“.', 'Whether it was right, with explanation and source; Where offered, “Read it up in the notes” jumps to the section and “Show in the drawing” sets the drawing. Go on with “Next question”.') },
        ],
      },
      {
        id: 'notes', title: t('Ganzes Skript', 'Whole notes'),
        text: t('<p><a href="notes.de.html">Das Skript</a> enthält alle Lesetexte auf einer Seite.</p>', '<p><a href="notes.html">The notes</a> contain all reading texts on one page.</p>'),
        entryList: [
          { name: t('Inhalt', 'Contents'), text: t('Das Verzeichnis führt zu jedem Kapitel und Abschnitt.', 'The table of contents leads to every chapter and section.') },
          { name: t('Abbildungen', 'Figures'), text: t('„In der App öffnen“ zeigt in der App, was die Abbildung zeigt.', '“Open in the app” shows in the app what the figure shows.') },
          { name: t('Kennzeichnung', 'Markings'), text: t('„Vertiefung“ geht über den Grundstoff hinaus, „Grundlagen“ fasst Vorwissen zusammen, „In der App“ ist ein Hinweis zur Bedienung.', '“In depth” goes beyond the basic material, “Basics” summarises background, “In the app” is a note on using the app.') },
          { name: t('Lernziele prüfen', 'Checking the learning goals'), text: t('Am Ende eines Kapitels öffnen „Stufe 1“ usw. das Quiz zu diesem Kapitel in einem neuen Tab.', 'At the end of a chapter, “level 1” and so on open the quiz on this chapter in a new tab.') },
          { name: 'PDF', text: t('Der Knopf „PDF“ oben lädt das Skript zum Drucken oder Lesen ohne Netz.', 'The button “PDF” at the top gives the notes for printing or reading offline.') },
        ],
      },
      {
        id: 'quiz', title: t('Quiz über mehrere Kapitel', 'Quiz across chapters'), viewport: 'main.quiz', page: 'quiz.html',
        text: t('<p>Im <a href="quiz.html">Quiz</a> stellt man eine Runde selbst zusammen.</p>', '<p>In the <a href="quiz.html">quiz</a> you put a round together yourself.</p>'),
        entryList: [
          { showIt: '#levels', name: t('Stufe', 'Level'), text: t('1 Grundlagen, 2 Anwendung, 3 Vertiefung; eine höhere Stufe nimmt die darunter dazu. Jede Karte nennt, wie viele Fragen sie hat und wie viele davon zuletzt richtig waren. Vorgewählt ist die erste Stufe, die noch nicht vollständig ist.', '1 basics, 2 application, 3 in depth; a higher level includes those below. Each card says how many questions it has and how many of them were last answered correctly. The first level not yet complete is preselected.') },
          { showIt: '#chapter', name: t('Kapitel', 'Chapters'), text: t('Aus welchen Kapiteln die Fragen kommen; die Zahl nennt die Fragen bis zur gewählten Stufe. Ausgegraute haben dort noch keine.', 'Which chapters the questions come from; the number counts the questions up to the chosen level. Greyed-out ones have none there yet.') },
          { showIt: '#selection .seg', name: t('Anzahl', 'Number'), text: t('5, 10 oder 20 Fragen.', '5, 10 or 20 questions.') },
          { showIt: '#go', name: t('Quiz starten', 'Start quiz'), text: t('Nach jeder Antwort folgen Erklärung und Links ins Skript und, wo sinnvoll, in die App. „Quiz beenden“ bricht ab.', 'After each answer come an explanation and links into the notes and, where useful, into the app. “End quiz” stops the round.') },
          { showIt: '#tally-card', name: t('Stand', 'Progress'), text: t('Je Kapitel, wie viele Fragen bis zur gewählten Stufe zuletzt richtig beantwortet sind. „Zurücksetzen“ löscht den Stand, auch den der Einheiten.', 'For each chapter, how many questions up to the chosen level were last answered correctly. “Reset” deletes the progress, that of the units too.') },
          { name: t('Auswertung', 'Results'), text: t('Am Ende: das Ergebnis je Kapitel, die falsch beantworteten Fragen zum Nachlesen, „Falsch beantwortete wiederholen“ und „Neues Quiz“.', 'At the end: the result by chapter, the wrongly answered questions to read up, “Repeat the wrong ones” and “New quiz”.') },
        ],
      },
    ],
  },
];

/** Typical questions. */
export const QUESTIONS: HelpQuestion[] = [
  {
    id: 'level', question: t('Wie wähle ich die Stufe der Fragen?', 'How do I choose the level of the questions?'),
    answer: t('<p>Im Quiz mit den drei Karten „Stufe“ vor dem Start: Eine höhere Stufe nimmt die darunter dazu. In einer Einheit mit den Knöpfen über der Frage: Jede Stufe fragt nur ihre eigenen Fragen. Vorgewählt ist beide Male die erste Stufe, die noch nicht vollständig ist.</p>', '<p>In the quiz with the three cards “Level” before the start: a higher level includes those below. In a unit with the buttons above the question: each level asks only its own questions. In both, the first level not yet complete is preselected.</p>'),
  },
  {
    id: 'unit-switches', question: t('Wo sind in einer Einheit die übrigen Schalter?', 'Where are the other switches in a unit?'),
    answer: t('<p>In der Zeile über den Zeichnungen hat eine Einheit nur die Wahl der Gruppe bzw. Vorgabe, „Elemente“ und je nach Zeichnung „Objekt“. „Erkunden ↗“ zeigt dieselbe Zeichnung mit allen Schaltern und Optionen; in einem Fenster unter 720 px führt stattdessen „Erkunden“ in der Kopfzeile dorthin.</p>', '<p>In the line above the drawings a unit only has the choice of the group or preset, “Elements” and, depending on the drawing, “Object”. “Explore ↗” shows the same drawing with all switches and options; in a window below 720 px, “Explore” in the header leads there instead.</p>'),
    app: UNIT,
  },
  {
    id: 'less-images', question: t('Warum sehe ich weniger Bilder des Objekts als erwartet?', 'Why do I see fewer images of the object than expected?'),
    answer: t('<p>Das Objekt liegt auf einem Symmetrieelement (spezielle Lage); dann fallen Bilder zusammen. Die Kenndaten nennen Wyckoff-Lage, Lagesymmetrie und Zähligkeit.</p>', '<p>The object lies on a symmetry element (special position); images then coincide. The key data name Wyckoff position, site symmetry and multiplicity.</p>'),
    app: '#m=group&g=p4mm&x=1/2&y=1/2', notes: 'general-special',
  },
  {
    id: 'more-images', question: t('Warum sehe ich in der Zelle mehr Bilder, als die Zähligkeit sagt?', 'Why do I see more images in the cell than the multiplicity says?'),
    answer: t('<p>Bilder auf einer Kante oder Ecke der Zelle gehören auch zur Nachbarzelle und zählen nur anteilig: auf einer Kante zur Hälfte, an den Ecken zusammen einmal. Das Experiment „Anteilig zählen“ übt das.</p>', '<p>Images on an edge or a corner of the cell also belong to the neighbouring cell and count only in part: half on an edge, once in total at the corners. The experiment “Counting fractions” practises this.</p>'),
    app: '#m=group&g=p4mm&x=1/2&y=0', notes: 'unitCell',
  },
  {
    id: 'lattice-locked', question: t('Warum lässt sich γ oder b/a nicht verändern?', 'Why can γ or b/a not be changed?'),
    answer: t('<p>Das Kristallsystem der Gruppe legt den Wert fest (z. B. γ = 90° im rechteckigen System); der Grund steht unter dem Regler. In „Gitter und Basis“ ist das Gitter frei; dort folgt die Gruppe aus Gitter und Basis.</p>', '<p>The crystal system of the group fixes the value (e.g. γ = 90° in the rectangular system); the reason is given below the slider. In “Lattice and basis” the lattice is free; there the group follows from lattice and basis.</p>'),
    app: '#m=group&g=p2mm', notes: 'crystalSystems',
  },
  {
    id: 'group-switches', question: t('Warum wechselt die bestimmte Ebenengruppe, wenn ich ein Motiv verschiebe?', 'Why does the determined plane group change when I move a motif?'),
    answer: t('<p>Die Gruppe folgt aus Gitter und Basis zusammen. Ein verschobenes, gedrehtes oder anders gefärbtes Motiv kann Symmetrie brechen oder schaffen. Die Kenndaten sagen nach der Änderung, wie sich die Gruppe geändert hat.</p>', '<p>The group follows from lattice and basis together. A moved, turned or differently coloured motif can break symmetry or create it. After the change the key data say how the group has changed.</p>'),
    app: '#m=structure&p=triangle1', notes: 'lattice-and-motif',
  },
  {
    id: 'stacked', question: t('Warum liegen im Entwurf mehrere Bilder übereinander?', 'Why are several images on top of one another in the design?'),
    answer: t('<p>Das Motiv liegt auf einem Symmetrieelement, hat aber nicht dessen Lagesymmetrie (z. B. ein Fähnchen auf einem Drehpunkt). Die App zeigt dann alle Bilder; die Kenndaten nennen, wie viele übereinanderliegen. Ein Motiv mit passender Eigensymmetrie erscheint dort einmal.</p>', '<p>The motif lies on a symmetry element but does not have its site symmetry (e.g. a flag on a rotation point). The app then shows all images; the key data say how many lie on top of one another. A motif with a matching symmetry of its own appears there once.</p>'),
    notes: 'wyckoff',
  },
  {
    id: 'group-locked', question: t('Warum ist im Entwurf eine Gruppe gesperrt?', 'Why is a group disabled in the design?'),
    answer: t('<p>Mit ihr gäbe es mehr als 48 Bilder. Jede Bahn zählt mit der Zähligkeit der allgemeinen Lage der Gruppe. Motive entfernen gibt sie wieder frei.</p>', '<p>With it there would be more than 48 images. Each orbit counts with the multiplicity of the general position of the group. Removing motifs makes it available again.</p>'),
  },
  {
    id: 'fill-locked', question: t('Warum ist „Asymmetrische Einheit füllen“ gesperrt?', 'Why is “Fill the asymmetric unit” disabled?'),
    answer: t('<p>In „Gitter und Basis“ gibt es ohne Motive keine Gruppe und damit keine asymmetrische Einheit. Während einer Erklärung in „Ebenengruppen“ ruht das Füllen, bleibt aber gewählt.</p>', '<p>In “Lattice and basis” there is no group without motifs and therefore no asymmetric unit. During an explanation in “Plane groups” the filling pauses but stays selected.</p>'),
  },
  {
    id: 'back', question: t('Wie komme ich zur Ausgangsansicht zurück?', 'How do I get back to the initial view?'),
    answer: t('<p>„Ganze Zeichnung zeigen“ bzw. „Startgrösse“ unten rechts in einer Zeichnung setzt den Zoom zurück. „Objekt zurücksetzen“, „Gitter zurücksetzen“ und „Vorgabe wiederherstellen“ wirken auf ihren Abschnitt, „Zurücksetzen“ in der Werkzeugzeile (in schmalen Fenstern und am Handy im Menü „☰“, in einer Einheit auf breiten Fenstern in der Kopfzeile) auf die ganze App.</p>', '<p>“Show the whole drawing” or “Initial size” at the bottom right of a drawing resets the zoom. “Reset object”, “Reset lattice” and “Restore preset” act on their section, “Reset” in the toolbar (in narrow windows and on the phone in the “☰” menu, in a unit on wide windows in the header) on the whole app.</p>'),
  },
];

/** Shared texts this app says differently (by id in js/help-shared): “Reset” lies in “☰” wherever there is one. */
export const REPLACED = {
  reset: t(`<p>Ein Zurücksetzen in einem Abschnitt („Objekt zurücksetzen“, „Gitter zurücksetzen“) stellt nur dessen Einstellungen
    zurück. „Zurücksetzen“ in der Werkzeugzeile (in schmalen Fenstern und am Handy im Menü „☰“, in einer Einheit auf breiten
    Fenstern in der Kopfzeile) löscht nach einem zweiten Klick alles, was die App gespeichert hat, ausser dem Stand von Quiz
    und Experimenten, der Sprache und Hell oder Dunkel, und lädt sie im Startzustand neu; die ersten Schritte erscheinen wieder.</p>`,
  `<p>A reset in a section (“Reset object”, “Reset lattice”) restores only the settings of that section. “Reset” in the toolbar
    (in narrow windows and on the phone in the “☰” menu, in a unit on wide windows in the header) deletes, after a second
    click, everything the app has saved, except the progress of quiz and experiments, the language and light or dark, and loads
    it anew in its start state; the first steps appear again.</p>`),
  devices: t(`<p>Gedacht sind die Apps für Laptop und iPad; auf dem Telefon lassen sie sich ebenfalls bedienen. Mit der Maus
    erscheint der Tooltip nach kurzem Verweilen; mit Touch steht dieselbe Erklärung im ⓘ. Hinweise, die nur für Maus oder Touch
    gelten, richten sich nach dem zuletzt benutzten Gerät. In schmaleren Fenstern (etwa Tablet im Hochformat) liegen
    „Zurücksetzen“, Sprache, Hell/Dunkel, Hilfe und, solange angeboten, die ersten Schritte im Menü „☰“. Auf dem Telefon wählt
    man den Modus in einem Menü in der Kopfzeile, und es ist eine Zeichnung zu sehen: Der Umschalter darüber wechselt zur
    anderen. „Teilen“ (Export und „Link kopieren“) gibt es dort nicht.</p>`,
  `<p>The apps are meant for laptop and iPad; they can also be used on a phone. With the mouse the tooltip appears after
    resting briefly; with touch the same explanation is in the ⓘ. Hints that apply only to mouse or touch follow the device
    used last. In narrower windows (such as a tablet in portrait format), “Reset”, language, light or dark, help and, while
    offered, the first steps are in the “☰” menu. On a phone the mode is chosen in a menu in the header, and one drawing is
    shown: the switch above it changes to the other. “Share” (export and “Copy link”) is not available there.</p>`),
};

/** Additions to the shared texts (by id in js/help-shared). */
export const ADDENDA = {
  devices: t('<p>Am Handy bietet diese App weniger an: Es gibt keine Einheiten und keine Experimente, und oben stehen an Stelle von „Lernen“ das Skript und das Quiz. „Gitter und Basis“ zeigt die Vorgaben, ohne eigene Strukturen zu bauen; „Muster entwerfen“ und das Vollbild fehlen (Entwürfe aus Skript und Quiz lassen sich ansehen). Schalter und Optionen öffnet der Knopf mit den zwei Reglern („Ansicht“). Der Modus wird in der Zeile der Auswahlknöpfe gewählt. Alles andere gibt es auf Tablet und Computer. Im Querformat steht die Zeichnung links und bleibt stehen, rechts läuft alles andere.</p>', '<p>On a phone this app offers less: there are no units and no experiments, and the header leads to the notes and the quiz in place of “Learn”. “Lattice and basis” shows the presets, without building your own structures; “Design a pattern” and full screen are missing (designs from the notes and the quiz can be viewed). The button with the two sliders (“View”) opens the switches and options. The mode is chosen in the line of controls. Everything else is there on a tablet or computer. Held sideways, the drawing stays on the left and everything else scrolls on the right.</p>'),
  keyboard: t('<p>Tafel A nimmt den Fokus an: Dann verschieben die Pfeiltasten bei Zoom den Ausschnitt, + und − zoomen, 0 zeigt wieder die ganze Zeichnung. Das Objekt in „Ebenengruppen“ stellen statt des Ziehens die Regler x und y im Abschnitt „Objekt“ ein.</p>', '<p>Panel A takes the focus: then, when zoomed, the arrow keys move the view, + and − zoom, 0 shows the whole drawing again. The object in “Plane groups” can be set with the sliders x and y in the section “Object” instead of dragging.</p>'),
};
