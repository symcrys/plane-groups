// Texte der Hilfeseite (Leitfaden Abschn. 5.3, crystallography-common#114): Zweck, Modi, Bedienkonzepte der App,
// Bereiche zum Nachschlagen, weitere Anleitungen, typische Fragen und Ergänzungen der gemeinsamen Texte. Datendatei
// (Leitfaden Abschn. 9). Zusammengestellt in src/hilfe-daten.ts; gemeinsame Texte in pakete/gemeinsam/js/hilfe-gemeinsam.ts.
// Die Hilfeseite erklärt die Bedienung; für die Fachbegriffe verweist sie ins Skript.
//
// Bereiche: Die Einträge mit `zeige` bekommen im Bild eine Nummer (Reihenfolge der Liste); `id` ist der Anker
// `<Modus>-<id>`, Ziel der Verweise aus dem ⓘ (`hilfe` in SECTIONS, src/hilfetexte.ts). Was in mehreren Modi gleich ist,
// steht einmal als Konstante und als Bereich je Modus (Reihenfolge der Seite).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import type { HelpArea, HelpEntry, HelpQuestion, HelpText } from 'kristallographie-gemeinsam/js/hilfe-seite.ts';
import type { Walkthrough, ImageAction } from 'kristallographie-gemeinsam/js/ablauf.ts';

/** Zweck der App (Überblick). */
export const PURPOSE = t(`<p>Die App zeigt, wie sich ein ebenes Muster aus Gitter und Motiv aufbaut und welche Symmetrie es hat. Man kann
  damit die 17 Ebenengruppen mit ihren Symmetrieelementen, Lagen und Operationen erkunden, die Gruppe einer selbst
  gebauten Struktur bestimmen lassen und Muster in einer gewählten Gruppe entwerfen. Neben jeder Zelle steht ein
  Ausschnitt des unendlichen Musters.</p>`, `<p>The app shows how a plane pattern is built from a lattice and a motif and which symmetry it has. You can use it
  to explore the 17 plane groups with their symmetry elements, positions and operations, to have the group of a structure
  you built determined, and to design patterns in a chosen group. Next to each cell there is a part of the infinite
  pattern.</p>`);

/** Wozu die Modi dienen (Kennung wie in hilfe-daten.ts). */
export const MODE_PURPOSE = {
  eg: t('Verstehen: eine Ebenengruppe wählen und ihr Symmetriegerüst, ihre Lagen und Operationen erkunden, auch Schritt für Schritt.', 'Understand: choose a plane group and explore its symmetry diagram, its positions and operations, also step by step.'),
  struktur: t('Analysieren: eine Struktur aus Gitter und Motiven aufbauen; die App bestimmt ihre Ebenengruppe.', 'Analyse: build a structure from a lattice and motifs; the app determines its plane group.'),
  entwurf: t('Gestalten: in einer gewählten Gruppe Motive setzen und Striche zeichnen; jedes erscheint mit allen Operationen der Gruppe.', 'Design: place motifs and draw strokes in a chosen group; each appears with all operations of the group.'),
};

/** Bedienkonzepte der App (nach den gemeinsamen). */
export const CONCEPTS: HelpText[] = [
  {
    id: 'tafeln',
    titel: t('Zelle und Muster', 'Cell and pattern'),
    text: t(`<p>Tafel A zeigt eine Elementarzelle: in „Ebenengruppen“ das Symmetriegerüst, in „Gitter und Basis“ die Struktur
      mit gegebener und konventioneller Zelle, in „Muster entwerfen“ den Entwurf. Dort bedient man: Objekt oder Motive
      ziehen, setzen, zeichnen. Tafel B zeigt einen Ausschnitt des unendlichen Musters, das daraus entsteht.</p>`, `<p>Panel A shows one unit cell: in “Plane groups” the symmetry diagram, in “Lattice and basis” the structure with
      the given and the conventional cell, in “Design a pattern” the design. This is where you work: drag, place and draw
      the object or motifs. Panel B shows a part of the infinite pattern that results from it.</p>`),
  },
  {
    id: 'erklaerungen',
    titel: t('Erklärungen im Symmetriegerüst', 'Explanations in the symmetry diagram'),
    text: t(`<p>Im Modus „Ebenengruppen“ stehen über dem Symmetriegerüst unter „Erklärung“ drei Erklärungen: <b>Schritt für Schritt</b> bildet
      das Objekt mit jeder Operation einzeln ab, <b>Aufbau aus Erzeugenden</b> lässt die Symmetrieelemente nacheinander
      entstehen, <b>Herkunft der Elemente</b> zeigt zu einem angetippten Element, aus welchen zwei Operationen es folgt.
      Es wirkt immer nur eine; ein zweiter Klick wählt sie ab. Die Leiste auf der Zeichnung schaltet ihre Schritte
      durch (◀ ▶), spielt sie ab oder schliesst die Erklärung (×). Während einer Erklärung ruhen Zoom und Füllen.</p>`, `<p>In the mode “Plane groups”, “Explanation” above the symmetry diagram offers three explanations: <b>Step by step</b>
      maps the object with one operation after the other, <b>Build from generators</b> lets the symmetry elements appear
      one after another, <b>Origin of the elements</b> shows, for an element you tap, from which two operations it
      follows. Only one is active at a time; a second click deselects it. The bar on the drawing moves through its steps
      (◀ ▶), plays them or closes the explanation (×). Zoom and filling pause during an explanation.</p>`),
  },
  {
    id: 'einrasten',
    titel: t('Einrasten', 'Snap'),
    text: t(`<p>Der Schalter „Einrasten“ im Kopf von Tafel A lässt beim Ziehen springen: das Objekt in „Ebenengruppen“ auf
      Drehpunkte und Spiegellinien, ein Motiv im Entwurf zuerst dorthin, sonst auf Zwölftel der Zelle, ein Motiv in
      „Gitter und Basis“ auf Zwölftel. In beiden Modi mit Basis rastet zudem die Drehung eines Motivs am Regler auf 15°
      ein. In „Ebenengruppen“ ruht der Schalter ohne Objekt.</p>`, `<p>With the switch “Snap” in the header of panel A, dragging jumps into place: the object in “Plane groups” to
      rotation points and mirror lines, a motif in the design first there, otherwise to twelfths of the cell, a motif in
      “Lattice and basis” to twelfths. In both modes with a basis, turning a motif with the slider also snaps to 15°. In
      “Plane groups” the switch pauses when there is no object.</p>`),
  },
  {
    id: 'bahn',
    titel: t('Motive im Entwurf', 'Motifs in the design'),
    text: t(`<p>Im Entwurf erscheint jedes Motiv mit allen Bildern der Gruppe; zusammen bilden sie eine Bahn. Ziehen, Drehen
      und Entfernen eines Bildes wirken auf die ganze Bahn. Gleiche Bilder erscheinen einmal; liegt ein Motiv ohne die
      Lagesymmetrie seiner Lage auf einem Symmetrieelement, liegen mehrere Bilder übereinander. Höchstens 48 Bilder;
      Gruppen, mit denen es mehr würden, sind gesperrt.</p>`, `<p>In the design each motif appears with all its images under the group; together they form an orbit. Dragging,
      turning and removing one image act on the whole orbit. Identical images appear once; if a motif without the site
      symmetry of its position lies on a symmetry element, several images lie on top of one another. At most 48 images;
      groups that would give more are disabled.</p>`),
  },
  {
    id: 'einheiten',
    titel: t('Einheiten', 'Units'),
    text: t(`<p>Unter „Einheiten“ ist der Stoff in 18 Portionen geteilt. In einer Einheit bleibt die Zeichnung wie gewohnt
      bedienbar; Kenndaten, Operationen, Lagen oder Basis stehen als Reiter darunter. Daneben (im Hochformat darunter)
      hat jede Einheit <b>Lesen</b> (die Abschnitte des Skripts), <b>Ausprobieren</b> (ihre Experimente, sofern es
      welche gibt) und <b>Prüfen</b> (ihre Quizfragen, mit demselben Lernstand wie im Quiz). „Freie App“ schliesst die
      Einheit; die Zeichnung bleibt stehen.</p>`, `<p>“Units” divides the material into 18 portions. In a unit the drawing works as usual; key data, operations,
      positions or basis are tabs below it. Next to it (below it in portrait format) each unit has <b>Read</b> (the
      sections of the notes), <b>Try</b> (its experiments, if there are any) and <b>Test</b> (its quiz questions, with
      the same progress as in the quiz). “Full app” closes the unit; the drawing stays.</p>`),
  },
  {
    id: 'uebergaenge',
    titel: t('Zwischen den Modi', 'Between the modes'),
    text: t(`<p>Aus „Gitter und Basis“ und „Muster entwerfen“ öffnet „im Modus „Ebenengruppen“ ansehen“ in den Kenndaten die
      Gruppe mit Symmetriegerüst, Lagen und Operationen. „In „Muster entwerfen“ weiterbearbeiten“ übernimmt eine Struktur
      mit ihrer bestimmten Gruppe in den Entwurf und ersetzt ihn; einen Weg zurück gibt es nicht. Ein Wechsel über die Tabs
      lässt den Stand jedes Modus stehen.</p>`, `<p>From “Lattice and basis” and “Design a pattern”, “view in the mode “Plane groups”” in the key data opens the
      group with symmetry diagram, positions and operations. “Continue in “Design a pattern”” takes a structure with its
      determined group into the design and replaces it; there is no way back. Switching with the tabs keeps the state of
      each mode.</p>`),
  },
];

/** Einträge, die in mehreren Modi gleich sind. */
const EXPERIMENTS_E = { id: 'experimente', showIt: '#sec-experimente > summary', name: t('Experimente', 'Experiments'), text: t('Kleine Versuche zum Modus: erst vermuten, dann ausprobieren. Das Blatt bleibt offen, während man die Zeichnung bedient.', 'Small trials for this mode: guess first, then try it out. The sheet stays open while you work with the drawing.') };
const DISPLAY_E = { id: 'darstellung', showIt: '#sec-view > summary', name: t('Darstellung', 'Display'), text: t('Gleich in allen Modi: nach Blickrichtung färben, Symmetrieelemente im Muster, Muster als Tapete, asymmetrische Einheit füllen.', 'The same in all modes: colour by viewing direction, symmetry elements in the pattern, pattern as wallpaper, fill the asymmetric unit.') };
const RESET_E = { showIt: '#reset-alles', name: t('Alle Einstellungen zurücksetzen', 'Reset all settings'), text: t('Startzustand der App; Quiz und Experimente bleiben.', 'Start state of the app; quiz and experiments are kept.') };
const MODES_E = { showIt: '#inhalt .tabs', name: t('Modi', 'Modes'), text: t('Ebenengruppen, Gitter und Basis, Muster entwerfen. Jeder Modus behält seinen Stand.', 'Plane groups, Lattice and basis, Design a pattern. Each mode keeps its state.') };
const DISPLAY_M = { showIt: '#m-darstellung > summary', name: t('Menü „Darstellung“', '“Display” menu'), text: t('Färbung, Muster und weitere Einstellungen.', 'Colouring, pattern and further settings.') };
const FULLSCREEN_E = { showIt: '#vollbild-an', name: t('Vollbild', 'Full screen'), text: t('Nur die Zeichnungen, mit der Wahl darüber; „Zurück“ oder Esc beendet es.', 'Only the drawings, with the choice above them; “Back” or Esc ends it.') };
const LARGE_A = { showIt: '.p-a [data-gross]', name: t('Allein zeigen', 'Show alone'), text: t('⤢ zeigt diese Zeichnung allein und gross, ein zweiter Klick wieder beide.', '⤢ shows this drawing alone and large, a second click both again.') };
const ZOOM = { name: t('Zoom', 'Zoom'), text: t('Mit zwei Fingern oder dem Mausrad. Mit Zoom verschieben zwei Finger, Leertaste + Ziehen oder die Pfeiltasten den Ausschnitt; „Ganze Zeichnung“ bzw. „Startgrösse“ erscheint dann unten rechts. Für die Tastatur erscheinen dort auch + und −, sobald einer den Fokus hat.', 'With two fingers or the mouse wheel. When zoomed, two fingers, space + drag or the arrow keys move the view; “Fit” or “Initial size” then appears at the bottom right. For the keyboard, + and − also appear there as soon as one of them has the focus.') };
const SNAP = { showIt: '#werkzeug-einrasten', name: t('Einrasten', 'Snap'), text: t('Schalter: beim Ziehen auf besondere Stellen springen (siehe Bedienkonzepte).', 'Switch: jump to special places while dragging (see “How the controls work”).') };
const LEGEND = { showIt: '#legend', name: t('Legende', 'Legend'), text: t('Zeichen und Farben der Zeichnung und was ein Klick oder Tippen tut; was die Zeichen fachlich bedeuten, erklärt das <a href="skript.html#diagramme">Skript, Abschn. 5.3</a>.', 'Symbols and colours of the drawing and what a click or tap does; what the symbols mean is explained in the <a href="skript.html#diagramme">notes, sec. 5.3</a>.') };
const DESIGN = '#m=entwurf&g=p4mm&basis=fahne,0,1/10,1/5,0';

/** Blätter und Menüs, je Modus ein Bereich. */
const menus = (mode: 'eg' | 'struktur' | 'entwurf'): HelpArea[] => [
  { id: 'ueben', modus: mode, titel: t('Blatt „Üben“', '“Practise” sheet'), ausschnitt: '#m-ueben > .menue', entryList: [EXPERIMENTS_E] },
  {
    id: 'menue-darstellung', modus: mode, titel: t('Menü „Darstellung“', '“Display” menu'), ausschnitt: '#m-darstellung > .menue',
    entryList: [
      DISPLAY_E,
      ...(mode === 'eg' ? [
        { showIt: '#opt-zellen', name: t('Zellen und Objekt', 'Cells and object'), text: t('2 × 2 Zellen, Form des Objekts (Fähnchen oder Kreis mit Komma) und Bilder rund um die Zelle wie in den International Tables.', '2 × 2 cells, shape of the object (flag or circle with comma) and images around the cell as in the International Tables.') },
        { id: 'objekt', showIt: '#sec-objekt > summary', name: t('Objekt', 'Object'), text: t('Lage x, y in Bruchteilen der Zelle und Grösse des Objekts.', 'Position x, y in fractions of the cell and size of the object.') },
      ] : []),
      RESET_E,
    ],
  },
  {
    id: 'teilen', modus: mode, titel: t('Menü „Teilen“', '“Share” menu'), ausschnitt: '#m-teilen > .menue',
    entryList: [
      { showIt: '#copy-link', name: t('Link kopieren', 'Copy link'), text: t('Link auf diese Ansicht. Der Stand wird im Browser auch von selbst gespeichert.', 'Link to this view. The state is also saved in the browser automatically.') },
      { showIt: '#export-a', name: t('Zeichnung als Bild', 'Drawing as image'), text: t('Die linke Zeichnung kopieren oder als SVG- bzw. PNG-Datei speichern.', 'Copy the left drawing or save it as an SVG or PNG file.') },
      { showIt: '#export-b', name: t('Muster als Bild', 'Pattern as image'), text: t('Das Muster kopieren oder als SVG- bzw. PNG-Datei speichern.', 'Copy the pattern or save it as an SVG or PNG file.') },
    ],
  },
];
/** Das Muster ist in allen Modi gleich; je Modus ein Bereich, damit er nach der Zeichnung steht. */
const PANEL_B: HelpEntry[] = [
  { showIt: '.p-b [data-gross]', name: t('Allein zeigen', 'Show alone'), text: t('⤢ zeigt das Muster allein und gross, ein zweiter Klick wieder beide.', '⤢ shows the pattern alone and large, a second click both again.') },
  { showIt: '#bild-b', name: t('Muster', 'Pattern'), text: t('Ausschnitt des unendlichen Musters; hervorgehoben ist die Elementarzelle bzw. in „Gitter und Basis“ die konventionelle Zelle.', 'Part of the infinite pattern; the unit cell is highlighted, or in “Lattice and basis” the conventional cell.') },
  ZOOM,
];

/** Bereiche zum Nachschlagen (je Modus). */
export const AREAS: HelpArea[] = [
  // Ebenengruppen
  {
    id: 'leisten', modus: 'eg', titel: t('Leisten oben', 'Bars at the top'), ausschnitt: '.leisten',
    entryList: [
      MODES_E,
      { id: 'gruppe', showIt: '#ctl-gruppe > h2', name: t('Ebenengruppe', 'Plane group'), text: t('Ein Knopf je Gruppe, geordnet nach Kristallsystem.', 'One button per group, ordered by crystal system.') },
      { showIt: '#inhalt .chips.nur-eg', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, Objekt und asymmetrische Einheit ein- und ausblenden.', 'Show and hide symmetry elements, object and asymmetric unit.') },
      DISPLAY_M,
      { showIt: '#m-gitter > summary', name: t('Menü „Gitter“', '“Lattice” menu'), text: t('Achsenverhältnis und Winkel.', 'Axis ratio and angle.') },
      FULLSCREEN_E,
    ],
  },
  ...menus('eg'),
  {
    id: 'menue-gitter', modus: 'eg', titel: t('Menü „Gitter“', '“Lattice” menu'), ausschnitt: '#m-gitter > .menue',
    entryList: [{ id: 'gitter', showIt: '#sec-gitter > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ, soweit das Kristallsystem sie freigibt; die Gruppe bleibt erhalten.', 'b/a and γ, as far as the crystal system leaves them free; the group stays.') }],
  },
  {
    id: 'tafel-a', modus: 'eg', titel: t('Symmetriegerüst', 'Symmetry diagram'), ausschnitt: '.figs', urlState: '#m=eg&schritt=2',
    entryList: [
      { showIt: '#m-erklaerung > summary', name: t('Erklärung', 'Explanation'), text: t('„Schritt für Schritt“, „Aufbau aus Erzeugenden“, „Herkunft der Elemente“; höchstens eine ist gewählt (siehe Bedienkonzepte).', '“Step by step”, “Build from generators”, “Origin of the elements”; at most one is selected (see “How the controls work”).') },
      SNAP, LARGE_A,
      { showIt: '#bild-a', name: t('Symmetriegerüst', 'Symmetry diagram'), text: t('Eine Elementarzelle mit allen Symmetrieelementen und dem Objekt mit seinen Bildern. Das Objekt lässt sich ziehen; eine Stelle antippen setzt es dorthin.', 'One unit cell with all symmetry elements and the object with its images. The object can be dragged; tapping a place puts it there.') },
      { showIt: '#erkl-leiste', name: t('Leiste der Erklärung', 'Bar of the explanation'), text: t('Schritt zurück und weiter, die Nummer des Schritts, „Abspielen“ und Schliessen; nur, solange eine Erklärung gewählt ist.', 'Step back and forward, the number of the step, “Play” and close; only while an explanation is selected.') },
      LEGEND, ZOOM,
    ],
  },
  { id: 'tafel-b', modus: 'eg', titel: t('Muster', 'Pattern'), ausschnitt: '.p-b', entryList: PANEL_B },
  {
    id: 'kenndaten', modus: 'eg', titel: t('Kenndaten', 'Key data'), ausschnitt: '#info',
    text: t('<p>Aufgebaut wie eine Seite der International Tables (siehe <a href="skript.html#ita-seite">Skript, Abschn. 6.4</a>).</p>', '<p>Laid out like a page of the International Tables (see <a href="skript.html#ita-seite">notes, sec. 6.4</a>).</p>'),
    entryList: [
      { showIt: '#info .info-head', name: t('Symbol', 'Symbol'), text: t('Hermann-Mauguin-Symbol, Nummer und Kristallsystem der Gruppe.', 'Hermann–Mauguin symbol, number and crystal system of the group.') },
      { showIt: '#info .lagebox', name: t('Lage des Objekts', 'Position of the object'), text: t('Wyckoff-Lage, Lagesymmetrie und wie oft das Objekt je Zelle erscheint.', 'Wyckoff position, site symmetry and how often the object appears per cell.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe (Link in die App „Stereographische Projektion“), Signatur nach Conway, Operationen je Zelle, Ursprung, asymmetrische Einheit.', 'Bravais lattice, point group (link to the app “Stereographic Projection”), Conway signature, operations per cell, origin, asymmetric unit.') },
      { showIt: '#info .aeteile', name: t('Bedingungen der asymmetrischen Einheit', 'Conditions of the asymmetric unit'), text: t('Eine Bedingung antippen: Das Symmetriegerüst zeigt, wo sie erfüllt ist; alle zusammen ergeben die asymmetrische Einheit.', 'Tap a condition: the symmetry diagram shows where it holds; all together give the asymmetric unit.') },
      { showIt: '#info .explain > summary', name: t('Erläuterungen', 'Explanations'), text: t('Ausführlichere Erklärungen zu den Angaben, eingeklappt.', 'More detailed explanations of the entries, collapsed.') },
    ],
  },
  {
    id: 'karten', modus: 'eg', titel: t('Operationen und Lagen', 'Operations and positions'), ausschnitt: '.karten',
    entryList: [
      { showIt: '#karte-ops', name: t('Symmetrieoperationen', 'Symmetry operations'), text: t('Koordinaten und Symmetrieoperation jeder Operation wie in den International Tables.', 'Coordinates and symmetry operation of each operation as in the International Tables.') },
      { showIt: '#karte-lagen', name: t('Lagen', 'Positions'), text: t('Die Wyckoff-Lagen; „setzen“ legt das Objekt auf eine Lage.', 'The Wyckoff positions; “set” puts the object at a position.') },
    ],
  },
  // Gitter und Basis
  {
    id: 'leisten', modus: 'struktur', titel: t('Leisten oben', 'Bars at the top'), ausschnitt: '.leisten',
    entryList: [
      MODES_E,
      { id: 'struktur', showIt: '#ctl-struktur > h2', name: t('Vorgabe', 'Preset'), text: t('Eine fertige Struktur laden und wiederherstellen.', 'Load a ready-made structure and restore it.') },
      { showIt: '#inhalt .chips.nur-struktur', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, konventionelle Zelle, asymmetrische Einheit und Bindungen ein- und ausblenden.', 'Show and hide symmetry elements, conventional cell, asymmetric unit and bonds.') },
      DISPLAY_M, FULLSCREEN_E,
    ],
  },
  ...menus('struktur'),
  {
    id: 'tafel-a', modus: 'struktur', titel: t('Struktur', 'Structure'), ausschnitt: '.figs',
    entryList: [
      SNAP, LARGE_A,
      { showIt: '#bild-a', name: t('Struktur', 'Structure'), text: t('Gegebene Zelle (a, b) und konventionelle Zelle (a′, b′) mit den Symmetrieelementen der bestimmten Gruppe.', 'Given cell (a, b) and conventional cell (a′, b′) with the symmetry elements of the determined group.') },
      LEGEND, ZOOM,
    ],
  },
  {
    id: 'werkzeuge', modus: 'struktur', titel: t('Werkzeuge', 'Tools'), ausschnitt: '.werkzeuge',
    entryList: [
      { showIt: '#s-werkzeug-verschieben', name: t('Werkzeuge', 'Tools'), text: t('<b>Wählen und ziehen</b>: Motiv antippen wählt es, Ziehen verschiebt es, Ziehen ins Leere verschiebt bei Zoom den Ausschnitt. <b>Hinzufügen</b>: eine Stelle antippen setzt ein neues Motiv mit den Einstellungen der Basis.', '<b>Select</b>: tapping a motif selects it, dragging moves it, dragging empty space moves the view when zoomed. <b>Add</b>: tapping a place puts a new motif there with the settings of the basis.') },
      { showIt: '#rueckgaengig', name: t('Bearbeiten', 'Edit'), text: t('<b>Rückgängig</b> nimmt die letzte Änderung an den Motiven zurück, <b>Entfernen</b> und <b>Alle Motive</b> leeren die Basis teilweise oder ganz.', '<b>Undo</b> takes back the last change of the motifs, <b>Remove</b> and <b>All motifs</b> empty the basis partly or completely.') },
    ],
  },
  {
    id: 'bau', modus: 'struktur', titel: t('Basis und Gitter', 'Basis and lattice'), ausschnitt: '.bau',
    entryList: [
      { id: 'basis', showIt: '#sec-basis > summary', name: t('Basis', 'Basis'), text: t('Form und Farbe des Motivs, Drehung, Gespiegelt (nur bei chiralen Motiven), Grösse; gilt für das gewählte Motiv, ohne Wahl für das nächste neue.', 'Shape and colour of the motif, rotation, mirrored (chiral motifs only), size; applies to the selected motif, without a selection to the next new one.') },
      { id: 'sgitter', showIt: '#sec-sgitter > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ der gegebenen Zelle, ohne Bindung an ein Kristallsystem; zwei Knöpfe setzen quadratische bzw. hexagonale Metrik.', 'b/a and γ of the given cell, not tied to a crystal system; two buttons set a square or hexagonal metric.') },
    ],
  },
  { id: 'tafel-b', modus: 'struktur', titel: t('Muster', 'Pattern'), ausschnitt: '.p-b', entryList: PANEL_B },
  {
    id: 'kenndaten', modus: 'struktur', titel: t('Kenndaten', 'Key data'), ausschnitt: '#info',
    entryList: [
      { showIt: '#info .info-head', name: t('Bestimmte Gruppe', 'Determined group'), text: t('Symbol, Nummer und Kristallsystem der Gruppe, die die App aus Gitter und Basis bestimmt; „im Modus „Ebenengruppen“ ansehen“.', 'Symbol, number and crystal system of the group that the app determines from lattice and basis; “view in the mode “Plane groups””.') },
      { showIt: '#info #s-weiter', name: t('In „Muster entwerfen“ weiterbearbeiten', 'Continue in “Design a pattern”'), text: t('Übernimmt die Struktur mit ihrer Gruppe in den Entwurf und ersetzt ihn; darunter, was dabei geschieht oder warum es nicht geht.', 'Takes the structure with its group into the design and replaces it; below, what happens in doing so or why it is not possible.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe, Operationen je Zelle, konventionelle Zelle und Ursprung nach den International Tables.', 'Bravais lattice, point group, operations per cell, conventional cell and origin as in the International Tables.') },
      { showIt: '#info > .tabwrap', name: t('Basis', 'Basis'), text: t('Je Motiv seine Lage in beiden Zellen, Wyckoff-Lage und Lagesymmetrie; nach einer Änderung auch, wie sich die Gruppe geändert hat.', 'For each motif its position in both cells, Wyckoff position and site symmetry; after a change also how the group has changed.') },
    ],
  },
  // Muster entwerfen
  {
    id: 'leisten', modus: 'entwurf', titel: t('Leisten oben', 'Bars at the top'), ausschnitt: '.leisten', urlState: DESIGN,
    entryList: [
      MODES_E,
      { id: 'entwurfgruppe', showIt: '#ctl-entwurf > h2', name: t('Ebenengruppe', 'Plane group'), text: t('Die Gruppe des Entwurfs.', 'The group of the design.') },
      { showIt: '#inhalt .chips.nur-entwurf', name: t('Anzeigen', 'Show'), text: t('Symmetrieelemente, asymmetrische Einheit und Bindungen ein- und ausblenden.', 'Show and hide symmetry elements, asymmetric unit and bonds.') },
      DISPLAY_M, FULLSCREEN_E,
    ],
  },
  ...menus('entwurf'),
  {
    id: 'tafel-a', modus: 'entwurf', titel: t('Entwurf', 'Design'), ausschnitt: '.figs', urlState: DESIGN,
    entryList: [
      SNAP, LARGE_A,
      { showIt: '#bild-a', name: t('Entwurf', 'Design'), text: t('Elementarzelle mit den Symmetrieelementen der gewählten Gruppe, den Motiven und Strichen.', 'Unit cell with the symmetry elements of the chosen group, the motifs and strokes.') },
      LEGEND, ZOOM,
    ],
  },
  {
    id: 'werkzeuge', modus: 'entwurf', titel: t('Werkzeuge', 'Tools'), ausschnitt: '.werkzeuge', urlState: DESIGN,
    entryList: [
      { showIt: '#s-werkzeug-verschieben', name: t('Werkzeuge', 'Tools'), text: t('<b>Wählen und ziehen</b>: ein Bild antippen wählt seine Bahn, Ziehen verschiebt sie. <b>Hinzufügen</b>: eine Stelle antippen setzt ein neues Motiv mit allen Bildern. <b>Zeichnen</b>: Ziehen zeichnet einen Strich in der Farbe der Atomsorte, mit allen Operationen der Gruppe. <b>Radieren</b>: Ziehen entfernt die überfahrenen Stücke der Striche, an allen Kopien zugleich.', '<b>Select</b>: tapping an image selects its orbit, dragging moves it. <b>Add</b>: tapping a place puts a new motif there with all its images. <b>Draw</b>: dragging draws a stroke in the colour of the atom type, with all operations of the group. <b>Erase</b>: dragging removes the parts of the strokes you pass over, on all copies at once.') },
      { showIt: '#rueckgaengig', name: t('Bearbeiten', 'Edit'), text: t('<b>Rückgängig</b> nimmt die letzte Änderung an Motiven oder Strichen zurück, <b>Entfernen</b> das gewählte Motiv mit allen Bildern; <b>Alle Motive</b> bzw. <b>Alle Striche</b> löschen, das jeweils andere bleibt. Striche stehen nur im Speicher des Browsers, nicht im Link.', '<b>Undo</b> takes back the last change of motifs or strokes, <b>Remove</b> deletes the selected motif with all its images; <b>All motifs</b> and <b>All strokes</b> delete these, the others stay. Strokes are only in the storage of the browser, not in the link.') },
    ],
  },
  {
    id: 'bau', modus: 'entwurf', titel: t('Basis und Gitter', 'Basis and lattice'), ausschnitt: '.bau', urlState: DESIGN,
    entryList: [
      { id: 'basis', showIt: '#sec-basis > summary', name: t('Basis', 'Basis'), text: t('Wie in „Gitter und Basis“; die Einstellungen gelten für die ganze Bahn des gewählten Motivs.', 'As in “Lattice and basis”; the settings apply to the whole orbit of the selected motif.') },
      { id: 'sgitter', showIt: '#sec-sgitter > summary', name: t('Gitter', 'Lattice'), text: t('b/a und γ, soweit das Kristallsystem der Gruppe sie freigibt.', 'b/a and γ, as far as the crystal system of the group leaves them free.') },
    ],
  },
  { id: 'tafel-b', modus: 'entwurf', titel: t('Muster', 'Pattern'), ausschnitt: '.p-b', urlState: DESIGN, entryList: PANEL_B },
  {
    id: 'kenndaten', modus: 'entwurf', titel: t('Kenndaten', 'Key data'), ausschnitt: '#info', urlState: DESIGN,
    entryList: [
      { showIt: '#info .info-head', name: t('Gewählte Gruppe', 'Chosen group'), text: t('Symbol, Nummer und Kristallsystem; gewählt, nicht bestimmt; „im Modus „Ebenengruppen“ ansehen“.', 'Symbol, number and crystal system; chosen, not determined; “view in the mode “Plane groups””.') },
      { showIt: '#info .facts', name: t('Eckdaten', 'Basic data'), text: t('Bravais-Gitter, Punktgruppe, Operationen je Zelle.', 'Bravais lattice, point group, operations per cell.') },
      { showIt: '#info > .tabwrap', name: t('Motive', 'Motifs'), text: t('Je Motiv Wyckoff-Lage, Lagesymmetrie und Zahl der Bilder, auch der übereinanderliegenden.', 'For each motif Wyckoff position, site symmetry and number of images, including those on top of one another.') },
    ],
  },
];

/** Ein Strich in der Zelle für die Bilder der Anleitung „zeichnen“ (Werkzeug und Striche stehen nicht in der Adresse). */
const STROKE: ImageAction[] = [{ klick: '#s-werkzeug-zeichnen' }, { drag: '#bild-a', points: [[0.42, 0.3], [0.5, 0.36], [0.56, 0.46], [0.58, 0.56]] }];

/** Weitere Anleitungen (nur auf der Hilfeseite). */
export const GUIDES: Walkthrough[] = [
  {
    id: 'erklaeren', modus: 'eg', titel: t('Eine Gruppe Schritt für Schritt erklären lassen', 'Have a group explained step by step'),
    schritte: [
      { frage: t('<b>„Schritt für Schritt“ wählen.</b> Schritt 1 zeigt das Objekt selbst (Identität); jeder weitere bildet es mit der nächsten Operation der Liste ab, zuletzt mit den Gittertranslationen.', '<b>Choose “Step by step”.</b> Step 1 shows the object itself (identity); each further step maps it with the next operation of the list, finally with the lattice translations.'), action: { text: t('In <i>p</i>4<i>mm</i> starten', 'Start in <i>p</i>4<i>mm</i>'), hash: '#m=eg&g=p4mm&schritt=1' }, showIt: '#erkl-schritt' },
      { frage: t('<b>Durchschalten.</b> ◀ und ▶ auf der Zeichnung gehen einen Schritt zurück oder weiter, „Abspielen“ läuft alle ab. Die Kenndaten markieren die Zeile der Operation.', '<b>Step through.</b> ◀ and ▶ on the drawing go one step back or forward, “Play” runs through all of them. The key data mark the row of the operation.'), action: { text: t('Schritt 4 zeigen', 'Show step 4'), hash: '#m=eg&g=p4mm&schritt=4' }, showIt: '#erkl-leiste' },
      { frage: t('<b>„Herkunft der Elemente“.</b> Ein Symmetrieelement antippen: Die App zeigt, aus welchen zwei Operationen es folgt, und das Fähnchen läuft die Schritte ab.', '<b>“Origin of the elements”.</b> Tap a symmetry element: the app shows from which two operations it follows, and the flag goes through the steps.'), action: { text: t('Herkunft eines Drehpunkts', 'Origin of a rotation point'), hash: '#m=eg&g=p4mm&herkunft=1&erkl=4;1/2,1/2' }, showIt: '#erkl-herkunft' },
      { frage: t('<b>Beenden.</b> × in der Leiste schliesst die Erklärung, ebenso ein zweiter Klick auf den gewählten Knopf.', '<b>Finish.</b> × in the bar closes the explanation, and so does a second click on the selected button.'), showIt: '#erkl-leiste' },
    ],
  },
  {
    id: 'asymmetrisch', modus: 'eg', titel: t('Die asymmetrische Einheit über ihre Bedingungen finden', 'Find the asymmetric unit from its conditions'),
    schritte: [
      { frage: t('<b>Asymmetrische Einheit einblenden.</b>', '<b>Show the asymmetric unit.</b>'), action: { text: t('In <i>p</i>4<i>mm</i> einblenden', 'Show it in <i>p</i>4<i>mm</i>'), hash: '#m=eg&g=p4mm&ae=1' }, showIt: '#opt-ae' },
      { frage: t('<b>Eine Bedingung antippen.</b> Sie steht in den Kenndaten unter „Asymmetrische Einheit“; das Symmetriegerüst schattiert, wo sie erfüllt ist. Weitere antippen: Zusammen ergeben sie die asymmetrische Einheit.', '<b>Tap a condition.</b> It is listed in the key data under “Asymmetric unit”; the symmetry diagram shades where it holds. Tap more of them: together they give the asymmetric unit.'), action: { text: t('Erste Bedingung zeigen', 'Show the first condition'), hash: '#m=eg&g=p4mm&ae=1&aet=0' }, showIt: '#info .aeteile' },
    ],
  },
  {
    id: 'bestimmen', modus: 'struktur', titel: t('Eine Struktur aufbauen und ihre Gruppe bestimmen lassen', 'Build a structure and have its group determined'),
    schritte: [
      { frage: t('<b>Von einer Vorgabe ausgehen.</b> Die Auswahl „Vorgabe“ lädt Gitter und Basis; „Vorgabe wiederherstellen“ kehrt zu ihr zurück.', '<b>Start from a preset.</b> The choice “Preset” loads lattice and basis; “Restore preset” returns to it.'), action: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=struktur&v=dreieck1' }, showIt: '#s-vorgabe' },
      { frage: t('<b>Motive setzen.</b> Mit „Hinzufügen“ eine Stelle antippen; Form, Farbe, Drehung und Grösse stehen im Abschnitt „Basis“.', '<b>Place motifs.</b> With “Add”, tap a place; shape, colour, rotation and size are in the section “Basis”.'), previous: [{ klick: '#s-werkzeug-hinzufuegen' }], showIt: '#s-werkzeug-hinzufuegen' },
      { frage: t('<b>Motive verschieben.</b> Mit „Wählen und ziehen“ ein Motiv antippen und ziehen; „Einrasten“ hilft, Zwölftel der Zelle zu treffen.', '<b>Move motifs.</b> With “Select”, tap a motif and drag it; “Snap” helps to hit twelfths of the cell.'), showIt: '#bild-a' },
      { frage: t('<b>Gruppe ablesen.</b> Die Kenndaten nennen nach jeder Änderung die bestimmte Gruppe, ihre konventionelle Zelle und je Motiv die Lage.', '<b>Read off the group.</b> After every change the key data name the determined group, its conventional cell and for each motif the position.'), showIt: '#info .info-head' },
      { frage: t('<b>Weiterbearbeiten.</b> „In „Muster entwerfen“ weiterbearbeiten“ übernimmt die Struktur mit ihrer Gruppe in den Entwurf.', '<b>Continue working.</b> “Continue in “Design a pattern”” takes the structure with its group into the design.'), showIt: '#info #s-weiter' },
    ],
  },
  {
    id: 'zeichnen', modus: 'entwurf', titel: t('Ein Muster in einer Gruppe zeichnen', 'Draw a pattern in a group'),
    schritte: [
      { frage: t('<b>Gruppe wählen.</b> Gruppe und Zelle bleiben danach fest.', '<b>Choose a group.</b> Group and cell then stay fixed.'), action: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=entwurf&g=p4gm' }, showIt: '#ctl-entwurf > h2' },
      { frage: t('<b>Werkzeug „Zeichnen“ wählen</b> und eine Farbe (Atomsorte) im Abschnitt „Basis“.', '<b>Choose the tool “Draw”</b> and a colour (atom type) in the section “Basis”.'), previous: [{ klick: '#s-werkzeug-zeichnen' }], showIt: '#s-werkzeug-zeichnen' },
      { frage: t('<b>In der Zelle ziehen.</b> Jeder Strich erscheint sofort mit allen Operationen der Gruppe, in der Zelle und im Muster.', '<b>Drag in the cell.</b> Each stroke appears at once with all operations of the group, in the cell and in the pattern.'), previous: STROKE, showIt: '#bild-a' },
      { frage: t('<b>Korrigieren.</b> „Radieren“ entfernt überfahrene Stücke, „Rückgängig“ den letzten Schritt. Eine andere Gruppe wählen behält die Striche; ihre Bilder entstehen neu.', '<b>Correct.</b> “Erase” removes the parts you pass over, “Undo” the last step. Choosing another group keeps the strokes; their images are created anew.'), previous: STROKE, showIt: '#rueckgaengig' },
    ],
  },
];

/** Typische Fragen. */
export const QUESTIONS: HelpQuestion[] = [
  {
    id: 'weniger-bilder', frage: t('Warum sehe ich weniger Bilder des Objekts als erwartet?', 'Why do I see fewer images of the object than expected?'),
    antwort: t('<p>Das Objekt liegt auf einem Symmetrieelement (spezielle Lage); dann fallen Bilder zusammen. Die Kenndaten nennen Wyckoff-Lage, Lagesymmetrie und Zähligkeit.</p>', '<p>The object lies on a symmetry element (special position); images then coincide. The key data name Wyckoff position, site symmetry and multiplicity.</p>'),
    app: '#m=eg&g=p4mm&x=1/2&y=1/2', skript: 'allgemein-speziell',
  },
  {
    id: 'mehr-bilder', frage: t('Warum sehe ich in der Zelle mehr Bilder, als die Zähligkeit sagt?', 'Why do I see more images in the cell than the multiplicity says?'),
    antwort: t('<p>Bilder auf einer Kante oder Ecke der Zelle gehören auch zur Nachbarzelle und zählen nur anteilig: auf einer Kante zur Hälfte, an den Ecken zusammen einmal. Das Experiment „Anteilig zählen“ übt das.</p>', '<p>Images on an edge or a corner of the cell also belong to the neighbouring cell and count only in part: half on an edge, once in total at the corners. The experiment “Counting fractions” practises this.</p>'),
    app: '#m=eg&g=p4mm&x=1/2&y=0', skript: 'elementarzelle',
  },
  {
    id: 'gitter-gesperrt', frage: t('Warum lässt sich γ oder b/a nicht verändern?', 'Why can γ or b/a not be changed?'),
    antwort: t('<p>Das Kristallsystem der Gruppe legt den Wert fest (z. B. γ = 90° im rechteckigen System); der Grund steht unter dem Regler. In „Gitter und Basis“ ist das Gitter frei; dort folgt die Gruppe aus Gitter und Basis.</p>', '<p>The crystal system of the group fixes the value (e.g. γ = 90° in the rectangular system); the reason is given below the slider. In “Lattice and basis” the lattice is free; there the group follows from lattice and basis.</p>'),
    app: '#m=eg&g=p2mm', skript: 'kristallsysteme',
  },
  {
    id: 'gruppe-wechselt', frage: t('Warum wechselt die bestimmte Ebenengruppe, wenn ich ein Motiv verschiebe?', 'Why does the determined plane group change when I move a motif?'),
    antwort: t('<p>Die Gruppe folgt aus Gitter und Basis zusammen. Ein verschobenes, gedrehtes oder anders gefärbtes Motiv kann Symmetrie brechen oder schaffen. Die Kenndaten sagen nach der Änderung, wie sich die Gruppe geändert hat.</p>', '<p>The group follows from lattice and basis together. A moved, turned or differently coloured motif can break symmetry or create it. After the change the key data say how the group has changed.</p>'),
    app: '#m=struktur&v=dreieck1', skript: 'gitter-und-motiv',
  },
  {
    id: 'uebereinander', frage: t('Warum liegen im Entwurf mehrere Bilder übereinander?', 'Why are several images on top of one another in the design?'),
    antwort: t('<p>Das Motiv liegt auf einem Symmetrieelement, hat aber nicht dessen Lagesymmetrie (z. B. ein Fähnchen auf einem Drehpunkt). Die App zeigt dann alle Bilder; die Kenndaten nennen, wie viele übereinanderliegen. Ein Motiv mit passender Eigensymmetrie erscheint dort einmal.</p>', '<p>The motif lies on a symmetry element but does not have its site symmetry (e.g. a flag on a rotation point). The app then shows all images; the key data say how many lie on top of one another. A motif with a matching symmetry of its own appears there once.</p>'),
    skript: 'wyckoff',
  },
  {
    id: 'gruppe-gesperrt', frage: t('Warum ist im Entwurf eine Gruppe gesperrt?', 'Why is a group disabled in the design?'),
    antwort: t('<p>Mit ihr gäbe es mehr als 48 Bilder. Jede Bahn zählt mit der Zähligkeit der allgemeinen Lage der Gruppe. Motive entfernen gibt sie wieder frei.</p>', '<p>With it there would be more than 48 images. Each orbit counts with the multiplicity of the general position of the group. Removing motifs makes it available again.</p>'),
  },
  {
    id: 'fuellen-gesperrt', frage: t('Warum ist „Asymmetrische Einheit füllen“ gesperrt?', 'Why is “Fill the asymmetric unit” disabled?'),
    antwort: t('<p>In „Gitter und Basis“ gibt es ohne Motive keine Gruppe und damit keine asymmetrische Einheit. Während einer Erklärung in „Ebenengruppen“ ruht das Füllen, bleibt aber gewählt.</p>', '<p>In “Lattice and basis” there is no group without motifs and therefore no asymmetric unit. During an explanation in “Plane groups” the filling pauses but stays selected.</p>'),
  },
  {
    id: 'zurueck', frage: t('Wie komme ich zur Ausgangsansicht zurück?', 'How do I get back to the initial view?'),
    antwort: t('<p>„Ganze Zeichnung zeigen“ bzw. „Startgrösse“ unten rechts in einer Zeichnung setzt den Zoom zurück. „Objekt zurücksetzen“, „Gitter zurücksetzen“ und „Vorgabe wiederherstellen“ wirken auf ihren Abschnitt, „Alle Einstellungen zurücksetzen“ im Menü „Darstellung“ auf die ganze App.</p>', '<p>“Fit” or “Initial size” at the bottom right of a drawing resets the zoom. “Reset object”, “Reset lattice” and “Restore preset” act on their section, “Reset all settings” in the “Display” menu on the whole app.</p>'),
  },
];

/** Ergänzungen der gemeinsamen Texte (nach Kennung in hilfe-gemeinsam.ts). */
export const ADDENDA = {
  export: t('<p>Hier: beide Tafeln als Kopie, SVG oder PNG.</p>', '<p>Here: both panels as a copy, SVG or PNG.</p>'),
  tastatur: t('<p>Tafel A nimmt den Fokus an: Dann verschieben die Pfeiltasten bei Zoom den Ausschnitt, + und − zoomen, 0 zeigt wieder die ganze Zeichnung. Das Objekt in „Ebenengruppen“ stellen statt des Ziehens die Regler x und y im Abschnitt „Objekt“ ein.</p>', '<p>Panel A takes the focus: then, when zoomed, the arrow keys move the view, + and − zoom, 0 shows the whole drawing again. The object in “Plane groups” can be set with the sliders x and y in the section “Object” instead of dragging.</p>'),
};
