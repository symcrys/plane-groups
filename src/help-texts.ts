// Texts of the help: tooltips (laptop) and ⓘ explanations per section (all devices). The mechanics are in
// @symcrys/app-kit js/help. Terms as in the notes.

/**
 * Tooltip texts per element ID. For input fields the tooltip appears on the whole row. Short: they name the function
 * or a necessary detail, otherwise only what cannot be seen anyway (shared guide §5.3; Thomas, 12.11.2026).
 */
export const TIPS = {
  'tab-group': t('Eine Ebenengruppe wählen und ihre Elemente, Lagen und Operationen erkunden.', 'Choose a plane group and explore its elements, positions and operations.'),
  'tab-structure': t('Struktur aus Gitter und Motiven aufbauen; die App bestimmt ihre Ebenengruppe.', 'Build a structure from a lattice and motifs; the app determines its plane group.'),
  'tab-design': t('Muster in einer gewählten Ebenengruppe entwerfen.', 'Design a pattern in a chosen plane group.'),
  's-preset': t('Fertige Struktur laden.', 'Load a ready-made structure.'),
  's-reset': t('Gitter und Basis wie in der gewählten Vorgabe.', 'Lattice and basis as in the chosen preset.'),
  's-elements': t('Symmetrieelemente der bestimmten Ebenengruppe.', 'Symmetry elements of the determined plane group.'),
  's-cell': t('Konventionelle Zelle a′, b′; sie kann von der gegebenen abweichen.', 'Conventional cell a′, b′; it may differ from the given one.'),
  's-au': t('Asymmetrische Einheit der bestimmten Ebenengruppe.', 'Asymmetric unit of the determined plane group.'),
  's-bonds': t('Linien zwischen Atomen im kleinsten Atomabstand (bis 5 % mehr).', 'Lines between atoms at the smallest atomic distance (up to 5 % more).'),
  's-tool-shift': t('Wählen und ziehen: wählt ein Motiv auf der Zeichnung und verschiebt es.', 'Select and drag: selects a motif on the drawing and moves it.'),
  's-tool-add': t('Hinzufügen: setzt an der gewählten Stelle ein neues Motiv mit den Einstellungen unter „Basis“.', 'Add: puts a new motif at the chosen place, with the settings under “Basis”.'),
  's-motif': t('Form des Motivs; gilt für das gewählte oder das nächste neue.', 'Shape of the motif; applies to the selected one or the next new one.'),
  's-color': t('Atomsorte: Motive verschiedener Farbe werden nie aufeinander abgebildet.', 'Atom type: motifs of different colour are never mapped onto each other.'),
  's-angle': t('Drehung im Uhrzeigersinn, ab der Richtung von b.', 'Rotation clockwise, starting from the direction of b.'),
  's-mirror': t('Gespiegelt vor der Drehung, beim Fähnchen an der Stange.', 'Mirrored before rotating; for the flag, at the pole.'),
  's-joint': t('Ziegel mit gleich breiten Fugen; ohne Fuge füllt er sein Raster lückenlos.', 'Brick with joints of equal width; without a joint it fills its grid without gaps.'),
  's-size': t('Grösse in Einheiten von a, logarithmisch.', 'Size in units of a, logarithmic.'),
  'e-picker': t('Passt das Gitter nicht zum Kristallsystem, gilt dessen Startgitter.', 'If the lattice does not fit the crystal system, the start lattice of the system is used.'),
  'e-elements': t('Symmetrieelemente der gewählten Gruppe.', 'Symmetry elements of the chosen group.'),
  'e-au': t('Asymmetrische Einheit der gewählten Gruppe.', 'Asymmetric unit of the chosen group.'),
  'e-bonds': t('Linien zwischen Atomen im kleinsten Atomabstand (bis 5 % mehr).', 'Lines between atoms at the smallest atomic distance (up to 5 % more).'),
  's-next': t('Die Struktur mit ihrer Gruppe in „Muster entwerfen“ übernehmen; einen Weg zurück gibt es nicht.', 'Take the structure with its group over to “Design a pattern”; there is no way back.'),
  's-remove': t('Gewähltes Motiv entfernen; im Entwurf seine ganze Bahn.', 'Remove the selected motif; in the design, its whole orbit.'),
  'motifs-remove': t('Alle Motive löschen; die Striche bleiben.', 'Delete all motifs; the strokes stay.'),
  'strokes-remove': t('Alle Striche löschen; die Motive bleiben.', 'Delete all strokes; the motifs stay.'),
  'undo': t('Rückgängig: letzte Änderung an Motiven oder Strichen zurücknehmen.', 'Undo: take back the last change to motifs or strokes.'),
  'tool-snap': t('Einrasten beim Ziehen: spezielle Lagen (Ebenengruppen, Entwurf), Zwölftel der Zelle und 15° (Modi mit Basis).', 'Snapping while dragging: special positions (plane groups, design), twelfths of the cell and 15° (modes with a basis).'),
  's-ba': t('Verhältnis der Achsenlängen.', 'Ratio of the axis lengths.'),
  's-gamma': t('Winkel zwischen a und b.', 'Angle between a and b.'),
  's-metric': t('Quadratische oder hexagonale Metrik setzen.', 'Set a square or hexagonal metric.'),
  'export-a': t('Die linke Zeichnung als Bilddatei speichern.', 'Save the left drawing as an image file.'),
  'export-b': t('Das Muster als Bilddatei speichern.', 'Save the pattern as an image file.'),
  'copy-link': t('Link auf diese Ansicht kopieren.', 'Copy a link to this view.'),
  'e-back': t('Vorige Einheit.', 'Previous unit.'),
  'e-forward': t('Nächste Einheit.', 'Next unit.'),
  'area-explore': t('Die Zeichnungen mit allen Modi und Werkzeugen.', 'The drawings with all modes and tools.'),
  'area-learn': t('Die Einheiten mit Skript, Experimenten und Fragen; das ganze Skript und das Quiz.', 'The units with notes, experiments and questions; the whole notes and the quiz.'),
  'area-notes': t('Das ganze Skript zum Lesen.', 'The whole notes to read.'),
  'area-quiz': t('Fragen aus mehreren Kapiteln.', 'Questions across chapters.'),
  'e-overview': t('Zurück zur Übersicht der Einheiten.', 'Back to the overview of the units.'),
  'e-explore': t('Die Einheit verlassen; dieselbe Zeichnung im Bereich „Erkunden“.', 'Leave the unit; the same drawing in “Explore”.'),
  'menu-button': t('Zurücksetzen, Hell oder Dunkel, Sprache und Hilfe.', 'Reset, light or dark, language and help.'),
  'e-large': t('Nur Text oder Fragen, über die ganze Breite; nochmals für die Zeichnungen.', 'Text or questions only, over the whole width; again for the drawings.'),
  'e-next': t('Zum nächsten Teil der Einheit.', 'On to the next part of the unit.'),
  'fullscreen-on': t('Die Zeichnungen so gross wie möglich, mit der Werkzeugzeile.', 'The drawings as large as possible, with the toolbar.'),
  'motif-button': t('Basis und Gitter ein- und ausblenden.', 'Show or hide basis and lattice.'),
  'fullscreen-off': t('Zurück zur ganzen App (auch mit Esc).', 'Back to the whole app (also with Esc).'),
  'opt-elements': t('Drehpunkte, Spiegel- und Gleitspiegellinien.', 'Rotation points, mirror and glide lines.'),
  'opt-object': t('Objekt ohne eigene Symmetrie mit allen Bildern; das Ausgangsobjekt ist umkreist.', 'An object without symmetry of its own with all its images; the original object is circled.'),
  'opt-au': t('Kleinster Teil der Zelle, aus dem die Operationen die ganze Zelle erzeugen.', 'Smallest part of the cell from which the operations generate the whole cell.'),
  'opt-cells': t('Vier Elementarzellen statt einer.', 'Four unit cells instead of one.'),
  'seg-form': t('Spiegelbild: Komma im Kreis bzw. Fahne auf der anderen Seite.', 'Mirror image: comma in a circle or flag on the other side.'),
  'opt-orbit': t('Auch die Bilder in einem Rand von ⅓ der Zelle zeigen.', 'Also show the images in a margin of ⅓ of the cell.'),
  'obj-x': t('In Bruchteilen von a.', 'In fractions of a.'),
  'obj-y': t('In Bruchteilen von b.', 'In fractions of b.'),
  'obj-size': t('Grösse des Objekts im Verhältnis zur Zelle.', 'Size of the object relative to the cell.'),
  'reset-object': t('Objekt an die Ausgangslage, normale Grösse.', 'Object back to its initial position, normal size.'),
  'lat-ba': t('Frei im schiefwinkligen und im rechteckigen System.', 'Free in the oblique and rectangular systems.'),
  'lat-gamma': t('Frei nur im schiefwinkligen System.', 'Free only in the oblique system.'),
  'reset-lattice': t('Startwerte des Kristallsystems.', 'Start values of the crystal system.'),
  'v-colors': t('Blickrichtung: Position im Hermann-Mauguin-Symbol.', 'Viewing direction: position in the Hermann–Mauguin symbol.'),
  'v-pattern-el': t('Die Symmetrieelemente auch im Muster einzeichnen.', 'Draw the symmetry elements in the pattern too.'),
  'v-wallpaper': t('Ohne Zelle und Symmetrieelemente.', 'Without cell and symmetry elements.'),
  's-tool-draw': t('Zeichnen: Ziehen zeichnet einen Strich in der Farbe der Atomsorte, mit allen Operationen.', 'Draw: dragging draws a stroke in the colour of the atom type, with all operations.'),
  'zoom-a-in': t('Vergrössern (auch Mausrad oder zwei Finger).', 'Zoom in (also mouse wheel or two fingers).'),
  'zoom-a-out': t('Verkleinern.', 'Zoom out.'),
  'zoom-a-fit': t('Wieder die ganze Zeichnung zeigen.', 'Show the whole drawing again.'),
  'zoom-b-in': t('Muster vergrössern (auch Mausrad oder zwei Finger).', 'Zoom into the pattern (also mouse wheel or two fingers).'),
  'zoom-b-out': t('Muster verkleinern: grösserer Ausschnitt.', 'Zoom out of the pattern: larger detail.'),
  'zoom-b-fit': t('Zurück zur Startgrösse.', 'Back to the initial size.'),
  's-tool-erase': t('Radieren: Ziehen radiert die überfahrenen Stücke der Striche, an allen Kopien zugleich.', 'Erase: dragging erases the parts of the strokes you pass over, in all copies at once.'),
  'opt-fill': t('Asymmetrische Einheit füllen und mit allen Operationen vervielfältigen.', 'Fill the asymmetric unit and reproduce it with all operations.'),
  'explain-derivation': t('Zeigt zu einem gewählten Symmetrieelement, aus welchen zwei Operationen es folgt.', 'Shows from which two operations a chosen symmetry element follows.'),
  'explain-step': t('Das Objekt Operation für Operation abbilden, in der Reihenfolge der Liste der Operationen.', 'Map the object operation by operation, in the order of the list of operations.'),
  'explain-buildUp': t('Symmetrieelemente schrittweise aus den Erzeugenden aufbauen.', 'Build up the symmetry elements step by step from the generators.'),
  'explain-back': t('Einen Schritt zurück.', 'One step back.'),
  'explain-forward': t('Einen Schritt weiter.', 'One step forward.'),
  'explain-play': t('Alle Schritte nacheinander zeigen.', 'Show all steps one after another.'),
  'reset-all': t('Alles löschen und neu starten (ein zweiter Klick bestätigt); Quiz und Experimente bleiben.', 'Delete everything and start afresh (a second click confirms); quiz and experiments stay.'),
};

/** Tooltips on the entries of the key data (`data-tip` on the entry), in all modes. */
export const FACT_TIPS = {
  full: t('Das Symbol mit allen Stellen, auch denen ohne Symmetrie (1).', 'The symbol with all its positions, also those without symmetry (1).'),
  system: t('Legt fest, welche Bedingungen a, b und γ erfüllen.', 'Fixes which conditions a, b and γ fulfil.'),
  bravais: t('Art des Gitters im Kristallsystem: primitiv (p) oder zentriert (c).', 'Kind of lattice within the crystal system: primitive (p) or centred (c).'),
  pointGroup: t('Die Operationen ohne ihre Verschiebungen; in Klammern das Schoenflies-Symbol.', 'The operations without their translations; in brackets the Schoenflies symbol.'),
  patterson: t('Symmetrie der Karte aller Abstandsvektoren zwischen den Atomen (Patterson-Funktion).', 'Symmetry of the map of all distance vectors between the atoms (Patterson function).'),
  conway: t('Conways Symbol: * Spiegellinie, Ziffern Drehpunkte, × Spiegelbild ohne Spiegellinie, o nur Translationen.', 'Conway’s symbol: * mirror line, digits rotation points, × mirror image without a mirror line, o translations only.'),
  operations: t('Zahl der Symmetrieoperationen je Zelle; Verschiebungen um die Zellvektoren zählen nicht.', 'Number of symmetry operations per cell; shifts by the cell vectors do not count.'),
  origin: t('Wo der Nullpunkt der Zelle zwischen den Symmetrieelementen liegt.', 'Where the origin of the cell lies among the symmetry elements.'),
  au: t('Kleinster Teil der Zelle, aus dem die Operationen die ganze Zelle erzeugen.', 'Smallest part of the cell from which the operations generate the whole cell.'),
  cell: t('Die Zelle a′, b′, die die Symmetrie am besten zeigt, ausgedrückt in a und b.', 'The cell a′, b′ that shows the symmetry best, expressed in a and b.'),
  givenOrigin: t('Nullpunkt der konventionellen Zelle, angegeben in der gegebenen Zelle.', 'Origin of the conventional cell, stated in the given cell.'),
};

/**
 * Reason below locked lattice sliders (plane groups, design a pattern), per crystal system a half sentence; the
 * explanation is in the ⓘ (shared guide §5.2, #162). HTML.
 */
export const LATTICE_FIXED: Record<string, string> = {
  oblique: '',
  rectangular: t('γ im rechteckigen System festgelegt.', 'γ is fixed in the rectangular system.'),
  square: t('<i>b</i>/<i>a</i> und γ im quadratischen System festgelegt.', '<i>b</i>/<i>a</i> and γ are fixed in the square system.'),
  hexagonal: t('<i>b</i>/<i>a</i> und γ im hexagonalen System festgelegt.', '<i>b</i>/<i>a</i> and γ are fixed in the hexagonal system.'),
};

/**
 * Longer texts in the ⓘ of the key data, in place of the tooltip of an entry (by its text, so that entry and text
 * cannot drift apart).
 */
const FACT_MORE = new Map<string, string>([
  [FACT_TIPS.pointGroup, t('Die Operationen ohne ihren Translationsanteil. Die 10 Punktgruppen der Ebene entsprechen den 10 polaren Punktgruppen im Raum: Drehachsen stehen senkrecht auf der Ebene, Spiegelebenen enthalten ihre Normale. In Klammern steht das Symbol nach Schoenflies (für die Ebenengruppen selbst geben die International Tables keines an).', 'The operations without their translation parts. The 10 point groups of the plane correspond to the 10 polar point groups in space: rotation axes are perpendicular to the plane, mirror planes contain its normal. In brackets is the Schoenflies symbol (for the plane groups themselves the International Tables give none).')],
  [FACT_TIPS.patterson, t('Die Symmetrie der Patterson-Funktion, anschaulich der Karte aller Abstandsvektoren zwischen den Atomen; sie ist wichtig für die Beugung und die Strukturbestimmung. Man erhält sie aus der Ebenengruppe, indem man in deren Symbol <i>g</i> durch <i>m</i> ersetzt und, falls er fehlt, den 2-zähligen Drehpunkt hinzunimmt; das Gitter bleibt (aus <i>p</i>2<i>gg</i> wird so <i>p</i>2<i>mm</i>, aus <i>p</i>3 wird <i>p</i>6). Gleitspiegellinien, die zwischen den Spiegellinien ohnehin entstehen, etwa in <i>c</i>2<i>mm</i>, bleiben (International Tables, Vol. A (2006), Abschn. 2.2.5).', 'The symmetry of the Patterson function, in plain words of the map of all distance vectors between the atoms; it matters for diffraction and structure determination. It follows from the plane group by replacing <i>g</i> with <i>m</i> in its symbol and by adding the 2-fold rotation point if it is missing; the lattice stays the same (<i>p</i>2<i>gg</i> gives <i>p</i>2<i>mm</i>, <i>p</i>3 gives <i>p</i>6). Glide lines that arise between the mirror lines anyway, as in <i>c</i>2<i>mm</i>, remain (International Tables, Vol. A (2006), sec. 2.2.5).')],
  [FACT_TIPS.conway, t('Die Signatur nach Conway (Orbifold-Symbol; Conway, Burgiel und Goodman-Strauss, <i>The Symmetries of Things</i>) beschreibt dieselbe Symmetrie mit vier Merkmalen: * steht für Spiegellinien, Ziffern vor dem * für Drehpunkte, die auf keiner Spiegellinie liegen, Ziffern nach einem * für Schnittpunkte von Spiegellinien (Zahl der Linien), × dafür, dass man eine spiegelbildliche Kopie erreicht, ohne eine Spiegellinie zu überqueren, und o dafür, dass es nur Translationen gibt.', 'The Conway signature (orbifold symbol; Conway, Burgiel and Goodman-Strauss, <i>The Symmetries of Things</i>) describes the same symmetry with four features: * stands for mirror lines, digits before the * for rotation points that lie on no mirror line, digits after a * for intersections of mirror lines (number of lines), × for the fact that a mirror-image copy is reached without crossing a mirror line, and o for the fact that there are only translations.')],
]);

/** The entries of the key data as they are shown now, each with its explanation: with touch there is no tooltip. */
function factsHelp() {
  const rows = [...document.querySelectorAll<HTMLElement>('#info .facts > [data-tip]')].map((d) => {
    const tip = d.dataset.tip ?? '';
    const n = d.dataset.order; // of the point group
    const count = n ? t(` (${n} Operationen)`, ` (${n} operations)`) : '';
    return `<dt>${d.querySelector('dt')?.innerHTML ?? ''}${count}</dt><dd>${FACT_MORE.get(tip) ?? tip}</dd>`;
  }).join('');
  return rows ? `<dl>${rows}</dl>` : '';
}

const OBJECT_HELP = t('Das Objekt lässt sich im Symmetriegerüst ziehen; nahe einem Drehpunkt oder einer Spiegellinie springt es dabei auf das Element (Einrasten). Zoom mit Mausrad oder zwei Fingern; verschieben mit Leertaste + Ziehen, zwei Fingern oder den Pfeiltasten. Der Zoom ruht, solange eine Erklärung läuft.', 'The object can be dragged in the symmetry diagram; near a rotation point or a mirror line it jumps onto the element (snapping). Zoom with the mouse wheel or two fingers; move with space + drag, two fingers or the arrow keys. Zoom is paused while an explanation is running.');
const EXPLAIN_HELP = t('Unter „Erklärung“: „Schritt für Schritt“ wendet die Symmetrieoperationen einzeln auf das Objekt an, „Aufbau aus Erzeugenden“ zeigt, welche Elemente zwangsläufig aus wenigen Erzeugenden folgen, „Herkunft der Elemente“ zeigt zu einem Element, aus welchen Operationen es entsteht. Es wirkt immer nur eine; die Leiste auf dem Gerüst schaltet ihre Schritte durch bzw. spielt die Herkunft eines Elements ab.', 'Under “Explanation”: “Step by step” applies the symmetry operations to the object one at a time, “Build from generators” shows which elements necessarily follow from a few generators, “Origin of the elements” shows from which operations an element arises. Only one is active at a time; the bar on the diagram steps through it or plays the origin of an element.');
export const DRAW_HELP = t('Die Werkzeuge stehen unter den Zeichnungen, daneben Rückgängig, Entfernen und Löschen. Mit Zoom verschiebt Ziehen ins Leere (Pfeil), Leertaste + Ziehen oder zwei Finger den Ausschnitt.', 'The tools are below the drawings, next to them Undo, Remove and Delete. When zoomed, dragging an empty spot (arrow), space + drag or two fingers move the view.');
const AU_HELP = t('„Asymmetrische Einheit füllen“ färbt sie mit allen ihren Bildern ein: Sie füllen die Zelle ohne Lücken und Überlappungen, was in der Einheit gezeichnet ist, ergibt also das ganze Muster. Die Einheit selbst hebt der Schalter „Asym. Einheit“ hervor.', '“Fill the asymmetric unit” colours it and all its images: they fill the cell without gaps or overlaps, so whatever is drawn in the unit yields the whole pattern. The unit itself is highlighted by the switch “Asym. unit”.');
const ELEMENTS_HELP = t('Die Einstellungen unter „Elemente“ gelten in allen Modi.', 'The settings under “Elements” apply in all modes.');
const DRAWING_IDS = ['v-colors', 'v-pattern-el'];
const ZOOM_A = ['tool-snap', 'zoom-a-in', 'zoom-a-out', 'zoom-a-fit'];
const PANEL_A = '.p-a > .panel-head';
const PANEL_B = '.p-b > .panel-head';
const KEY_DATA = '#info > .info-head';
const COORDINATES = t('Koordinaten in Bruchteilen von <i>a</i> und <i>b</i>; <span class="ov"><i>x</i></span> steht für −<i>x</i>.', 'Coordinates in fractions of <i>a</i> and <i>b</i>; <span class="ov"><i>x</i></span> stands for −<i>x</i>.');

/**
 * ⓘ explanations: one per visible area (drawing, pattern, key data, the cards), none in menus. Per area its
 * introductory paragraphs and the controls whose texts are shown; controls in menus and toolbars are with the drawing
 * they act on.
 */
export const SECTIONS: Section[] = [
  { heading: PANEL_A, mode: 'group', overlay: true, help: '{mode}-panel-a', intro: [
      t('Das Symmetriegerüst zeigt eine Elementarzelle der gewählten Gruppe mit ihren Symmetrieelementen und dem Objekt mit seinen Bildern.', 'The symmetry diagram shows one unit cell of the chosen group with its symmetry elements and the object with its images.'),
      OBJECT_HELP, EXPLAIN_HELP, ELEMENTS_HELP, t('Die Gitterparameter dürfen sich innerhalb des Kristallsystems frei ändern; die Symmetrie bleibt dabei erhalten. Was das System festlegt, ist gesperrt (quadratisch und hexagonal b = a, γ = 90° bzw. 120°; rechteckig γ = 90°). Bei besonderen Werten (z. B. b = a) kann die Metrik zufällig höher sein; die Gruppe bleibt die gewählte.', 'The lattice parameters may be changed freely within the crystal system; the symmetry is preserved. What the system fixes is locked (square and hexagonal b = a, γ = 90° or 120°; rectangular γ = 90°). For special values (e.g. b = a) the metric may happen to be higher; the group stays the chosen one.'),
    ], ids: ['opt-elements', ...DRAWING_IDS, 'opt-object', 'seg-form', 'obj-x', 'obj-y', 'obj-size', 'opt-orbit', 'opt-au', 'opt-fill', 'lat-ba', 'lat-gamma', 'opt-cells', 'explain-step', 'explain-buildUp', 'explain-derivation', 'explain-back', 'explain-forward', 'explain-play', ...ZOOM_A, 'export-a'] },
  { heading: PANEL_A, mode: 'structure', overlay: true, help: '{mode}-panel-a', intro: [
      t('Eine Struktur ist Gitter plus Basis. Die App bestimmt aus beiden die Ebenengruppe und zeigt sie mit konventioneller Zelle und Symmetrieelementen.', 'A structure is lattice plus basis. From both the app determines the plane group and shows it with the conventional cell and the symmetry elements.'),
      DRAW_HELP, AU_HELP, ELEMENTS_HELP,
    ], ids: ['s-preset', 's-reset', 's-elements', ...DRAWING_IDS, 's-cell', 's-au', 'opt-fill', 's-bonds', 's-tool-shift', 's-tool-add', 'undo', 's-remove', 'motifs-remove', ...ZOOM_A, 'export-a'] },
  { heading: PANEL_A, mode: 'design', overlay: true, help: '{mode}-panel-a', intro: [
      t('Muster entwerfen: Man wählt die Gruppe, setzt Motive und zeichnet Striche; jedes erscheint mit allen Operationen der Gruppe. Gruppe und Zelle bleiben fest, die App bestimmt die Symmetrie nicht. Bei der Wahl einer anderen Gruppe bleiben Motive und Striche; ihre Bilder entstehen unter der neuen Gruppe neu. Höchstens 48 Bilder: Jede Bahn zählt mit der Zähligkeit der allgemeinen Lage; Gruppen, mit denen es mehr würden, sind gesperrt.', 'Design a pattern: you choose the group, place motifs and draw strokes; each appears with all operations of the group. Group and cell stay fixed, the app does not determine the symmetry. When you choose another group, motifs and strokes stay; their images are made anew under the new group. At most 48 images: each orbit counts with the multiplicity of the general position; groups that would give more are locked.'),
      DRAW_HELP, AU_HELP, ELEMENTS_HELP,
    ], ids: ['e-picker', 'e-elements', ...DRAWING_IDS, 'e-au', 'opt-fill', 'e-bonds', 's-tool-shift', 's-tool-add', 's-tool-draw', 's-tool-erase', 'undo', 's-remove', 'motifs-remove', 'strokes-remove', ...ZOOM_A, 'export-a'] },
  { heading: PANEL_B, overlay: true, help: '{mode}-panel-b', intro: t('Ausschnitt des unendlichen Musters; hervorgehoben ist die Elementarzelle bzw. in „Gitter und Basis“ die konventionelle Zelle.', 'Part of the infinite pattern; the unit cell is highlighted, or in “Lattice and basis” the conventional cell.'), ids: ['v-wallpaper', 'zoom-b-in', 'zoom-b-out', 'zoom-b-fit', 'export-b'] },
  { heading: KEY_DATA, mode: 'group', help: '{mode}-keyData', intro: t('Aufgebaut wie eine Seite in den International Tables for Crystallography, Vol. A, Part 6.', 'Laid out like a page of the International Tables for Crystallography, Vol. A, Part 6.'), body: factsHelp, ids: [] },
  { heading: KEY_DATA, mode: 'structure', help: '{mode}-keyData', intro: t('Die aus Gitter und Basis bestimmte Ebenengruppe. Die Struktur lässt sich mit ihrer Gruppe in „Muster entwerfen“ weiterbearbeiten; dort bleiben Gruppe und Zelle fest, einen Weg zurück gibt es nicht.', 'The plane group determined from lattice and basis. The structure can be taken over, with its group, to “Design a pattern”; group and cell stay fixed there, and there is no way back.'), body: factsHelp, ids: [] },
  { heading: KEY_DATA, mode: 'design', help: '{mode}-keyData', intro: t('Die gewählte Gruppe und je Motiv seine Lage. Die App bestimmt die Symmetrie hier nicht.', 'The chosen group and for each motif its position. The app does not determine the symmetry here.'), body: factsHelp, ids: [] },
  { heading: '#card-ops > h2', help: '{mode}-cards', intro: [
      t('Die Liste nennt zu jeder Nummer die Operation und ihre Wirkung auf einen Punkt: Operation (<i>n</i>) bringt <i>x</i>, <i>y</i> auf das <i>n</i>-te Koordinatenpaar der allgemeinen Lage. Bei zentrierten Gittern (<i>c</i>) ist der zweite Block zusätzlich um (½, ½) verschoben.', 'The list gives for each number the operation and its effect on a point: operation (<i>n</i>) takes <i>x</i>, <i>y</i> to the <i>n</i>-th coordinate pair of the general position. For centred lattices (<i>c</i>) the second block is additionally shifted by (½, ½).'),
      COORDINATES,
    ], ids: [] },
  { heading: '#card-positions > h2', help: '{mode}-cards', intro: [
      t('Jede Zeile der Wyckoff-Lagen nennt die Koordinaten äquivalenter Punkte: Die Operationen der Lagesymmetrie lassen den ersten Punkt fest, die übrigen führen ihn auf die anderen Punkte der Zeile; Verschiebungen um die Zellvektoren zählen dabei nicht. In der allgemeinen Lage lässt ihn nur die Identität fest. Bei zentrierten Gittern (<i>c</i>) steht jeder genannte Punkt auch für den um (½, ½) verschobenen.', 'Each row of the Wyckoff positions gives the coordinates of equivalent points: the operations of the site symmetry leave the first point in place, the others take it to the other points of the row; shifts by the cell vectors do not count. In the general position only the identity leaves it in place. For centred lattices (<i>c</i>) each listed point also stands for the one shifted by (½, ½).'),
      t('Die Lagesymmetrie ist orientiert: Die erste Stelle nennt die Drehung, die zweite und dritte die Spiegellinien, deren Normale in der jeweiligen Blickrichtung liegt; ein Punkt heisst „keine“.', 'The site symmetry is oriented: the first position gives the rotation, the second and third the mirror lines whose normal lies along the respective viewing direction; a dot means “none”.'),
      COORDINATES,
      t('„setzen“ legt das Objekt auf eine Lage.', '“set” puts the object on a position.'),
    ], ids: [] },
  { heading: '#sec-basis > summary', help: '{mode}-basis', intro: [
      t('Die Basis: Motive mit eigener Symmetrie an Lagen in der Zelle. Die Einstellungen gelten für das gewählte Motiv (im Entwurf für seine ganze Bahn), ohne Wahl für das nächste neue.', 'The basis: motifs with their own symmetry at positions in the cell. The settings apply to the selected motif (in the design to its whole orbit), without a selection to the next new one.'),
      t('Im Entwurf zeichnet man mit dem Stift Striche: Die Gruppe macht daraus ein Muster, in der Farbe der gewählten Atomsorte; Spiegelbilder haben dieselbe Farbe.', 'In the design you draw strokes with the pen: the group turns them into a pattern, in the colour of the chosen atom type; mirror images have the same colour.'),
    ], ids: ['s-motif', 's-color', 's-angle', 's-mirror', 's-joint', 's-size'] },
  { heading: '#sec-sLattice > summary', help: '{mode}-sLattice', intro: t('Gitter der gegebenen Zelle; in „Gitter und Basis“ ohne Bindung an ein Kristallsystem, im Entwurf innerhalb des Kristallsystems der Gruppe (dort bleibt die Symmetrie erhalten). Die Motive behalten ihre Lage in Bruchkoordinaten und ihre Form; in „Gitter und Basis“ folgt die Symmetrie aus Gitter und Basis zusammen.', 'Lattice of the given cell; in “Lattice and basis” without being tied to a crystal system, in the design within the crystal system of the group (there the symmetry is preserved). The motifs keep their position in fractional coordinates and their shape; in “Lattice and basis” the symmetry follows from lattice and basis together.'), ids: ['s-ba', 's-gamma', 's-metric'] },
];

/** Tooltips of the switches of the panels (phone), by `data-fig`; they have no id (crystallography-common#114). */
export const FIG_TIPS = { a: t('Zelle zeigen: Symmetriegerüst, Struktur bzw. Entwurf.', 'Show the cell: symmetry diagram, structure or design.'), b: t('Muster zeigen.', 'Show the pattern.') };

/** Label in the ⓘ explanation where the text of the element does not fit. */
export const LABELS = {
  's-preset': t('Vorgabe', 'Preset'),
  's-reset': t('Vorgabe wiederherstellen (↺)', 'Restore the preset (↺)'),
  'zoom-a-in': t('Vergrössern (+)', 'Zoom in (+)'),
  'zoom-a-out': t('Verkleinern (−)', 'Zoom out (−)'),
  'zoom-a-fit': t('Ganze Zeichnung zeigen', 'Show the whole drawing'),
  'zoom-b-in': t('Muster vergrössern (+)', 'Zoom into the pattern (+)'),
  'zoom-b-out': t('Muster verkleinern (−)', 'Zoom out of the pattern (−)'),
  'zoom-b-fit': t('Startgrösse', 'Initial size'),
  'explain-back': t('Schritt zurück (◀)', 'Step back (◀)'),
  'explain-forward': t('Schritt weiter (▶)', 'Step forward (▶)'),
  'seg-form': t('Form des Objekts', 'Shape of the object'),
  'obj-x': 'x',
  'obj-y': 'y',
  'lat-ba': 'b/a',
  'lat-gamma': 'γ',
  's-tool-shift': t('Wählen und ziehen (Pfeil)', 'Select and drag (arrow)'),
  's-tool-add': t('Hinzufügen (+)', 'Add (+)'),
  's-tool-draw': t('Zeichnen (Stift)', 'Draw (pen)'),
  's-tool-erase': t('Radieren (Radiergummi)', 'Erase (eraser)'),
  'undo': t('Rückgängig (Pfeil zurück)', 'Undo (arrow back)'),
  's-remove': t('Gewähltes Motiv entfernen (×)', 'Remove the selected motif (×)'),
  'motifs-remove': t('Alle Motive löschen (Papierkorb mit Dreieck)', 'Delete all motifs (bin with triangle)'),
  'strokes-remove': t('Alle Striche löschen (Papierkorb mit Strich)', 'Delete all strokes (bin with stroke)'),
  'tool-snap': t('Einrasten (Magnet)', 'Snap (magnet)'),
  's-color': t('Atomsorte', 'Atom type'),
  's-motif': t('Motiv', 'Motif'),
  'e-picker': t('Ebenengruppe', 'Plane group'),
  's-metric': t('Metrik setzen', 'Set the metric'),
  's-ba': 'b/a',
  's-gamma': 'γ',
};

import { t } from '@symcrys/app-kit/js/language.js';
import type { Walkthrough } from '@symcrys/app-kit/js/walkthrough.js';
import type { Section } from '@symcrys/app-kit/js/help.js';
/**
 * First steps (@symcrys/app-kit js/walkthrough with list: false, shared guide §5.3): per mode a few short steps on
 * the operation, without a guess; the last one opens the experiments. Panels by name, not “left/right” (on the phone
 * they can be switched). At the same time the guides of the help page (src/help-data.ts): showIt = control that their
 * image marks (@symcrys/app-kit tools/help-images).
 */
export const FIRST_STEPS: Walkthrough[] = [
  {
    id: 'firstSteps-group', mode: 'group', title: t('Erste Schritte', 'First steps'),
    steps: [
      { question: t('<b>Ebenengruppe wählen.</b> Das Symmetriegerüst zeigt eine Elementarzelle mit Drehpunkten, Spiegel- und Gleitspiegellinien, das Muster einen Ausschnitt der Ebene.', '<b>Choose a plane group.</b> The symmetry diagram shows one unit cell with rotation points, mirror and glide lines, the pattern a part of the plane.'),
        action: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=group&g=p4gm' }, showIt: '#m-group > summary' },
      { question: t('<b>Objekt ziehen.</b> Alle Bilder folgen. Auf einer Spiegellinie oder einem Drehpunkt rastet es ein: spezielle Lage, weniger Bilder.', '<b>Drag the object.</b> All images follow. On a mirror line or a rotation point it snaps: a special position, fewer images.'),
        action: { text: t('Auf eine Spiegellinie setzen', 'Put it on a mirror line'), hash: '#m=group&g=p4gm&x=0.15&y=0.65' }, showIt: '#image-a' },
      { question: t('<b>Erklären lassen.</b> Über dem Gerüst unter „Erklärung“ „Schritt für Schritt“ wählen: Die Operationen wirken einzeln auf das Objekt, die Leiste auf der Zeichnung schaltet weiter.', '<b>Have it explained.</b> Above the diagram, under “Explanation”, choose “Step by step”: the operations act on the object one at a time, and the bar on the drawing steps on.'),
        action: { text: t('Schritt für Schritt', 'Step by step'), hash: '#m=group&g=p4gm&step=2' }, showIt: '#explain-step' },
      { question: t('<b>Lernen.</b> Im Bereich „Lernen“ hat jede Einheit Lesetext und Fragen, viele auch kleine Versuche, etwa zu Gleitspiegellinien, Drehpunkten, Lagen und zur asymmetrischen Einheit: erst vermuten, dann ausprobieren.', '<b>Learn.</b> In “Learn” each unit has a text and questions, many also small experiments, e.g. on glide lines, rotation points, positions and the asymmetric unit: guess first, then try.'),
        action: { text: t('„Lernen“ öffnen', 'Open “Learn”'), act: 'learn' }, showIt: '#areas' },
    ],
  },
  {
    id: 'firstSteps-structure', mode: 'structure', title: t('Erste Schritte', 'First steps'),
    steps: [
      { question: t('<b>Struktur ansehen.</b> Gitter und Basis: zwei Dreiecke in einer rechteckigen Zelle. Die App bestimmt daraus die Ebenengruppe, hier <i>pm</i> (siehe Kenndaten), und zeichnet konventionelle Zelle und Symmetrieelemente ein.', '<b>Look at a structure.</b> Lattice and basis: two triangles in a rectangular cell. From this the app determines the plane group, here <i>pm</i> (see the key data), and draws the conventional cell and the symmetry elements.'),
        action: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=structure&p=triangle1' }, showIt: '#s-preset' },
      { question: t('<b>Selbst bauen.</b> Mit „Hinzufügen“ unter den Zeichnungen neue Motive setzen, mit „Wählen“ verschieben; unter „Gitter“ Achsenverhältnis und Winkel ändern. Die App bestimmt die Symmetrie jedes Mal neu.', '<b>Build your own.</b> Place new motifs with “Add” below the drawings, move them with “Select”; change axis ratio and angle under “Lattice”. The app determines the symmetry anew each time.'),
        action: { text: t('„Hinzufügen“ wählen', 'Choose “Add”'), act: 'add' }, showIt: '#s-tool-add' },
      { question: t('<b>Lernen.</b> Im Bereich „Lernen“ gibt es in den Einheiten kleine Versuche, etwa zu Gitterpunkten, entfernten Motiven, Mauerwerk und Farbe. Erst vermuten, dann ausprobieren.', '<b>Learn.</b> In “Learn” the units have small experiments, e.g. on lattice points, removed motifs, brickwork and colour. Guess first, then try.'),
        action: { text: t('„Lernen“ öffnen', 'Open “Learn”'), act: 'learn' }, showIt: '#areas' },
    ],
  },
  {
    id: 'firstSteps-design', mode: 'design', title: t('Erste Schritte', 'First steps'),
    steps: [
      { question: t('<b>Ebenengruppe wählen.</b> Gruppe und Zelle bleiben im Entwurf fest; die App bestimmt nichts, sie wendet die Operationen der gewählten Gruppe an.', '<b>Choose a plane group.</b> Group and cell stay fixed in the design; the app determines nothing, it applies the operations of the chosen group.'),
        action: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=design&g=p4gm' }, showIt: '#m-design-group > summary' },
      { question: t('<b>Motiv setzen.</b> Mit „Hinzufügen“ unter den Zeichnungen ein Motiv setzen, mit „Wählen“ verschieben; es erscheint mit allen Operationen der Gruppe. Unter „Basis“ lässt es sich drehen, spiegeln und färben.', '<b>Place a motif.</b> Place a motif with “Add” below the drawings, move it with “Select”; it appears with all operations of the group. Under “Basis” it can be rotated, mirrored and coloured.'),
        action: { text: t('„Hinzufügen“ wählen', 'Choose “Add”'), act: 'add' }, showIt: '#s-tool-add' },
      { question: t('<b>Lernen.</b> Im Bereich „Lernen“ gibt es in den Einheiten kleine Versuche, etwa zu Motiven auf Drehpunkten und zu derselben Anordnung in verschiedenen Gruppen. Erst vermuten, dann ausprobieren.', '<b>Learn.</b> In “Learn” the units have small experiments, e.g. on motifs on rotation points and on the same arrangement in different groups. Guess first, then try.'),
        action: { text: t('„Lernen“ öffnen', 'Open “Learn”'), act: 'learn' }, showIt: '#areas' },
    ],
  },
];

/**
 * Learning experiments in the section “Experiments” (@symcrys/app-kit js/walkthrough, shared guide §5.3): first
 * guess, then the action (link address), then observation and explanation. Per mode 8 to 12 entries together with the
 * generated ones (src/experiments.ts), in “Design a pattern” about 6; each addresses a misconception that appears in
 * the course material (#109, #108). chapter: chapter of the notes in which the experiment mainly gives practice; per
 * mode the entries are in the order of the chapters (shared guide §5.3). tests/walkthrough.test.ts checks addresses,
 * anchors and the content (order of rotation, group, position of the elements) against the app.
 */
export const WALKTHROUGHS: Walkthrough[] = [
  // ------------------------------------------------------------------ mode “Plane groups”
  {
    id: 'proportional', mode: 'group', chapter: 1, title: t('Anteilig zählen', 'Counting fractions'),
    steps: [
      {
        question: t('In <i>p</i>4<i>mm</i> kommt das Fähnchen auf die Spiegellinie entlang einer Zellkante, bei (⅕, 0). Im Symmetriegerüst liegt es dann an 8 Stellen, an jeder der vier Kanten zweimal. Wie viele dieser Fähnchen gehören zur Zelle?', 'In <i>p</i>4<i>mm</i> the flag is put on the mirror line along a cell edge, at (⅕, 0). In the symmetry diagram it then lies at 8 places, twice on each of the four edges. How many of these flags belong to the cell?'),
        guess: ['8', '4', '2'], correct: 1,
        action: { text: t('Fähnchen auf die Kante setzen', 'Put the flag on the edge'), hash: '#m=group&g=p4mm&x=1/5&y=0' },
        observation: t('Fähnchen an 8 Stellen auf den Kanten, an jeder liegen das Fähnchen und sein Spiegelbild übereinander. Die Kenndaten nennen die Lage 4<i>d</i>: 4 Stellen je Zelle.', 'Flags at 8 places on the edges; at each, the flag and its mirror image lie on top of each other. The key data name the position 4<i>d</i>: 4 places per cell.'),
        explanation: t('Ein Fähnchen auf einer Kante gehört zu den beiden Zellen, die dort aneinanderstossen, und zählt zur Hälfte: 8 · ½ = 4. Die Fähnchen auf gegenüberliegenden Kanten gehen durch eine Gittertranslation auseinander hervor.', 'A flag on an edge belongs to the two cells that meet there and counts half: 8 · ½ = 4. The flags on opposite edges are related by a lattice translation.'),
        notes: 'unitCell',
      },
      {
        question: t('Nun kommt das Fähnchen auf den 4-zähligen Drehpunkt in der Ecke der Zelle, bei (0, 0). Es liegt dann an allen vier Ecken. Wie viele Fähnchen gehören in diesem Fall zur Zelle?', 'Now the flag is put on the 4-fold rotation point in the corner of the cell, at (0, 0). It then lies at all four corners. How many flags belong to the cell in this case?'),
        guess: ['4', '1'], correct: 1,
        start: '#m=group&g=p4mm&x=1/5&y=0', compare: [t('auf der Kante', 'On the edge'), t('in der Ecke', 'In the corner')],
        action: { text: t('Fähnchen in die Ecke setzen', 'Put the flag in the corner'), hash: '#m=group&g=p4mm&x=0&y=0' },
        observation: t('Fähnchen liegen an den 4 Ecken. Die Kenndaten nennen die Lage 1<i>a</i>: eine Stelle je Zelle.', 'Flags lie at the 4 corners. The key data name the position 1<i>a</i>: one place per cell.'),
        explanation: t('An einer Ecke treffen sich vier Zellen. In einer quadratischen Zelle zählt jede Ecke ¼: 4 · ¼ = 1.', 'Four cells meet at a corner. In a square cell each corner counts ¼: 4 · ¼ = 1.'),
        notes: 'unitCell',
      },
      {
        question: t('Zum Schluss eine Zelle, die nicht rechtwinklig ist: In <i>p</i>6<i>mm</i> ist sie eine Raute mit zwei spitzen Ecken (60°) und zwei stumpfen (120°).', 'Finally a cell that is not rectangular: in <i>p</i>6<i>mm</i> it is a rhombus with two acute corners (60°) and two obtuse ones (120°).'),
        action: { text: t('<i>p</i>6<i>mm</i>, Fähnchen in die Ecke setzen', '<i>p</i>6<i>mm</i>, put the flag in the corner'), hash: '#m=group&g=p6mm&x=0&y=0' },
        observation: t('Fähnchen liegen an den 4 Ecken; die Kenndaten nennen wieder die Lage 1<i>a</i>: eine Stelle je Zelle.', 'Flags lie at the 4 corners; the key data again name the position 1<i>a</i>: one place per cell.'),
        explanation: t('Auch hier treffen sich an jeder Ecke vier Zellen, aber mit verschiedenen Winkeln. Jede erhält den Anteil ihres Winkels an 360°: ⅙ an einer spitzen, ⅓ an einer stumpfen Ecke, zusammen 2 · ⅙ + 2 · ⅓ = 1.', 'Here too four cells meet at every corner, but with different angles. Each gets the share of its angle in 360°: ⅙ at an acute, ⅓ at an obtuse corner, together 2 · ⅙ + 2 · ⅓ = 1.'),
        notes: 'unitCell',
      },
    ],
  },
  {
    id: 'glide-reflection', mode: 'group', chapter: 4, title: t('Wohin führt eine Gleitspiegelung?', 'Where does a glide reflection lead?'),
    steps: [
      {
        question: t('In <i>pg</i> liegt ein Fähnchen nahe der Gleitspiegellinie bei <i>x</i> = ½. Wo liegt sein Bild unter der Gleitspiegelung an dieser Linie?', 'In <i>pg</i> a flag lies near the glide line at <i>x</i> = ½. Where is its image under the glide reflection in this line?'),
        guess: [t('genau gegenüber, auf gleicher Höhe', 'directly opposite, at the same height'), t('gegenüber, um eine halbe Gitterperiode entlang der Linie verschoben', 'opposite, shifted by half a lattice period along the line'), t('auf derselben Seite, nur entlang der Linie verschoben', 'on the same side, only shifted along the line')], correct: 1,
        action: { text: t('Fähnchen nahe an die Linie setzen', 'Put the flag close to the line'), hash: '#m=group&g=pg&x=2/5&y=1/4' },
        observation: t('Das Bild bei (⅗, ¾) liegt jenseits der gestrichelten Linie, ist ein Spiegelbild (andere Farbe) und um <i>b</i>/2 entlang der Linie verschoben. Genau gegenüber liegt kein Fähnchen.', 'The image at (⅗, ¾) lies beyond the dashed line, is a mirror image (different colour) and shifted by <i>b</i>/2 along the line. No flag lies directly opposite.'),
        explanation: t('Eine Gleitspiegelung spiegelt und verschiebt um die halbe Gitterperiode entlang der Linie. Erst zweimal ausgeführt ergibt sie eine Translation des Gitters. Wer sie für eine Spiegelung hält, sucht das Bild an der falschen Stelle.', 'A glide reflection reflects and shifts by half the lattice period along the line. Only when performed twice does it give a translation of the lattice. If you take it for a reflection, you look for the image in the wrong place.'),
        notes: 'glide',
      },
    ],
  },
  {
    id: 'two-mirror', mode: 'group', chapter: 4, title: t('Zwei Spiegelungen nacheinander', 'Two reflections in a row'),
    steps: [
      {
        question: t('In <i>pm</i> laufen parallele Spiegellinien bei <i>x</i> = 0 und <i>x</i> = ½. Was ergibt die Spiegelung an der einen, gefolgt von der Spiegelung an der anderen?', 'In <i>pm</i> parallel mirror lines run at <i>x</i> = 0 and <i>x</i> = ½. What is the result of reflecting in one and then in the other?'),
        guess: [t('die Identität: Zweimal spiegeln hebt sich auf', 'the identity: reflecting twice cancels out'), t('eine Translation um <i>a</i>, doppelt so weit wie der Abstand der Linien', 'a translation by <i>a</i>, twice the distance between the lines'), t('eine Drehung um 180°', 'a rotation by 180°')], correct: 1,
        start: '#m=group&g=pm', compare: [t('ohne Herkunft', 'Diagram only'), t('mit Herkunft', 'Origin of the line')],
        action: { text: t('Herkunft der Spiegellinie bei <i>x</i> = ½ zeigen', 'Show the origin of the mirror line at <i>x</i> = ½'), hash: '#m=group&g=pm&derivation=1&explain=m;1/2,0;0,1' },
        observation: t('Die App zeigt: Die Spiegelung an <i>x</i> = ½ ist die Spiegelung an <i>x</i> = 0, gefolgt von der Translation um <i>a</i>.', 'The app shows: the reflection at <i>x</i> = ½ is the reflection at <i>x</i> = 0, followed by the translation by <i>a</i>.'),
        explanation: t('Daraus folgt: Spiegelt man zuerst an <i>x</i> = 0 und dann an <i>x</i> = ½, heben sich die beiden Spiegelungen an <i>x</i> = 0 auf, und es bleibt die Translation um <i>a</i>, doppelt so weit wie der Abstand der Linien. Nur zweimal an derselben Linie gespiegelt ergibt die Identität. Parallele Spiegellinien folgen deshalb im Abstand der halben kürzesten Translation senkrecht zu ihnen aufeinander, nicht erst im Abstand der ganzen.', 'It follows: if you reflect first at <i>x</i> = 0 and then at <i>x</i> = ½, the two reflections at <i>x</i> = 0 cancel, and the translation by <i>a</i> remains, twice the distance between the lines. Only reflecting twice in the same line gives the identity. Parallel mirror lines therefore follow one another at half the shortest translation perpendicular to them, not only at the whole one.'),
        notes: 'composition',
      },
    ],
  },
  {
    id: 'rotationPoints-p6', mode: 'group', chapter: 4, title: t('Drehpunkte verschiedener Zähligkeit', 'Rotation points of different order'),
    steps: [
      {
        question: t('In <i>p</i>6 liegen auf den Ecken der Zelle 6-zählige Drehpunkte. Welche Zähligkeit hat der Drehpunkt bei (⅔, ⅓) im Innern der Zelle?', 'In <i>p</i>6 there are 6-fold rotation points at the corners of the cell. What is the order of the rotation point at (⅔, ⅓) inside the cell?'),
        guess: ['6', '3', '2'], correct: 1,
        action: { text: t('Herkunft des Drehpunkts zeigen', 'Show the origin of the rotation point'), hash: '#m=group&g=p6&derivation=1&explain=3;2/3,1/3' },
        observation: t('Er ist 3-zählig. Die App zeigt, woher er kommt: Drehung um 120° um den Ursprung, gefolgt von der Translation um <i>a</i>.', 'It is 3-fold. The app shows where it comes from: a rotation by 120° about the origin, followed by the translation by <i>a</i>.'),
        explanation: t('Eine Drehung und eine Translation ergeben eine Drehung um denselben Winkel um einen verschobenen Punkt. Aus den Drehungen um 120° und 180° um den 6-zähligen Drehpunkt entstehen so Drehpunkte kleinerer Zähligkeit, wo keiner hineingesteckt wurde.', 'A rotation and a translation give a rotation by the same angle about a shifted point. So the rotations by 120° and 180° about the 6-fold rotation point produce rotation points of lower order where none was put in.'),
        notes: 'composition',
      },
      {
        question: t('Und der Drehpunkt in der Mitte der Zellkante bei (½, 0)?', 'And the rotation point in the middle of the cell edge at (½, 0)?'),
        guess: ['6', '3', '2'], correct: 2,
        action: { text: t('Herkunft des Drehpunkts zeigen', 'Show the origin of the rotation point'), hash: '#m=group&g=p6&derivation=1&explain=2;1/2,0' },
        observation: t('Er ist 2-zählig: Drehung um 180° um den Ursprung, gefolgt von der Translation um <i>a</i>. Er liegt in der Mitte der Translation.', 'It is 2-fold: a rotation by 180° about the origin, followed by the translation by <i>a</i>. It lies in the middle of the translation.'),
        explanation: t('Eine Elementarzelle von <i>p</i>6 enthält deshalb drei Sorten Drehpunkte: 6-zählige auf den Ecken, 3-zählige in den Mitten der beiden gleichseitigen Dreiecke der Zelle, bei (⅓, ⅔) und (⅔, ⅓), 2-zählige auf den Kantenmitten und in der Zellmitte.', 'A unit cell of <i>p</i>6 therefore contains three kinds of rotation points: 6-fold at the corners, 3-fold at the centres of the two equilateral triangles of the cell, at (⅓, ⅔) and (⅔, ⅓), and 2-fold at the edge midpoints and the cell centre.'),
        notes: 'composition',
      },
    ],
  },
  {
    id: 'pointGroup', mode: 'group', chapter: 5, title: t('Punktgruppe einer Ebenengruppe', 'Point group of a plane group'),
    steps: [
      {
        question: t('<i>pg</i> hat keine einzige Spiegellinie, nur Gleitspiegellinien. Welche Punktgruppe hat <i>pg</i>?', '<i>pg</i> has not a single mirror line, only glide lines. What is the point group of <i>pg</i>?'),
        guess: [t('1, weil es keine Spiegellinie gibt', '1, because there is no mirror line'), '<i>m</i>', '<i>g</i>'], correct: 1,
        action: { text: t('<i>pg</i> zeigen', 'Show <i>pg</i>'), hash: '#m=group&g=pg' },
        observation: t('Die Kenndaten nennen die Punktgruppe <i>m</i>.', 'The key data name the point group <i>m</i>.'),
        explanation: t('Die Punktgruppe enthält die Operationen ohne ihre Verschiebungen. Ohne die Verschiebung um <i>b</i>/2 wird aus der Gleitspiegelung eine Spiegelung. Für die Punktgruppe zählt nur die Richtung eines Elements, nicht seine Lage und nicht die Gleitkomponente; ein Symbol <i>g</i> gibt es in Punktgruppen deshalb nicht.', 'The point group contains the operations without their shifts. Without the shift by <i>b</i>/2 the glide reflection becomes a reflection. For the point group only the direction of an element counts, not its position and not the glide component; hence there is no symbol <i>g</i> in point groups.'),
        notes: 'pointGroup-system',
      },
      {
        question: t('Und die Punktgruppe von <i>p</i>4<i>gm</i>?', 'And the point group of <i>p</i>4<i>gm</i>?'),
        guess: [t('4<i>mm</i>', '4<i>mm</i>'), '4', '4<i>m</i>'], correct: 0,
        action: { text: t('<i>p</i>4<i>gm</i> zeigen', 'Show <i>p</i>4<i>gm</i>'), hash: '#m=group&g=p4gm' },
        observation: t('Die Kenndaten nennen 4<i>mm</i>.', 'The key data name 4<i>mm</i>.'),
        explanation: t('Aus dem Symbol: Zellbuchstaben weglassen und jedes <i>g</i> durch <i>m</i> ersetzen. Eine Punktgruppe 4<i>m</i> gibt es nicht: Eine Drehung um 90° und eine Spiegelung ergeben zusammen eine Spiegelung an einer Linie unter 45° zur ersten; es gibt also immer zwei Sorten Spiegellinien.', 'From the symbol: drop the cell letter and replace every <i>g</i> by <i>m</i>. There is no point group 4<i>m</i>: a rotation by 90° and a reflection together give a reflection in a line at 45° to the first; so there are always two kinds of mirror lines.'),
        notes: 'pointGroup-system',
      },
    ],
  },
  {
    id: 'p3m1-p31m', mode: 'group', chapter: 5, title: t('<i>p</i>3<i>m</i>1 oder <i>p</i>31<i>m</i>', '<i>p</i>3<i>m</i>1 or <i>p</i>31<i>m</i>'),
    steps: [
      {
        question: t('<i>p</i>31<i>m</i> hat 3-zählige Drehpunkte und Spiegellinien. Liegen alle 3-zähligen Drehpunkte auf Spiegellinien?', '<i>p</i>31<i>m</i> has 3-fold rotation points and mirror lines. Do all 3-fold rotation points lie on mirror lines?'),
        guess: [t('Ja, alle', 'Yes, all of them'), t('Nein, nur ein Teil', 'No, only some')], correct: 1,
        action: { text: t('<i>p</i>31<i>m</i> zeigen', 'Show <i>p</i>31<i>m</i>'), hash: '#m=group&g=p31m' },
        observation: t('Nur die Drehpunkte auf den Ecken liegen auf Spiegellinien. Die beiden im Innern der Zelle, bei (⅓, ⅔) und (⅔, ⅓), liegen auf keiner.', 'Only the rotation points at the corners lie on mirror lines. The two inside the cell, at (⅓, ⅔) and (⅔, ⅓), lie on none.'),
        explanation: t('Die Spiegellinien von <i>p</i>31<i>m</i> laufen entlang der Zellkanten und der kurzen Diagonalen; die Drehpunkte im Innern liegen zwischen ihnen.', 'The mirror lines of <i>p</i>31<i>m</i> run along the cell edges and the short diagonals; the rotation points inside lie between them.'),
        notes: 'symbol',
      },
      {
        question: t('Und in <i>p</i>3<i>m</i>1?', 'And in <i>p</i>3<i>m</i>1?'),
        guess: [t('Ja, alle', 'Yes, all of them'), t('Nein, nur ein Teil', 'No, only some')], correct: 0,
        start: '#m=group&g=p31m', compare: ['<i>p</i>31<i>m</i>', '<i>p</i>3<i>m</i>1'],
        action: { text: t('<i>p</i>3<i>m</i>1 zeigen', 'Show <i>p</i>3<i>m</i>1'), hash: '#m=group&g=p3m1' },
        observation: t('Alle drei Sorten von 3-zähligen Drehpunkten liegen auf Schnittpunkten von Spiegellinien.', 'All three kinds of 3-fold rotation points lie on intersections of mirror lines.'),
        explanation: t('Daran unterscheidet man die beiden Gruppen, auch im Flussdiagramm zur Bestimmung der Ebenengruppe mit der Leitfrage „Gibt es einen Drehpunkt, der auf keiner Spiegellinie liegt?“ Im Symbol zeigt es die Stelle des <i>m</i>: Die Spiegellinien von <i>p</i>3<i>m</i>1 stehen senkrecht auf den Zellkanten, die von <i>p</i>31<i>m</i> laufen entlang.', 'This tells the two groups apart, also in the flow chart for determining the plane group, with the guiding question “Is there a rotation point that lies on no mirror line?” In the symbol it shows in the position of the <i>m</i>: the mirror lines of <i>p</i>3<i>m</i>1 are perpendicular to the cell edges, those of <i>p</i>31<i>m</i> run along them.'),
        notes: 'guidingQuestions',
      },
    ],
  },
  {
    id: 'mirror-or-glide', mode: 'group', chapter: 5, title: t('Spiegellinie oder Gleitspiegellinie', 'Mirror line or glide line'),
    steps: [
      {
        question: t('In <i>p</i>4<i>gm</i> gehen durch jeden 4-zähligen Drehpunkt zwei diagonale Linien. Sind es Spiegellinien?', 'In <i>p</i>4<i>gm</i> two diagonal lines pass through every 4-fold rotation point. Are they mirror lines?'),
        guess: [t('Ja, Spiegellinien', 'Yes, mirror lines'), t('Nein, Gleitspiegellinien', 'No, glide lines')], correct: 1,
        action: { text: t('<i>p</i>4<i>gm</i> zeigen', 'Show <i>p</i>4<i>gm</i>'), hash: '#m=group&g=p4gm' },
        observation: t('Gleitspiegellinien (gestrichelt). Die Spiegellinien (durchgezogen) gehen nur durch die 2-zähligen Drehpunkte.', 'Glide lines (dashed). The mirror lines (solid) pass only through the 2-fold rotation points.'),
        explanation: t('Darin unterscheidet sich <i>p</i>4<i>gm</i> von <i>p</i>4<i>mm</i>, wo durch jeden 4-zähligen Drehpunkt Spiegellinien gehen.', 'This is how <i>p</i>4<i>gm</i> differs from <i>p</i>4<i>mm</i>, where mirror lines pass through every 4-fold rotation point.'),
        notes: 'symbol',
      },
    ],
  },
  {
    id: 'pos', mode: 'group', chapter: 6, title: t('Allgemeine und spezielle Lage', 'General and special position'),
    steps: [
      {
        question: t('In <i>p</i>4<i>mm</i> liegen die Bilder eines Objekts in allgemeiner Lage an 8 Stellen je Elementarzelle. An wie vielen Stellen liegen sie, wenn das Objekt auf einer Spiegellinie liegt?', 'In <i>p</i>4<i>mm</i> the images of an object at a general position lie at 8 places per unit cell. At how many places do they lie if the object is on a mirror line?'),
        guess: [t('an 8', 'at 8'), t('an 4', 'at 4'), t('an 2', 'at 2')], correct: 1,
        start: '#m=group&g=p4mm&x=3/10&y=1/8', compare: [t('allgemeine Lage', 'General position'), t('auf der Spiegellinie', 'On the mirror line')],
        action: { text: t('Objekt auf eine Spiegellinie setzen', 'Put the object on a mirror line'), hash: '#m=group&g=p4mm&x=1/5&y=1/5' },
        observation: t('An 4 Stellen, alle auf den diagonalen Spiegellinien: An jeder liegen das Fähnchen und sein Spiegelbild übereinander.', 'At 4 places, all on the diagonal mirror lines: at each the flag and its mirror image lie on top of each other.'),
        explanation: t('Die Spiegelung hält das Objekt fest, seine Lagesymmetrie ist <i>m</i>. Zähligkeit mal Ordnung der Lagesymmetrie ergibt die 8 Operationen je Zelle: 4 · 2 = 8.', 'The reflection leaves the object in place, its site symmetry is <i>m</i>. Multiplicity times order of the site symmetry gives the 8 operations per cell: 4 · 2 = 8.'),
        notes: 'general-special',
      },
      {
        question: t('Und wenn das Objekt auf dem 4-zähligen Drehpunkt in der Mitte der Zelle liegt, durch den vier Spiegellinien gehen?', 'And if the object lies on the 4-fold rotation point in the middle of the cell, through which four mirror lines pass?'),
        guess: [t('an 4', 'at 4'), t('an 2', 'at 2'), t('an einer', 'at one')], correct: 2,
        start: '#m=group&g=p4mm&x=3/10&y=1/8', compare: [t('allgemeine Lage', 'General position'), t('auf dem Drehpunkt', 'On the rotation point')],
        action: { text: t('Objekt auf den Drehpunkt setzen', 'Put the object on the rotation point'), hash: '#m=group&g=p4mm&x=1/2&y=1/2' },
        observation: t('An einer Stelle: Alle 8 Bilder liegen übereinander, denn alle 8 Operationen halten das Objekt fest.', 'At one place: all 8 images lie on top of each other, since all 8 operations leave the object in place.'),
        explanation: t('Lagesymmetrie 4<i>mm</i> mit 8 Operationen, also 8 / 8 = 1.', 'Site symmetry 4<i>mm</i> with 8 operations, so 8 / 8 = 1.'),
        notes: 'wyckoff',
      },
    ],
  },
  {
    id: 'au', mode: 'group', chapter: 6, title: t('Asymmetrische Einheit', 'Asymmetric unit'),
    steps: [
      {
        question: t('Welcher Teil der Elementarzelle von <i>p</i>4<i>mm</i> genügt, damit die Operationen der Gruppe daraus das ganze Muster erzeugen?', 'What part of the unit cell of <i>p</i>4<i>mm</i> is enough for the operations of the group to generate the whole pattern from it?'),
        guess: [t('ein Viertel', 'a quarter'), t('ein Achtel', 'an eighth'), t('ein Sechzehntel', 'a sixteenth')], correct: 1,
        action: { text: t('Asymmetrische Einheit einblenden', 'Show the asymmetric unit'), hash: '#m=group&g=p4mm&au=1' },
        observation: t('Ein Achtel der Zelle, ein Dreieck.', 'One eighth of the cell, a triangle.'),
        explanation: t('Die Gruppe hat 8 Operationen je Zelle; ihre Bilder der asymmetrischen Einheit füllen die Zelle ohne Lücken und Überlappungen.', 'The group has 8 operations per cell; their images of the asymmetric unit fill the cell without gaps or overlaps.'),
        notes: 'asymmetric-unit',
      },
      {
        question: t('Die Punktgruppe von <i>c</i>2<i>mm</i> hat nur 4 Operationen. Welcher Teil der konventionellen, zentrierten Zelle ist die asymmetrische Einheit?', 'The point group of <i>c</i>2<i>mm</i> has only 4 operations. What part of the conventional, centred cell is the asymmetric unit?'),
        guess: [t('ein Viertel', 'a quarter'), t('ein Achtel', 'an eighth')], correct: 1,
        action: { text: t('<i>c</i>2<i>mm</i> zeigen', 'Show <i>c</i>2<i>mm</i>'), hash: '#m=group&g=c2mm&au=1' },
        observation: t('Ein Achtel der konventionellen Zelle.', 'One eighth of the conventional cell.'),
        explanation: t('Die Zentrierung verdoppelt die Operationen je Zelle: 4 · 2 = 8.', 'Centring doubles the operations per cell: 4 · 2 = 8.'),
        notes: 'centred',
      },
    ],
  },
  // ------------------------------------------------------------------ mode “Lattice and basis”
  {
    id: 'latticePoints', mode: 'structure', chapter: 1, title: t('Gitterpunkte in der Zelle zählen', 'Counting the lattice points in the cell'),
    steps: [
      {
        question: t('Im rechteckig zentrierten Gitter liegt ein Gitterpunkt auf jeder Ecke der konventionellen Zelle und einer in ihrer Mitte. Wie viele Gitterpunkte gehören zur Zelle?', 'In the centred rectangular lattice there is a lattice point at every corner of the conventional cell and one at its centre. How many lattice points belong to the cell?'),
        guess: ['1', '2', '5'], correct: 1,
        action: { text: t('Zentriertes Gitter laden', 'Load the centred lattice'), hash: '#m=structure&p=centred&sel=0&sbonds=0' },
        observation: t('Auf und in der Zelle liegen fünf Punkte: vier auf den Ecken, einer in der Mitte. Die Kenndaten nennen 2 Gitterpunkte in der Zelle.', 'Five points lie on and in the cell: four at the corners, one in the middle. The key data name 2 lattice points in the cell.'),
        explanation: t('Ein Punkt auf einer Ecke gehört zu vier Zellen und zählt zu einem Viertel, einer im Innern ganz: 4 · ¼ + 1 = 2. Die zentrierte Zelle ist deshalb doppelt so gross wie eine primitive.', 'A point at a corner belongs to four cells and counts a quarter, one inside counts fully: 4 · ¼ + 1 = 2. The centred cell is therefore twice as large as a primitive one.'),
        notes: 'unitCell',
      },
    ],
  },
  {
    id: 'graphene', mode: 'structure', chapter: 1, title: t('Atome und Gitterpunkte', 'Atoms and lattice points'),
    steps: [
      {
        question: t('Graphen besteht nur aus Kohlenstoffatomen. Liegt auf jedem Atom ein Gitterpunkt?', 'Graphene consists only of carbon atoms. Is there a lattice point on every atom?'),
        guess: [t('Ja', 'Yes'), t('Nein, die Zelle enthält zwei Atome', 'No, the cell contains two atoms')], correct: 1,
        action: { text: t('Graphen laden', 'Load graphene'), hash: '#m=structure&p=graphene' },
        observation: t('Die Zelle enthält zwei Atome. Die Ebenengruppe ist <i>p</i>6<i>mm</i>.', 'The cell contains two atoms. The plane group is <i>p</i>6<i>mm</i>.'),
        explanation: t('Die Wabe ist kein Gitter: Die Verschiebung von einem Atom zu seinem Nachbarn bildet die Struktur nicht auf sich ab. Hexagonales Gitter mit zwei Atomen in der Basis.', 'The honeycomb is not a lattice: the shift from one atom to its neighbour does not map the structure onto itself. Hexagonal lattice with two atoms in the basis.'),
        notes: 'basis',
      },
    ],
  },
  {
    id: 'centring', mode: 'structure', chapter: 1, title: t('Gleiche Atome, zentrierte Zelle', 'Equal atoms, centred cell'),
    steps: [
      {
        question: t('Zwei Dreiecke verschiedener Farbe in einer rechteckigen Zelle. Welche Symmetrie bestimmt die App?', 'Two triangles of different colour in a rectangular cell. Which symmetry does the app determine?'),
        guess: [t('nur Spiegellinien (<i>pm</i>)', 'only mirror lines (<i>pm</i>)'), t('Spiegellinien und Drehpunkte (<i>p</i>2<i>mm</i>)', 'mirror lines and rotation points (<i>p</i>2<i>mm</i>)')], correct: 0,
        action: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=structure&p=triangle1' },
        observation: t('<i>pm</i>: Spiegellinien, keine Drehpunkte.', '<i>pm</i>: mirror lines, no rotation points.'),
        explanation: t('Die Dreiecke sind spiegelsymmetrisch, aber nicht punktsymmetrisch; deshalb entstehen keine 2-zähligen Drehpunkte.', 'The triangles are mirror symmetric but not point symmetric; so no 2-fold rotation points arise.'),
        notes: 'basis-lattice',
      },
      {
        question: t('Das Dreieck in der Mitte bekommt die Farbe des Eckdreiecks. Was geschieht?', 'The triangle in the middle is given the colour of the corner triangle. What happens?'),
        guess: [t('Nichts, es bleibt <i>pm</i>', 'Nothing, it stays <i>pm</i>'), t('Die Zelle wird zentriert (<i>cm</i>)', 'The cell becomes centred (<i>cm</i>)'), t('Es entstehen Drehpunkte', 'Rotation points appear')], correct: 1,
        start: '#m=structure&p=triangle1', compare: [t('zwei Farben', 'Two colours'), t('eine Farbe', 'One colour')],
        action: { text: t('Farbe angleichen', 'Match the colour'), hash: '#m=structure&p=triangle2' },
        observation: t('<i>cm</i>: Die konventionelle Zelle ist zentriert, zwischen den Spiegellinien liegen Gleitspiegellinien.', '<i>cm</i>: the conventional cell is centred, glide lines lie between the mirror lines.'),
        explanation: t('Das mittlere Dreieck ist jetzt eine verschobene Kopie des Eckdreiecks: eine zusätzliche Translation um (½, ½).', 'The middle triangle is now a shifted copy of the corner triangle: an additional translation by (½, ½).'),
        notes: 'centred',
      },
    ],
  },
  {
    id: 'lower', mode: 'structure', chapter: 3, title: t('Motive entfernen', 'Removing motifs'),
    steps: [
      {
        question: t('Vier Fähnchen je Zelle, um die Zellmitte jeweils um 90° gedreht. Welche Ebenengruppe hat das Muster?', 'Four flags per cell, each rotated by 90° about the cell centre. Which plane group does the pattern have?'),
        guess: ['<i>p</i>4', t('<i>p</i>4<i>mm</i>', '<i>p</i>4<i>mm</i>'), '<i>p</i>2'], correct: 0,
        action: { text: t('Muster laden', 'Load the pattern'), hash: '#m=structure&p=square&ba=1&gamma=90&basis=flag,0,3/10,1/5,0;flag,0,4/5,3/10,270;flag,0,7/10,4/5,180;flag,0,1/5,7/10,90&sau=1' },
        observation: t('<i>p</i>4: 4-zählige Drehpunkte in der Zellmitte und auf den Ecken, 2-zählige auf den Kantenmitten, keine Spiegellinien. Die asymmetrische Einheit ist ein Viertel der Zelle.', '<i>p</i>4: 4-fold rotation points at the cell centre and at the corners, 2-fold ones at the edge midpoints, no mirror lines. The asymmetric unit is a quarter of the cell.'),
        explanation: t('Fähnchen haben keine eigene Symmetrie; Spiegellinien gibt es deshalb nur, wenn auch Spiegelbilder vorkommen. Hier sind alle Fähnchen nur gedreht.', 'Flags have no symmetry of their own; so there are mirror lines only if mirror images also occur. Here all flags are only rotated.'),
        notes: 'lattice-and-motif',
      },
      {
        question: t('Nun entfernt man die beiden Fähnchen, deren Stange waagrecht liegt. Was bleibt von der Symmetrie?', 'Now the two flags whose pole is horizontal are removed. What remains of the symmetry?'),
        guess: [t('<i>p</i>4 bleibt', '<i>p</i>4 remains'), t('2-zählige Drehpunkte (<i>p</i>2)', '2-fold rotation points (<i>p</i>2)'), t('nur Translationen (<i>p</i>1)', 'only translations (<i>p</i>1)')], correct: 1,
        start: '#m=structure&p=square&ba=1&gamma=90&basis=flag,0,3/10,1/5,0;flag,0,4/5,3/10,270;flag,0,7/10,4/5,180;flag,0,1/5,7/10,90&sau=1', compare: [t('vier Fähnchen', 'Four flags'), t('zwei', 'Two')],
        action: { text: t('Zwei Fähnchen entfernen', 'Remove two flags'), hash: '#m=structure&p=square&ba=1&gamma=90&basis=flag,0,3/10,1/5,0;flag,0,7/10,4/5,180&sau=1' },
        observation: t('<i>p</i>2: Die 4-zähligen Drehpunkte sind nur noch 2-zählig. Die Zelle bleibt gleich gross, die asymmetrische Einheit wird doppelt so gross, die halbe Zelle.', '<i>p</i>2: the 4-fold rotation points are now only 2-fold. The cell stays the same size, the asymmetric unit becomes twice as large, half the cell.'),
        explanation: t('Die beiden verbleibenden Fähnchen gehen durch eine Drehung um 180° um die Zellmitte auseinander hervor; diese Drehung bleibt eine Symmetrieoperation, die um 90° nicht. Weniger Motive heisst also nicht keine Symmetrie: Es bleibt eine Untergruppe.', 'The two remaining flags are related by a rotation by 180° about the cell centre; this rotation stays a symmetry operation, the one by 90° does not. So fewer motifs do not mean no symmetry: a subgroup remains.'),
        notes: 'lattice-and-motif',
      },
    ],
  },
  {
    id: 'metric', mode: 'structure', chapter: 3, title: t('Quadratische Metrik, rechteckiges System', 'Square metric, rectangular system'),
    steps: [
      {
        question: t('Im Läuferverband sind die kürzesten Translationen gleich lang und stehen senkrecht aufeinander: Das Gitter hat die Metrik eines quadratischen Gitters. Hat der Verband deshalb 4-zählige Drehpunkte?', 'In the running bond the shortest translations have equal length and are perpendicular to each other: the lattice has the metric of a square lattice. Does the bond therefore have 4-fold rotation points?'),
        guess: [t('Ja, die Gruppe ist <i>p</i>4<i>mm</i>', 'Yes, the group is <i>p</i>4<i>mm</i>'), t('Nein, er bleibt <i>c</i>2<i>mm</i>', 'No, it stays <i>c</i>2<i>mm</i>')], correct: 1,
        action: { text: t('Läuferverband mit Elementen zeigen', 'Show the running bond with elements'), hash: '#m=structure&p=running-bond' },
        observation: t('<i>c</i>2<i>mm</i>: nur 2-zählige Drehpunkte. Auch die konventionelle Zelle ist quadratisch, weil die Steine samt Fuge doppelt so lang wie breit sind.', '<i>c</i>2<i>mm</i>: only 2-fold rotation points. The conventional cell is square too, because the bricks including the joint are twice as long as they are wide.'),
        explanation: t('Das Kristallsystem folgt aus der Symmetrie, nicht aus der Metrik. Ein Ziegel ist zu einer Drehung um 90° nicht symmetrisch; die Metrik allein erzeugt keine 4-zähligen Drehpunkte.', 'The crystal system follows from the symmetry, not from the metric. A brick is not symmetric under a rotation by 90°; the metric alone does not create 4-fold rotation points.'),
        notes: 'lattice-and-motif',
      },
    ],
  },
  {
    id: 'rotate', mode: 'structure', chapter: 4, title: t('Motiv drehen', 'Rotating a motif'),
    steps: [
      {
        question: t('Zwei gleiche Dreiecke in einer rechteckigen Zelle, bei (0, 0) und (½, ½), beide mit der Spitze entlang <i>b</i>: <i>cm</i>. Nun wird das Dreieck in der Mitte um 180° gedreht. Was entsteht?', 'Two equal triangles in a rectangular cell, at (0, 0) and (½, ½), both with the tip along <i>b</i>: <i>cm</i>. Now the triangle in the middle is rotated by 180°. What arises?'),
        guess: [t('Drehpunkte und Gleitspiegellinien quer zu den Spiegellinien', 'Rotation points and glide lines across the mirror lines'), t('Keine Symmetrie mehr ausser Translationen', 'No symmetry except translations')], correct: 0,
        start: '#m=structure&p=triangle2', compare: [t('vor der Drehung', 'Before rotation'), t('nach der Drehung', 'After rotation')],
        action: { text: t('Um 180° drehen', 'Rotate by 180°'), hash: '#m=structure&p=triangle3' },
        observation: t('<i>p</i>2<i>mg</i>: 2-zählige Drehpunkte und Gleitspiegellinien senkrecht zu den Spiegellinien.', '<i>p</i>2<i>mg</i>: 2-fold rotation points and glide lines perpendicular to the mirror lines.'),
        explanation: t('Hineingesteckt hat man sie nicht: Sie folgen aus Spiegelung und Translation. Der Ursprung der konventionellen Zelle wandert auf einen Drehpunkt.', 'They were not put in: they follow from reflection and translation. The origin of the conventional cell moves to a rotation point.'),
        notes: 'composition',
      },
    ],
  },
  {
    id: 'offset', mode: 'structure', chapter: 7, title: t('Versetzte Reihen', 'Offset rows'),
    steps: [
      {
        question: t('Ziegel ohne Versatz haben <i>p</i>2<i>mm</i>. Jede zweite Reihe wird um eine halbe Steinlänge versetzt. Bleiben die senkrechten Spiegellinien durch die Steinmitten?', 'Bricks without offset have <i>p</i>2<i>mm</i>. Every second row is offset by half a brick length. Do the vertical mirror lines through the brick centres remain?'),
        guess: [t('Ja, die Zelle wird zentriert (<i>c</i>2<i>mm</i>)', 'Yes, the cell becomes centred (<i>c</i>2<i>mm</i>)'), t('Nein, es bleiben nur Drehpunkte (<i>p</i>2)', 'No, only rotation points remain (<i>p</i>2)')], correct: 0,
        start: '#m=structure&p=stack-bond', compare: [t('ohne Versatz', 'No offset'), t('halb versetzt', 'Offset by half')],
        action: { text: t('Läuferverband laden', 'Load the running bond'), hash: '#m=structure&p=running-bond' },
        observation: t('<i>c</i>2<i>mm</i>: Die Spiegellinien bleiben, dazu kommen Gleitspiegellinien entlang der waagrechten Fugen.', '<i>c</i>2<i>mm</i>: the mirror lines remain, and glide lines along the horizontal joints are added.'),
        explanation: t('Eine Steinmitte der versetzten Reihe liegt genau über einer Fuge der Reihe darunter; die Spiegelung an der senkrechten Linie durch sie passt zu beiden Reihen.', 'A brick centre of the offset row lies exactly above a joint of the row below; the reflection in the vertical line through it suits both rows.'),
        notes: 'masonry',
      },
      {
        question: t('Und wenn jede Reihe gegen die vorige um ein Drittel einer Steinlänge versetzt ist, immer in dieselbe Richtung?', 'And if every row is offset against the previous one by a third of a brick length, always in the same direction?'),
        guess: [t('Es bleibt <i>c</i>2<i>mm</i>', 'It stays <i>c</i>2<i>mm</i>'), t('Die Spiegellinien verschwinden (<i>p</i>2)', 'The mirror lines vanish (<i>p</i>2)')], correct: 1,
        start: '#m=structure&p=running-bond', compare: [t('halb versetzt', 'Offset by half'), t('um ein Drittel', 'By a third')],
        action: { text: t('Um ein Drittel versetzen', 'Offset by one third'), hash: '#m=structure&p=third' },
        observation: t('<i>p</i>2: keine Spiegellinien mehr, nur 2-zählige Drehpunkte.', '<i>p</i>2: no more mirror lines, only 2-fold rotation points.'),
        explanation: t('Eine Spiegelung, senkrecht oder waagrecht, würde die Richtung des Versatzes umkehren; die Reihen sind aber alle in dieselbe Richtung versetzt. Es bleiben nur Drehungen um 180°, etwa um die Steinmitten.', 'A reflection, vertical or horizontal, would reverse the direction of the offset; but all rows are offset in the same direction. Only rotations by 180° remain, e.g. about the brick centres.'),
        notes: 'masonry',
      },
    ],
  },
  {
    id: 'color', mode: 'structure', chapter: 8, title: t('Farbe gehört zum Muster', 'Colour belongs to the pattern'),
    steps: [
      {
        question: t('Eine Bienenwabe aus zwei Sorten Atomen im Wechsel (h-BN). Ist die Mitte eines Sechsecks ein 6-zähliger Drehpunkt?', 'A honeycomb of two kinds of atoms in turn (h-BN). Is the centre of a hexagon a 6-fold rotation point?'),
        guess: [t('Ja, 6-zählig', 'Yes, 6-fold'), t('Nein, nur 3-zählig', 'No, only 3-fold')], correct: 1,
        action: { text: t('h-BN laden', 'Load h-BN'), hash: '#m=structure&p=hbn' },
        observation: t('<i>p</i>3<i>m</i>1: Die Sechseckmitten sind 3-zählige Drehpunkte.', '<i>p</i>3<i>m</i>1: the hexagon centres are 3-fold rotation points.'),
        explanation: t('Eine Drehung um 60° bringt Atome der einen Sorte auf die der anderen. Sie gehört deshalb nicht zur Symmetrie, die um 120° schon.', 'A rotation by 60° takes atoms of one kind to those of the other. So it is not part of the symmetry, the one by 120° is.'),
        notes: 'error',
      },
      {
        question: t('Und wenn beide Sorten gleich sind, wie bei Graphen?', 'And if both kinds are equal, as in graphene?'),
        guess: [t('Es bleibt <i>p</i>3<i>m</i>1', 'It stays <i>p</i>3<i>m</i>1'), t('Es wird <i>p</i>6<i>mm</i>', 'It becomes <i>p</i>6<i>mm</i>')], correct: 1,
        start: '#m=structure&p=hbn', compare: ['h-BN', t('Graphen', 'Graphene')],
        action: { text: t('Graphen laden', 'Load graphene'), hash: '#m=structure&p=graphene' },
        observation: t('<i>p</i>6<i>mm</i>: Die Sechseckmitten sind jetzt 6-zählig.', '<i>p</i>6<i>mm</i>: the hexagon centres are now 6-fold.'),
        explanation: t('Wer beim Bestimmen die Farbe übersieht, kommt zu dieser höheren Symmetrie. Farben unterscheiden Motive; sie gehören zum Muster.', 'If you overlook the colour when determining, you arrive at this higher symmetry. Colours distinguish motifs; they belong to the pattern.'),
        notes: 'error',
      },
    ],
  },
  // ------------------------------------------------------------------ mode “Design a pattern”
  {
    id: 'design-lattice', mode: 'design', chapter: 3, title: t('Ein Atom in <i>p</i>1', 'One atom in <i>p</i>1'),
    steps: [
      {
        question: t('Gewählt ist <i>p</i>1, die Gruppe nur aus Translationen. In der Mitte der Zelle, bei (½, ½), sitzt ein Atom.', 'Chosen is <i>p</i>1, the group of translations only. In the middle of the cell, at (½, ½), sits one atom.'),
        action: { text: t('Atom in <i>p</i>1 setzen', 'Place an atom in <i>p</i>1'), hash: '#m=design&g=p1&basis=atom,0,1/2,1/2,0' },
        observation: t('Ein Atom je Zelle, keine Symmetrieelemente: Die App zeigt die gewählte Gruppe <i>p</i>1.', 'One atom per cell, no symmetry elements: the app shows the chosen group <i>p</i>1.'),
        notes: 'lattice-and-motif',
      },
      {
        question: t('Hat dieses Muster ausser den Translationen weitere Symmetrie? Zum Prüfen wählt man <i>p</i>2 und lässt das Atom, wo es ist.', 'Does this pattern have further symmetry besides the translations? To check, choose <i>p</i>2 and leave the atom where it is.'),
        guess: [t('nein, nur Translationen', 'no, only translations'), t('ja, 2-zählige Drehpunkte', 'yes, 2-fold rotation points'), t('ja, Spiegellinien', 'yes, mirror lines')], correct: 1,
        start: '#m=design&g=p1&basis=atom,0,1/2,1/2,0', compare: ['<i>p</i>1', '<i>p</i>2'],
        action: { text: t('<i>p</i>2 wählen', 'Choose <i>p</i>2'), hash: '#m=design&g=p2&basis=atom,0,1/2,1/2,0' },
        observation: t('Das Muster bleibt gleich: ein Atom je Zelle. Die App zeigt jetzt 2-zählige Drehpunkte, auf dem Atom, auf den Ecken und auf den Kantenmitten. Die Kenndaten nennen die Lage 1<i>d</i>.', 'The pattern stays the same: one atom per cell. The app now shows 2-fold rotation points, on the atom, at the corners and at the edge midpoints. The key data name the position 1<i>d</i>.'),
        explanation: t('Jedes Gitter hat 2-zählige Drehpunkte auf den Gitterpunkten, den Kantenmitten und den Zellmitten. Ein rundes Atom hat selbst jede Symmetrie und nimmt dem Gitter keine davon. Das Muster hatte also schon in <i>p</i>1 die Symmetrie <i>p</i>2; die App zeigt im Entwurf nur die gewählte Gruppe, sie bestimmt die Symmetrie nicht.', 'Every lattice has 2-fold rotation points at the lattice points, the edge midpoints and the cell centres. A round atom has every symmetry itself and takes none of them away from the lattice. So the pattern already had the symmetry <i>p</i>2 in <i>p</i>1; in the design the app shows only the chosen group, it does not determine the symmetry.'),
        notes: 'lattice-and-motif',
      },
    ],
  },
  {
    id: 'design-pos', mode: 'design', chapter: 6, title: t('Motiv auf einem Drehpunkt', 'Motif on a rotation point'),
    steps: [
      {
        question: t('In <i>p</i>4 sitzt ein Fähnchen mit dem Fuss auf dem 4-zähligen Drehpunkt in der Zellmitte. Wie viele verschiedene Fähnchen liegen dort?', 'In <i>p</i>4 a flag sits with its foot on the 4-fold rotation point in the cell centre. How many different flags lie there?'),
        guess: ['1', '2', '4'], correct: 2,
        action: { text: t('Fähnchen auf den Drehpunkt setzen', 'Put the flag on the rotation point'), hash: '#m=design&g=p4&basis=flag,0,1/2,1/2,0' },
        observation: t('Vier Fähnchen mit gemeinsamem Fuss, je um 90° gedreht. Die Kenndaten nennen sie „überlagert“.', 'Four flags with a common foot, each rotated by 90°. The key data call them “superimposed”.'),
        explanation: t('Die Lage 1<i>b</i> hat die Lagesymmetrie 4. Ein Motiv erscheint dort nur einmal, wenn es selbst 4-zählig ist; das Fähnchen ist es nicht (in einem Kristall wäre das eine Fehlordnung).', 'The position 1<i>b</i> has the site symmetry 4. A motif appears there only once if it is itself 4-fold; the flag is not (in a crystal this would be disorder).'),
        notes: 'pointPositions',
      },
      {
        question: t('Und wenn statt des Fähnchens ein Windrad mit vier Flügeln auf dem Drehpunkt sitzt?', 'And if a pinwheel with four blades sits on the rotation point instead of the flag?'),
        guess: [t('Vier Windräder übereinander', 'Four pinwheels on top of each other'), t('Ein Windrad', 'One pinwheel'), t('Vier Windräder nebeneinander', 'Four pinwheels side by side')], correct: 1,
        start: '#m=design&g=p4&basis=flag,0,1/2,1/2,0', compare: [t('Fähnchen', 'Flag'), t('Windrad', 'Pinwheel')],
        action: { text: t('Windrad auf den Drehpunkt setzen', 'Put the pinwheel on the rotation point'), hash: '#m=design&g=p4&basis=w4,0,1/2,1/2,0' },
        observation: t('Ein Windrad, keine überlagerten Bilder.', 'One pinwheel, no superimposed images.'),
        explanation: t('Das Windrad hat die Symmetrie 4, genau die Lagesymmetrie von 1<i>b</i>. Seine vier Bilder fallen zusammen.', 'The pinwheel has the symmetry 4, exactly the site symmetry of 1<i>b</i>. Its four images coincide.'),
        notes: 'pointPositions',
      },
    ],
  },
  {
    id: 'design-groups', mode: 'design', chapter: 6, title: t('Dasselbe Motiv, andere Gruppe', 'Same motif, different group'),
    steps: [
      {
        question: t('In <i>p</i>4 steht ein Fähnchen in allgemeiner Lage. Wie viele Fähnchen erscheinen je Zelle?', 'In <i>p</i>4 there is a flag at a general position. How many flags appear per cell?'),
        guess: ['1', '4', '8'], correct: 1,
        action: { text: t('Fähnchen in <i>p</i>4 setzen', 'Place a flag in <i>p</i>4'), hash: '#m=design&g=p4&basis=flag,0,2/5,1/10,0' },
        observation: t('Vier Fähnchen, je um 90° gedreht.', 'Four flags, each rotated by 90°.'),
        explanation: t('<i>p</i>4 hat vier Operationen je Zelle; in allgemeiner Lage macht jede ein eigenes Bild.', '<i>p</i>4 has four operations per cell; at a general position each makes its own image.'),
        notes: 'pointPositions',
      },
      {
        question: t('Nun wählt man <i>p</i>4<i>mm</i>; das Fähnchen bleibt, wo es ist. Wie viele Fähnchen erscheinen jetzt je Zelle?', 'Now choose <i>p</i>4<i>mm</i>; the flag stays where it is. How many flags appear per cell now?'),
        guess: ['4', '8', '16'], correct: 1,
        start: '#m=design&g=p4&basis=flag,0,2/5,1/10,0', compare: ['<i>p</i>4', '<i>p</i>4<i>mm</i>'],
        action: { text: t('<i>p</i>4<i>mm</i> wählen', 'Choose <i>p</i>4<i>mm</i>'), hash: '#m=design&g=p4mm&basis=flag,0,2/5,1/10,0' },
        observation: t('Acht Fähnchen: die vier Drehbilder und ihre Spiegelbilder.', 'Eight flags: the four rotated images and their mirror images.'),
        explanation: t('<i>p</i>4<i>mm</i> hat acht Operationen je Zelle, doppelt so viele wie <i>p</i>4. Dasselbe Motiv ergibt in einer anderen Gruppe ein anderes Muster.', '<i>p</i>4<i>mm</i> has eight operations per cell, twice as many as <i>p</i>4. The same motif gives a different pattern in another group.'),
        notes: 'pointPositions',
      },
    ],
  },
  {
    id: 'design-glideLine', mode: 'design', chapter: 6, title: t('Atom auf der Gleitspiegellinie', 'Atom on the glide line'),
    steps: [
      {
        question: t('In <i>pm</i> sitzt ein Atom auf der Spiegellinie bei <i>x</i> = ½. Wie viele Atome gibt es je Zelle?', 'In <i>pm</i> an atom sits on the mirror line at <i>x</i> = ½. How many atoms are there per cell?'),
        guess: ['1', '2'], correct: 0,
        action: { text: t('Atom auf die Spiegellinie setzen', 'Put an atom on the mirror line'), hash: '#m=design&g=pm&basis=atom,0,1/2,1/3,0&bonds=0' },
        observation: t('Ein Atom je Zelle: Atom und Spiegelbild fallen zusammen. Die Kenndaten nennen die Lage 1<i>b</i>.', 'One atom per cell: atom and mirror image coincide. The key data name the position 1<i>b</i>.'),
        explanation: t('Die Spiegelung hält das Atom fest; die Lage ist speziell, mit der Lagesymmetrie <i>m</i>.', 'The reflection leaves the atom in place; the position is special, with site symmetry <i>m</i>.'),
        notes: 'general-special',
      },
      {
        question: t('In <i>pg</i> liegt an dieser Stelle eine Gleitspiegellinie. Nun kommt das Atom auf sie, bei (½, ¼). Wie viele Atome gibt es dann je Zelle?', 'In <i>pg</i> there is a glide line at this place. Now the atom is put on it, at (½, ¼). How many atoms are there then per cell?'),
        guess: ['1', '2'], correct: 1,
        start: '#m=design&g=pm&basis=atom,0,1/2,1/3,0&bonds=0', compare: [t('Spiegellinie', 'Mirror line'), t('Gleitspiegellinie', 'Glide line')],
        action: { text: t('Atom auf die Gleitspiegellinie setzen', 'Put an atom on the glide line'), hash: '#m=design&g=pg&basis=atom,0,1/2,1/4,0&bonds=0' },
        observation: t('Zwei Atome, beide auf der Linie, um <i>b</i>/2 gegeneinander verschoben. Die Kenndaten nennen die Lage 2<i>a</i> mit der Lagesymmetrie 1.', 'Two atoms, both on the line, shifted by <i>b</i>/2 against each other. The key data name the position 2<i>a</i> with site symmetry 1.'),
        explanation: t('Die Gleitspiegelung bringt einen Punkt auf der Linie an eine andere Stelle, um die halbe Translation entlang der Linie verschoben; sie hält ihn nicht fest. Eine Gleitspiegellinie macht eine Lage deshalb nicht speziell. <i>pg</i> hat nur die allgemeine Lage.', 'The glide reflection takes a point on the line to another place, shifted by half the translation along the line; it does not leave it in place. So a glide line does not make a position special. <i>pg</i> has only the general position.'),
        notes: 'general-special',
      },
    ],
  },
  {
    id: 'design-centred', mode: 'design', chapter: 6, title: t('Zentrierte Zelle, mehr Bilder', 'Centred cell, more images'),
    steps: [
      {
        question: t('Die Punktgruppe <i>m</i> von <i>cm</i> hat zwei Operationen. Ein Fähnchen steht in allgemeiner Lage. Wie viele Fähnchen liegen in der konventionellen Zelle?', 'The point group <i>m</i> of <i>cm</i> has two operations. A flag is at a general position. How many flags lie in the conventional cell?'),
        guess: ['2', '4', '8'], correct: 1,
        action: { text: t('Fähnchen in <i>cm</i> setzen', 'Place a flag in <i>cm</i>'), hash: '#m=design&g=cm&basis=flag,0,2/5,1/3,0' },
        observation: t('Vier Fähnchen: das Fähnchen und sein Spiegelbild, dazu beide um (½, ½) verschoben. Die Kenndaten nennen die Lage 4<i>b</i>.', 'Four flags: the flag and its mirror image, and both shifted by (½, ½). The key data name the position 4<i>b</i>.'),
        explanation: t('Die konventionelle Zelle von <i>cm</i> ist zentriert: Zu jedem Punkt gehört auch der um (½, ½) verschobene. Die zwei Operationen der Punktgruppe ergeben deshalb vier Punkte je Zelle; die allgemeine Lage ist 4-zählig.', 'The conventional cell of <i>cm</i> is centred: with every point comes the one shifted by (½, ½). So the two operations of the point group give four points per cell; the general position has multiplicity 4.'),
        notes: 'wyckoff',
      },
    ],
  },
  {
    id: 'design-alignment', mode: 'design', chapter: 6, title: t('Spiegelsymmetrisch, aber quer', 'Mirror symmetric, but across'),
    steps: [
      {
        question: t('In <i>pm</i> sitzt ein gleichschenkliges Dreieck mit seiner Mitte auf der Spiegellinie bei <i>x</i> = ½, die Spitze quer zur Linie. Das Dreieck ist selbst spiegelsymmetrisch. Wie viele Dreiecke liegen an dieser Stelle?', 'In <i>pm</i> an isosceles triangle sits with its centre on the mirror line at <i>x</i> = ½, its tip across the line. The triangle is itself mirror symmetric. How many triangles lie at this place?'),
        guess: [t('eines', 'one'), t('zwei übereinander', 'two on top of each other')], correct: 1,
        action: { text: t('Dreieck quer auf die Spiegellinie setzen', 'Put the triangle across the mirror line'), hash: '#m=design&g=pm&basis=triangle,0,1/2,1/3,0' },
        observation: t('Zwei Dreiecke übereinander, die Spitzen in entgegengesetzte Richtungen. Die Kenndaten nennen sie „überlagert“.', 'Two triangles on top of each other, the tips in opposite directions. The key data call them “superimposed”.'),
        explanation: t('Die Spiegellinie der Gruppe bildet das Dreieck auf sein Spiegelbild ab. Liegt die eigene Spiegellinie des Dreiecks quer zu ihr, ist das Spiegelbild ein zweites Dreieck an derselben Stelle (in einem Kristall wäre das Fehlordnung).', 'The mirror line of the group maps the triangle onto its mirror image. If the triangle’s own mirror line is across it, the mirror image is a second triangle at the same place (in a crystal this would be disorder).'),
        notes: 'general-special',
      },
      {
        question: t('Nun wird das Dreieck um 90° gedreht; die Spitze zeigt entlang der Linie. Wie viele Dreiecke liegen jetzt dort?', 'Now the triangle is rotated by 90°; the tip points along the line. How many triangles lie there now?'),
        guess: [t('eines', 'one'), t('zwei übereinander', 'two on top of each other')], correct: 0,
        start: '#m=design&g=pm&basis=triangle,0,1/2,1/3,0', compare: [t('quer', 'Across'), t('entlang', 'Along')],
        action: { text: t('Dreieck um 90° drehen', 'Rotate the triangle by 90°'), hash: '#m=design&g=pm&basis=triangle,0,1/2,1/3,90' },
        observation: t('Ein Dreieck.', 'One triangle.'),
        explanation: t('Jetzt liegt die Spiegellinie des Dreiecks auf der Spiegellinie der Gruppe; sein Spiegelbild fällt auf es selbst. Ein Motiv auf einer speziellen Lage muss mindestens deren Lagesymmetrie haben und passend ausgerichtet sein.', 'Now the mirror line of the triangle lies on the mirror line of the group; its mirror image falls on itself. A motif on a special position must have at least its site symmetry and be oriented accordingly.'),
        notes: 'general-special',
      },
    ],
  },
];
