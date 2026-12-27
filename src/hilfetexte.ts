// Texte der Hilfen: Tooltips (Laptop) und ⓘ-Erklärungen je Abschnitt (alle Geräte).
// Die Mechanik steht in pakete/gemeinsam/js/help.ts. Begriffe wie im Skript.

/**
 * Tooltip-Texte je Element-ID. Bei Eingabefeldern erscheint der Tooltip an der ganzen Zeile. Kurz: Sie nennen die Funktion
 * oder eine nötige Angabe, sonst nur, was nicht ohnehin zu sehen ist (Leitfaden Abschn. 5.3; Thomas, 12.11.2026).
 */
export const TIPS = {
  'tab-eg': t('Eine Ebenengruppe wählen und ihre Elemente, Lagen und Operationen erkunden.', 'Choose a plane group and explore its elements, positions and operations.'),
  'tab-struktur': t('Struktur aus Gitter und Motiven aufbauen; die App bestimmt ihre Ebenengruppe.', 'Build a structure from a lattice and motifs; the app determines its plane group.'),
  'tab-entwurf': t('Muster in einer gewählten Ebenengruppe entwerfen.', 'Design a pattern in a chosen plane group.'),
  's-vorgabe': t('Fertige Struktur laden.', 'Load a ready-made structure.'),
  's-zuruecksetzen': t('Gitter und Basis wie in der gewählten Vorgabe.', 'Lattice and basis as in the chosen preset.'),
  's-elemente': t('Symmetrieelemente der bestimmten Ebenengruppe.', 'Symmetry elements of the determined plane group.'),
  's-zelle': t('Konventionelle Zelle a′, b′ nach ITA; sie kann von der gegebenen abweichen.', 'Conventional cell a′, b′ as in ITA; it may differ from the given one.'),
  's-ae': t('Asymmetrische Einheit der bestimmten Ebenengruppe.', 'Asymmetric unit of the determined plane group.'),
  's-bindungen': t('Linien zwischen Atomen im kleinsten Atomabstand (bis 5 % mehr).', 'Lines between atoms at the smallest atomic distance (up to 5 % more).'),
  's-werkzeug-verschieben': t('Wählen und ziehen: wählt ein Motiv auf der Zeichnung und verschiebt es.', 'Select and drag: selects a motif on the drawing and moves it.'),
  's-werkzeug-hinzufuegen': t('Hinzufügen: setzt an der gewählten Stelle ein neues Motiv mit den Einstellungen unter „Basis“.', 'Add: puts a new motif at the chosen place, with the settings under “Basis”.'),
  's-motiv': t('Form des Motivs; gilt für das gewählte oder das nächste neue.', 'Shape of the motif; applies to the selected one or the next new one.'),
  's-farbe': t('Atomsorte: Motive verschiedener Farbe werden nie aufeinander abgebildet.', 'Atom type: motifs of different colour are never mapped onto each other.'),
  's-winkel': t('Drehung im Uhrzeigersinn, ab der Richtung von b.', 'Rotation clockwise, starting from the direction of b.'),
  's-spiegel': t('Gespiegelt vor der Drehung, beim Fähnchen an der Stange.', 'Mirrored before rotating; for the flag, at the pole.'),
  's-fuge': t('Ziegel mit gleich breiten Fugen; ohne Fuge füllt er sein Raster lückenlos.', 'Brick with joints of equal width; without a joint it fills its grid without gaps.'),
  's-groesse': t('Grösse in Einheiten von a, logarithmisch.', 'Size in units of a, logarithmic.'),
  'e-picker': t('Passt das Gitter nicht zum Kristallsystem, gilt dessen Startgitter.', 'If the lattice does not fit the crystal system, the start lattice of the system is used.'),
  'e-elemente': t('Symmetrieelemente der gewählten Gruppe.', 'Symmetry elements of the chosen group.'),
  'e-ae': t('Asymmetrische Einheit der gewählten Gruppe.', 'Asymmetric unit of the chosen group.'),
  'e-bindungen': t('Linien zwischen Atomen im kleinsten Atomabstand (bis 5 % mehr).', 'Lines between atoms at the smallest atomic distance (up to 5 % more).'),
  's-weiter': t('Die Struktur mit ihrer Gruppe in „Muster entwerfen“ übernehmen; einen Weg zurück gibt es nicht.', 'Take the structure with its group over to “Design a pattern”; there is no way back.'),
  's-entfernen': t('Gewähltes Motiv entfernen; im Entwurf seine ganze Bahn.', 'Remove the selected motif; in the design, its whole orbit.'),
  'motive-loeschen': t('Alle Motive löschen; die Striche bleiben.', 'Delete all motifs; the strokes stay.'),
  'striche-loeschen': t('Alle Striche löschen; die Motive bleiben.', 'Delete all strokes; the motifs stay.'),
  'rueckgaengig': t('Rückgängig: letzte Änderung an Motiven oder Strichen zurücknehmen.', 'Undo: take back the last change to motifs or strokes.'),
  'werkzeug-einrasten': t('Einrasten beim Ziehen: spezielle Lagen (Ebenengruppen, Entwurf), Zwölftel der Zelle und 15° (Modi mit Basis).', 'Snapping while dragging: special positions (plane groups, design), twelfths of the cell and 15° (modes with a basis).'),
  's-ba': t('Verhältnis der Achsenlängen.', 'Ratio of the axis lengths.'),
  's-gamma': t('Winkel zwischen a und b.', 'Angle between a and b.'),
  's-metrik': t('Quadratische oder hexagonale Metrik setzen.', 'Set a square or hexagonal metric.'),
  'copy-link': t('Link auf diese Ansicht kopieren.', 'Copy a link to this view.'),
  'e-zurueck': t('Vorige Einheit.', 'Previous unit.'),
  'e-vor': t('Nächste Einheit.', 'Next unit.'),
  'e-frei': t('Die Einheit schliessen; Zeichnung und Einstellungen bleiben.', 'Close the unit; drawing and settings stay.'),
  'menue-knopf': t('Skript, Quiz, Einheiten, Üben und Hilfe.', 'Notes, quiz, units, practice and help.'),
  'e-weiter': t('Zum nächsten Teil der Einheit.', 'On to the next part of the unit.'),
  'vollbild-an': t('Nur die Zeichnungen, so gross wie möglich.', 'Only the drawings, as large as possible.'),
  'vollbild-zu': t('Zurück zur ganzen App (auch mit Esc).', 'Back to the whole app (also with Esc).'),
  'opt-elemente': t('Drehpunkte, Spiegel- und Gleitspiegellinien mit den Symbolen der ITA.', 'Rotation points, mirror and glide lines with the ITA symbols.'),
  'opt-objekt': t('Objekt ohne eigene Symmetrie mit allen Bildern; das Ausgangsobjekt ist umkreist.', 'An object without symmetry of its own with all its images; the original object is circled.'),
  'opt-ae': t('Kleinster Teil der Zelle, aus dem die Operationen die ganze Zelle erzeugen.', 'Smallest part of the cell from which the operations generate the whole cell.'),
  'opt-zellen': t('Vier Elementarzellen statt einer.', 'Four unit cells instead of one.'),
  'seg-form': t('Spiegelbild: Komma im Kreis (ITA) bzw. Fahne auf der anderen Seite.', 'Mirror image: comma in a circle (ITA) or flag on the other side.'),
  'opt-orbit': t('Bilder in einem Rand von ⅓ der Zelle, wie in den International Tables.', 'Images in a margin of ⅓ of the cell, as in the International Tables.'),
  'obj-x': t('In Bruchteilen von a.', 'In fractions of a.'),
  'obj-y': t('In Bruchteilen von b.', 'In fractions of b.'),
  'obj-groesse': t('Grösse des Objekts im Verhältnis zur Zelle.', 'Size of the object relative to the cell.'),
  'reset-objekt': t('Objekt an die Ausgangslage, normale Grösse.', 'Object back to its initial position, normal size.'),
  'lat-ba': t('Frei im schiefwinkligen und im rechteckigen System.', 'Free in the oblique and rectangular systems.'),
  'lat-gamma': t('Frei nur im schiefwinkligen System.', 'Free only in the oblique system.'),
  'reset-gitter': t('Startwerte des Kristallsystems.', 'Start values of the crystal system.'),
  'v-farben': t('Blickrichtung: Position im Hermann-Mauguin-Symbol.', 'Viewing direction: position in the Hermann–Mauguin symbol.'),
  'v-muster-el': t('In „Gitter und Basis“ die der bestimmten, im Entwurf die der gewählten Gruppe.', 'In “Lattice and basis” that of the determined group, in the design that of the chosen group.'),
  'v-tapete': t('Ohne Zelle und Symmetrieelemente.', 'Without cell and symmetry elements.'),
  's-werkzeug-zeichnen': t('Zeichnen: Ziehen zeichnet einen Strich in der Farbe der Atomsorte, mit allen Operationen.', 'Draw: dragging draws a stroke in the colour of the atom type, with all operations.'),
  'zoom-a-ein': t('Vergrössern (auch Mausrad oder zwei Finger).', 'Zoom in (also mouse wheel or two fingers).'),
  'zoom-a-aus': t('Verkleinern.', 'Zoom out.'),
  'zoom-a-passen': t('Wieder die ganze Zeichnung zeigen.', 'Show the whole drawing again.'),
  'zoom-b-ein': t('Muster vergrössern (auch Mausrad oder zwei Finger).', 'Zoom into the pattern (also mouse wheel or two fingers).'),
  'zoom-b-aus': t('Muster verkleinern: grösserer Ausschnitt.', 'Zoom out of the pattern: larger detail.'),
  'zoom-b-passen': t('Zurück zur Startgrösse.', 'Back to the initial size.'),
  's-werkzeug-radieren': t('Radieren: Ziehen radiert die überfahrenen Stücke der Striche, an allen Kopien zugleich.', 'Erase: dragging erases the parts of the strokes you pass over, in all copies at once.'),
  'opt-fuell': t('Asymmetrische Einheit füllen und mit allen Operationen vervielfältigen.', 'Fill the asymmetric unit and reproduce it with all operations.'),
  'erkl-herkunft': t('Zeigt zu einem gewählten Symmetrieelement, aus welchen zwei Operationen es folgt.', 'Shows from which two operations a chosen symmetry element follows.'),
  'erkl-schritt': t('Das Objekt Operation für Operation abbilden, in der Reihenfolge der ITA.', 'Map the object operation by operation, in the order of ITA.'),
  'erkl-aufbau': t('Symmetrieelemente schrittweise aus den Erzeugenden aufbauen.', 'Build up the symmetry elements step by step from the generators.'),
  'erkl-zurueck': t('Einen Schritt zurück.', 'One step back.'),
  'erkl-vor': t('Einen Schritt weiter.', 'One step forward.'),
  'erkl-abspielen': t('Alle Schritte nacheinander zeigen.', 'Show all steps one after another.'),
  'reset-alles': t('Alles löschen und neu starten; Quiz und Experimente bleiben.', 'Delete everything and start afresh; quiz and experiments stay.'),
};

/**
 * Grund unter gesperrten Gitterreglern (Ebenengruppen, Muster entwerfen), je Kristallsystem ein Halbsatz; die Erklärung
 * steht im ⓘ (Leitfaden Abschn. 5.2, #162). HTML.
 */
export const GITTER_FEST: Record<string, string> = {
  schiefwinklig: '',
  rechteckig: t('γ im rechteckigen System festgelegt.', 'γ is fixed in the rectangular system.'),
  quadratisch: t('<i>b</i>/<i>a</i> und γ im quadratischen System festgelegt.', '<i>b</i>/<i>a</i> and γ are fixed in the square system.'),
  hexagonal: t('<i>b</i>/<i>a</i> und γ im hexagonalen System festgelegt.', '<i>b</i>/<i>a</i> and γ are fixed in the hexagonal system.'),
};

/** ⓘ-Erklärungen: je Abschnitt ein Einleitungssatz und die Elemente, deren Texte gezeigt werden. */
export const SECTIONS = [
  { heading: '#ctl-struktur > h2', hilfe: '{modus}-struktur', intro: t('Eine Struktur ist Gitter plus Basis. Die App bestimmt aus beiden die Ebenengruppe und zeigt sie mit konventioneller Zelle und Symmetrieelementen. In den Kenndaten lässt sich die Struktur mit ihrer Gruppe in „Muster entwerfen“ weiterbearbeiten; dort bleiben Gruppe und Zelle fest, einen Weg zurück gibt es nicht.', 'A structure is lattice plus basis. From both the app determines the plane group and shows it with the conventional cell and the symmetry elements. In the key data the structure can be taken over, with its group, to “Design a pattern”; group and cell stay fixed there, and there is no way back.'), ids: ['s-vorgabe', 's-zuruecksetzen', 's-elemente', 's-zelle', 's-ae', 's-bindungen'] },
  { heading: '#sec-basis > summary', hilfe: '{modus}-basis', intro: t('Die Basis: Motive mit eigener Symmetrie an Lagen in der Zelle. Die Einstellungen gelten für das gewählte Motiv (im Entwurf für seine ganze Bahn), ohne Wahl für das nächste neue. Was man auf der Zeichnung tut, steht unter den Zeichnungen: Werkzeuge, dann Rückgängig, Entfernen und Löschen; Einrasten steht über der linken Zeichnung. Mit Zoom verschiebt Ziehen ins Leere (Pfeil), Leertaste + Ziehen oder zwei Finger den Ausschnitt. Im Entwurf zeichnet man mit dem Stift Striche: Die Gruppe macht daraus ein Muster, in der Farbe der gewählten Atomsorte; Spiegelbilder haben dieselbe Farbe.', 'The basis: motifs with their own symmetry at positions in the cell. The settings apply to the selected motif (in the design to its whole orbit), without a selection to the next new one. What you do on the drawing is below the drawings: tools, then Undo, Remove and Delete; snapping is above the left drawing. When zoomed, dragging an empty spot (arrow), space + drag or two fingers move the view. In the design you draw strokes with the pen: the group turns them into a pattern, in the colour of the chosen atom type; mirror images have the same colour.'), ids: ['s-werkzeug-verschieben', 's-werkzeug-hinzufuegen', 's-werkzeug-zeichnen', 's-werkzeug-radieren', 'rueckgaengig', 's-entfernen', 'motive-loeschen', 'striche-loeschen', 'werkzeug-einrasten', 'zoom-a-ein', 'zoom-a-aus', 'zoom-a-passen', 's-motiv', 's-farbe', 's-winkel', 's-spiegel', 's-fuge', 's-groesse'] },
  { heading: '#sec-sgitter > summary', hilfe: '{modus}-sgitter', intro: t('Gitter der gegebenen Zelle; in „Gitter und Basis“ ohne Bindung an ein Kristallsystem, im Entwurf innerhalb des Kristallsystems der Gruppe (dort bleibt die Symmetrie erhalten). Die Motive behalten ihre Lage in Bruchkoordinaten und ihre Form; in „Gitter und Basis“ folgt die Symmetrie aus Gitter und Basis zusammen.', 'Lattice of the given cell; in “Lattice and basis” without being tied to a crystal system, in the design within the crystal system of the group (there the symmetry is preserved). The motifs keep their position in fractional coordinates and their shape; in “Lattice and basis” the symmetry follows from lattice and basis together.'), ids: ['s-ba', 's-gamma', 's-metrik'] },
  { heading: '#ctl-entwurf > h2', hilfe: '{modus}-entwurfgruppe', intro: t('Muster entwerfen: Man wählt die Gruppe, setzt Motive und zeichnet Striche; jedes erscheint mit allen Operationen der Gruppe. Gruppe und Zelle bleiben fest, die App bestimmt die Symmetrie nicht. Bei der Wahl einer anderen Gruppe bleiben Motive und Striche; ihre Bilder entstehen unter der neuen Gruppe neu. Höchstens 48 Bilder: Jede Bahn zählt mit der Zähligkeit der allgemeinen Lage; Gruppen, mit denen es mehr würden, sind gesperrt.', 'Design a pattern: you choose the group, place motifs and draw strokes; each appears with all operations of the group. Group and cell stay fixed, the app does not determine the symmetry. When you choose another group, motifs and strokes stay; their images are made anew under the new group. At most 48 images: each orbit counts with the multiplicity of the general position; groups that would give more are locked.'), ids: ['e-picker', 'e-elemente', 'e-ae', 'e-bindungen'] },
  { heading: '#ctl-gruppe > h2', hilfe: '{modus}-gruppe', intro: t('Nach der Wahl einer Gruppe erscheint links das Symmetriegerüst einer Elementarzelle, rechts ein Ausschnitt des Musters. Das Objekt lässt sich im Symmetriegerüst ziehen. Über dem Gerüst stehen unter „Erklärung“: „Schritt für Schritt“ wendet die Symmetrieoperationen einzeln auf das Objekt an, „Aufbau aus Erzeugenden“ zeigt, welche Elemente zwangsläufig aus wenigen Erzeugenden folgen; „Herkunft der Elemente“ zeigt zu einem Element, aus welchen Operationen es entsteht. Es wirkt immer nur eine; die Leiste auf dem Gerüst schaltet ihre Schritte durch bzw. spielt die Herkunft eines Elements ab.', 'After choosing a group, the symmetry diagram of one unit cell appears on the left and a part of the pattern on the right. The object can be dragged in the diagram. Above the diagram, under “Explanation”: “Step by step” applies the symmetry operations to the object one at a time, “Build from generators” shows which elements necessarily follow from a few generators; “Origin of the elements” shows from which operations an element arises. Only one is active at a time; the bar on the diagram steps through it or plays the origin of an element.'), ids: ['opt-elemente', 'opt-objekt', 'opt-ae', 'opt-zellen', 'seg-form', 'opt-orbit', 'erkl-schritt', 'erkl-aufbau', 'erkl-herkunft', 'erkl-zurueck', 'erkl-vor', 'erkl-abspielen'] },
  { heading: '#sec-objekt > summary', hilfe: '{modus}-objekt', intro: t('Lage des Ausgangsobjekts in Bruchkoordinaten. Über dem Symmetriegerüst: Einrasten (nahe einem Drehpunkt oder einer Spiegellinie springt das Objekt beim Ziehen auf das Element) und Zoom zum genauen Setzen (Mausrad, zwei Finger, + und −); verschieben mit Leertaste + Ziehen, zwei Fingern oder den Pfeiltasten. Der Zoom ruht, solange „Schritt für Schritt“, der Aufbau oder „Herkunft der Elemente“ aktiv ist.', 'Position of the original object in fractional coordinates. Above the symmetry diagram: snapping (near a rotation point or a mirror line the object jumps onto the element while being dragged) and zoom for placing it precisely (mouse wheel, two fingers, + and −); move with space + drag, two fingers or the arrow keys. Zoom is paused while “Step by step”, the build-up or “Origin of the elements” is active.'), ids: ['obj-x', 'obj-y', 'obj-groesse', 'werkzeug-einrasten', 'zoom-a-ein', 'zoom-a-aus', 'zoom-a-passen'] },
  { heading: '#sec-gitter > summary', hilfe: '{modus}-gitter', intro: t('Die Gitterparameter dürfen sich innerhalb des Kristallsystems frei ändern; die Symmetrie bleibt dabei erhalten. Was das System festlegt, ist gesperrt (quadratisch und hexagonal b = a, γ = 90° bzw. 120°; rechteckig γ = 90°). Bei besonderen Werten (z. B. b = a) kann die Metrik zufällig höher sein; die Gruppe bleibt die gewählte.', 'The lattice parameters may be changed freely within the crystal system; the symmetry is preserved. What the system fixes is locked (square and hexagonal b = a, γ = 90° or 120°; rectangular γ = 90°). For special values (e.g. b = a) the metric may happen to be higher; the group stays the chosen one.'), ids: ['lat-ba', 'lat-gamma'] },
  { heading: '#sec-view > summary', hilfe: '{modus}-darstellung', intro: t('Den Zoom des Musters stellen Mausrad oder zwei Finger ein. „Asymmetrische Einheit füllen“ zeigt sie kräftig: Ihre Bilder füllen die Zelle ohne Lücken und Überlappungen, was in ihr gezeichnet ist, ergibt also das ganze Muster. In „Gitter und Basis“ ist es die asymmetrische Einheit der bestimmten, im Entwurf die der gewählten Gruppe.', 'Mouse wheel or two fingers set the zoom of the pattern. “Fill the asymmetric unit” shows it boldly: its images fill the cell without gaps or overlaps, so whatever is drawn in it yields the whole pattern. In “Lattice and basis” it is the asymmetric unit of the determined group, in the design that of the chosen one.'), ids: ['v-farben', 'v-muster-el', 'v-tapete', 'opt-fuell', 'zoom-b-ein', 'zoom-b-aus', 'zoom-b-passen'] },
];

/** Tooltips der Umschalter der Tafeln (Telefon), nach `data-fig`; sie haben keine id (crystallography-common#114). */
export const FIG_TIPPS = { a: t('Zelle zeigen: Symmetriegerüst, Struktur bzw. Entwurf.', 'Show the cell: symmetry diagram, structure or design.'), b: t('Muster zeigen.', 'Show the pattern.') };

/** Beschriftung in der ⓘ-Erklärung, wo der Text des Elements nicht passt. */
export const LABELS = {
  'zoom-a-ein': t('Vergrössern (+)', 'Zoom in (+)'),
  'zoom-a-aus': t('Verkleinern (−)', 'Zoom out (−)'),
  'zoom-a-passen': t('Einpassen', 'Fit'),
  'zoom-b-ein': t('Muster vergrössern (+)', 'Zoom into the pattern (+)'),
  'zoom-b-aus': t('Muster verkleinern (−)', 'Zoom out of the pattern (−)'),
  'zoom-b-passen': t('Startgrösse', 'Initial size'),
  'erkl-zurueck': t('Schritt zurück (◀)', 'Step back (◀)'),
  'erkl-vor': t('Schritt weiter (▶)', 'Step forward (▶)'),
  'seg-form': t('Form des Objekts', 'Shape of the object'),
  'obj-x': 'x',
  'obj-y': 'y',
  'lat-ba': 'b/a',
  'lat-gamma': 'γ',
  's-werkzeug-verschieben': t('Wählen und ziehen (Pfeil)', 'Select and drag (arrow)'),
  's-werkzeug-hinzufuegen': t('Hinzufügen (+)', 'Add (+)'),
  's-werkzeug-zeichnen': t('Zeichnen (Stift)', 'Draw (pen)'),
  's-werkzeug-radieren': t('Radieren (Radiergummi)', 'Erase (eraser)'),
  'rueckgaengig': t('Rückgängig (Pfeil zurück)', 'Undo (arrow back)'),
  's-entfernen': t('Gewähltes Motiv entfernen (×)', 'Remove the selected motif (×)'),
  'motive-loeschen': t('Alle Motive löschen (Papierkorb mit Dreieck)', 'Delete all motifs (bin with triangle)'),
  'striche-loeschen': t('Alle Striche löschen (Papierkorb mit Strich)', 'Delete all strokes (bin with stroke)'),
  'werkzeug-einrasten': t('Einrasten (Magnet)', 'Snap (magnet)'),
  's-farbe': t('Atomsorte', 'Atom type'),
  's-motiv': t('Motiv', 'Motif'),
  'e-picker': t('Ebenengruppe', 'Plane group'),
  's-metrik': t('Metrik setzen', 'Set the metric'),
  's-ba': 'b/a',
  's-gamma': 'γ',
};

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import type { Ablauf } from 'kristallographie-gemeinsam/js/ablauf.ts';
/**
 * Erste Schritte (pakete/gemeinsam/js/ablauf.ts mit liste: false, Leitfaden Abschn. 5.3): je Modus wenige kurze
 * Schritte zur Bedienung, ohne Vermutung; der letzte öffnet die Experimente. Tafeln mit Namen, nicht „links/rechts“
 * (auf dem Telefon sind sie umschaltbar). Zugleich die Anleitungen der Hilfeseite (src/hilfe-daten.ts): zeige =
 * Bedienelement, das ihr Bild markiert (pakete/gemeinsam/tools/hilfe-bilder.ts).
 */
export const ERSTE_SCHRITTE: Ablauf[] = [
  {
    id: 'einstieg-eg', modus: 'eg', titel: t('Erste Schritte', 'First steps'),
    schritte: [
      { frage: t('<b>Ebenengruppe wählen.</b> Das Symmetriegerüst zeigt eine Elementarzelle mit Drehpunkten, Spiegel- und Gleitspiegellinien, das Muster einen Ausschnitt der Ebene.', '<b>Choose a plane group.</b> The symmetry diagram shows one unit cell with rotation points, mirror and glide lines, the pattern a part of the plane.'),
        handlung: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=eg&g=p4gm' }, zeige: '#picker' },
      { frage: t('<b>Fähnchen ziehen.</b> Alle Bilder folgen. Auf einer Spiegellinie oder einem Drehpunkt rastet es ein: spezielle Lage, weniger Bilder.', '<b>Drag the flag.</b> All images follow. On a mirror line or a rotation point it snaps: a special position, fewer images.'),
        handlung: { text: t('Auf eine Spiegellinie setzen', 'Put it on a mirror line'), hash: '#m=eg&g=p4gm&x=0.15&y=0.65' }, zeige: '#bild-a' },
      { frage: t('<b>Erklären lassen.</b> Über dem Gerüst unter „Erklärung“ „Schritt für Schritt“ wählen: Die Operationen wirken einzeln auf das Fähnchen, die Leiste auf der Zeichnung schaltet weiter.', '<b>Have it explained.</b> Above the diagram, under “Explanation”, choose “Step by step”: the operations act on the flag one at a time, and the bar on the drawing steps on.'),
        handlung: { text: t('Schritt für Schritt', 'Step by step'), hash: '#m=eg&g=p4gm&schritt=2' }, zeige: '#erkl-schritt' },
      { frage: t('<b>Ausprobieren.</b> Unter „Üben“ stehen kleine Versuche, etwa zu Gleitspiegellinien, Drehpunkten, Lagen und zur asymmetrischen Einheit: erst vermuten, dann ausprobieren.', '<b>Try it.</b> Under “Practise” there are small experiments, e.g. on glide lines, rotation points, positions and the asymmetric unit: guess first, then try.'),
        handlung: { text: t('Experimente öffnen', 'Open the experiments'), aktion: 'experimente' }, zeige: '#sec-experimente > summary' },
    ],
  },
  {
    id: 'einstieg-struktur', modus: 'struktur', titel: t('Erste Schritte', 'First steps'),
    schritte: [
      { frage: t('<b>Struktur ansehen.</b> Gitter und Basis: zwei Dreiecke in einer rechteckigen Zelle. Die App bestimmt daraus die Ebenengruppe, hier <i>pm</i> (unten), und zeichnet konventionelle Zelle und Symmetrieelemente ein.', '<b>Look at a structure.</b> Lattice and basis: two triangles in a rectangular cell. From this the app determines the plane group, here <i>pm</i> (below), and draws the conventional cell and the symmetry elements.'),
        handlung: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=struktur&v=dreieck1' }, zeige: '#s-vorgabe' },
      { frage: t('<b>Selbst bauen.</b> Mit „Hinzufügen“ unter den Zeichnungen neue Motive setzen, mit „Wählen“ verschieben; unter „Gitter“ Achsenverhältnis und Winkel ändern. Die App bestimmt die Symmetrie jedes Mal neu.', '<b>Build your own.</b> Place new motifs with “Add” below the drawings, move them with “Select”; change axis ratio and angle under “Lattice”. The app determines the symmetry anew each time.'),
        handlung: { text: t('„Hinzufügen“ wählen', 'Choose “Add”'), aktion: 'hinzufuegen' }, zeige: '#s-werkzeug-hinzufuegen' },
      { frage: t('<b>Ausprobieren.</b> Unter „Üben“ stehen kleine Versuche, etwa zu Gitterpunkten, entfernten Motiven, Mauerwerk und Farbe. Erst vermuten, dann ausprobieren.', '<b>Try it.</b> Under “Practise” there are small experiments, e.g. on lattice points, removed motifs, brickwork and colour. Guess first, then try.'),
        handlung: { text: t('Experimente öffnen', 'Open the experiments'), aktion: 'experimente' }, zeige: '#sec-experimente > summary' },
    ],
  },
  {
    id: 'einstieg-entwurf', modus: 'entwurf', titel: t('Erste Schritte', 'First steps'),
    schritte: [
      { frage: t('<b>Ebenengruppe wählen.</b> Gruppe und Zelle bleiben im Entwurf fest; die App bestimmt nichts, sie wendet die Operationen der gewählten Gruppe an.', '<b>Choose a plane group.</b> Group and cell stay fixed in the design; the app determines nothing, it applies the operations of the chosen group.'),
        handlung: { text: t('<i>p</i>4<i>gm</i> wählen', 'Choose <i>p</i>4<i>gm</i>'), hash: '#m=entwurf&g=p4gm' }, zeige: '#e-picker' },
      { frage: t('<b>Motiv setzen.</b> Mit „Hinzufügen“ unter den Zeichnungen ein Motiv setzen, mit „Wählen“ verschieben; es erscheint mit allen Operationen der Gruppe. Unter „Basis“ lässt es sich drehen, spiegeln und färben.', '<b>Place a motif.</b> Place a motif with “Add” below the drawings, move it with “Select”; it appears with all operations of the group. Under “Basis” it can be rotated, mirrored and coloured.'),
        handlung: { text: t('„Hinzufügen“ wählen', 'Choose “Add”'), aktion: 'hinzufuegen' }, zeige: '#s-werkzeug-hinzufuegen' },
      { frage: t('<b>Ausprobieren.</b> Unter „Üben“ stehen kleine Versuche, etwa zu Motiven auf Drehpunkten und zu derselben Anordnung in verschiedenen Gruppen. Erst vermuten, dann ausprobieren.', '<b>Try it.</b> Under “Practise” there are small experiments, e.g. on motifs on rotation points and on the same arrangement in different groups. Guess first, then try.'),
        handlung: { text: t('Experimente öffnen', 'Open the experiments'), aktion: 'experimente' }, zeige: '#sec-experimente > summary' },
    ],
  },
];

/**
 * Lernexperimente im Abschnitt „Experimente“ (pakete/gemeinsam/js/ablauf.ts, Leitfaden Abschn. 5.3): erst vermuten,
 * dann die Handlung (Link-Adresse), dann Beobachtung und Erklärung. Je Modus 8 bis 12 Einträge zusammen mit den
 * erzeugten (src/experimente.ts), in „Muster entwerfen“ etwa 6; jedes spricht eine Fehlvorstellung an, die im
 * Kursmaterial auftaucht (#109, #108). kapitel: Kapitel des Skripts, in dem das Experiment vor allem übt; je Modus
 * stehen die Einträge in der Reihenfolge der Kapitel (Leitfaden Abschn. 5.3). tests/ablauf.test.ts prüft Adressen, Anker und den Inhalt (Zähligkeit,
 * Gruppe, Lage der Elemente) gegen die App.
 */
export const ABLAEUFE: Ablauf[] = [
  // ------------------------------------------------------------------ Modus „Ebenengruppen“
  {
    id: 'anteilig', modus: 'eg', kapitel: 1, titel: t('Anteilig zählen', 'Counting fractions'),
    schritte: [
      {
        frage: t('In <i>p</i>4<i>mm</i> kommt das Fähnchen auf die Spiegellinie entlang einer Zellkante, bei (⅕, 0). Im Symmetriegerüst liegt es dann an 8 Stellen, an jeder der vier Kanten zweimal. Wie viele dieser Fähnchen gehören zur Zelle?', 'In <i>p</i>4<i>mm</i> the flag is put on the mirror line along a cell edge, at (⅕, 0). In the symmetry diagram it then lies at 8 places, twice on each of the four edges. How many of these flags belong to the cell?'),
        vermutung: ['8', '4', '2'], richtig: 1,
        handlung: { text: t('Fähnchen auf die Kante setzen', 'Put the flag on the edge'), hash: '#m=eg&g=p4mm&x=1/5&y=0' },
        beobachtung: t('Fähnchen an 8 Stellen auf den Kanten, an jeder liegen das Fähnchen und sein Spiegelbild übereinander. Die Kenndaten nennen die Lage 4<i>d</i>: 4 Stellen je Zelle.', 'Flags at 8 places on the edges; at each, the flag and its mirror image lie on top of each other. The key data name the position 4<i>d</i>: 4 places per cell.'),
        erklaerung: t('Ein Fähnchen auf einer Kante gehört zu den beiden Zellen, die dort aneinanderstossen, und zählt zur Hälfte: 8 · ½ = 4. Die Fähnchen auf gegenüberliegenden Kanten gehen durch eine Gittertranslation auseinander hervor.', 'A flag on an edge belongs to the two cells that meet there and counts half: 8 · ½ = 4. The flags on opposite edges are related by a lattice translation.'),
        skript: 'elementarzelle',
      },
      {
        frage: t('Nun sitzt das Fähnchen auf dem 4-zähligen Drehpunkt in der Ecke der Zelle, bei (0, 0). Es liegt dann an allen vier Ecken. Wie viele Fähnchen gehören jetzt zur Zelle?', 'Now the flag sits on the 4-fold rotation point in the corner of the cell, at (0, 0). It then lies at all four corners. How many flags belong to the cell now?'),
        vermutung: ['4', '1'], richtig: 1,
        handlung: { text: t('Fähnchen in die Ecke setzen', 'Put the flag in the corner'), hash: '#m=eg&g=p4mm&x=0&y=0' },
        beobachtung: t('Fähnchen liegen an den 4 Ecken. Die Kenndaten nennen die Lage 1<i>a</i>: eine Stelle je Zelle.', 'Flags lie at the 4 corners. The key data name the position 1<i>a</i>: one place per cell.'),
        erklaerung: t('An einer Ecke treffen sich vier Zellen. In einer quadratischen Zelle zählt jede Ecke ¼: 4 · ¼ = 1.', 'Four cells meet at a corner. In a square cell each corner counts ¼: 4 · ¼ = 1.'),
        skript: 'elementarzelle',
      },
      {
        frage: t('Zum Schluss eine Zelle, die nicht rechtwinklig ist: In <i>p</i>6<i>mm</i> ist sie eine Raute mit zwei spitzen Ecken (60°) und zwei stumpfen (120°).', 'Finally a cell that is not rectangular: in <i>p</i>6<i>mm</i> it is a rhombus with two acute corners (60°) and two obtuse ones (120°).'),
        handlung: { text: t('<i>p</i>6<i>mm</i>, Fähnchen in die Ecke setzen', '<i>p</i>6<i>mm</i>, put the flag in the corner'), hash: '#m=eg&g=p6mm&x=0&y=0' },
        beobachtung: t('Fähnchen liegen an den 4 Ecken; die Kenndaten nennen wieder die Lage 1<i>a</i>: eine Stelle je Zelle.', 'Flags lie at the 4 corners; the key data again name the position 1<i>a</i>: one place per cell.'),
        erklaerung: t('Auch hier treffen sich an jeder Ecke vier Zellen, aber mit verschiedenen Winkeln. Jede erhält den Anteil ihres Winkels an 360°: ⅙ an einer spitzen, ⅓ an einer stumpfen Ecke, zusammen 2 · ⅙ + 2 · ⅓ = 1.', 'Here too four cells meet at every corner, but with different angles. Each gets the share of its angle in 360°: ⅙ at an acute, ⅓ at an obtuse corner, together 2 · ⅙ + 2 · ⅓ = 1.'),
        skript: 'elementarzelle',
      },
    ],
  },
  {
    id: 'gleitung', modus: 'eg', kapitel: 4, titel: t('Wohin führt eine Gleitspiegelung?', 'Where does a glide reflection lead?'),
    schritte: [
      {
        frage: t('In <i>pg</i> liegt ein Fähnchen nahe der Gleitspiegellinie bei <i>x</i> = ½. Wo liegt sein Bild unter der Gleitspiegelung an dieser Linie?', 'In <i>pg</i> a flag lies near the glide line at <i>x</i> = ½. Where is its image under the glide reflection in this line?'),
        vermutung: [t('genau gegenüber, auf gleicher Höhe', 'directly opposite, at the same height'), t('gegenüber, um eine halbe Gitterperiode entlang der Linie verschoben', 'opposite, shifted by half a lattice period along the line'), t('auf derselben Seite, nur entlang der Linie verschoben', 'on the same side, only shifted along the line')], richtig: 1,
        handlung: { text: t('Fähnchen nahe an die Linie setzen', 'Put the flag close to the line'), hash: '#m=eg&g=pg&x=2/5&y=1/4' },
        beobachtung: t('Das Bild bei (⅗, ¾) liegt jenseits der gestrichelten Linie, ist ein Spiegelbild (andere Farbe) und um <i>b</i>/2 entlang der Linie verschoben. Genau gegenüber liegt kein Fähnchen.', 'The image at (⅗, ¾) lies beyond the dashed line, is a mirror image (different colour) and shifted by <i>b</i>/2 along the line. No flag lies directly opposite.'),
        erklaerung: t('Eine Gleitspiegelung spiegelt und verschiebt um die halbe Gitterperiode entlang der Linie. Erst zweimal ausgeführt ergibt sie eine Translation des Gitters. Wer sie für eine Spiegelung hält, sucht das Bild an der falschen Stelle.', 'A glide reflection reflects and shifts by half the lattice period along the line. Only when performed twice does it give a translation of the lattice. If you take it for a reflection, you look for the image in the wrong place.'),
        skript: 'gleitung',
      },
    ],
  },
  {
    id: 'zwei-spiegel', modus: 'eg', kapitel: 4, titel: t('Zwei Spiegelungen nacheinander', 'Two reflections in a row'),
    schritte: [
      {
        frage: t('In <i>pm</i> laufen parallele Spiegellinien bei <i>x</i> = 0 und <i>x</i> = ½. Was ergibt die Spiegelung an der einen, gefolgt von der Spiegelung an der anderen?', 'In <i>pm</i> parallel mirror lines run at <i>x</i> = 0 and <i>x</i> = ½. What is the result of reflecting in one and then in the other?'),
        vermutung: [t('die Identität: Zweimal spiegeln hebt sich auf', 'the identity: reflecting twice cancels out'), t('eine Translation um <i>a</i>, doppelt so weit wie der Abstand der Linien', 'a translation by <i>a</i>, twice the distance between the lines'), t('eine Drehung um 180°', 'a rotation by 180°')], richtig: 1,
        handlung: { text: t('Herkunft der Spiegellinie bei <i>x</i> = ½ zeigen', 'Show the origin of the mirror line at <i>x</i> = ½'), hash: '#m=eg&g=pm&herkunft=1&erkl=m;1/2,0;0,1' },
        beobachtung: t('Die App zeigt: Die Spiegelung an <i>x</i> = ½ ist die Spiegelung an <i>x</i> = 0, gefolgt von der Translation um <i>a</i>.', 'The app shows: the reflection at <i>x</i> = ½ is the reflection at <i>x</i> = 0, followed by the translation by <i>a</i>.'),
        erklaerung: t('Daraus folgt: Spiegelt man zuerst an <i>x</i> = 0 und dann an <i>x</i> = ½, heben sich die beiden Spiegelungen an <i>x</i> = 0 auf, und es bleibt die Translation um <i>a</i>, doppelt so weit wie der Abstand der Linien. Nur zweimal an derselben Linie gespiegelt ergibt die Identität. Parallele Spiegellinien folgen deshalb im Abstand der halben kürzesten Translation senkrecht zu ihnen aufeinander, nicht erst im Abstand der ganzen.', 'It follows: if you reflect first at <i>x</i> = 0 and then at <i>x</i> = ½, the two reflections at <i>x</i> = 0 cancel, and the translation by <i>a</i> remains, twice the distance between the lines. Only reflecting twice in the same line gives the identity. Parallel mirror lines therefore follow one another at half the shortest translation perpendicular to them, not only at the whole one.'),
        skript: 'verknuepfung',
      },
    ],
  },
  {
    id: 'drehpunkte-p6', modus: 'eg', kapitel: 4, titel: t('Drehpunkte verschiedener Zähligkeit', 'Rotation points of different order'),
    schritte: [
      {
        frage: t('In <i>p</i>6 liegen auf den Ecken der Zelle 6-zählige Drehpunkte. Welche Zähligkeit hat der Drehpunkt bei (⅔, ⅓) im Innern der Zelle?', 'In <i>p</i>6 there are 6-fold rotation points at the corners of the cell. What is the order of the rotation point at (⅔, ⅓) inside the cell?'),
        vermutung: ['6', '3', '2'], richtig: 1,
        handlung: { text: t('Herkunft des Drehpunkts zeigen', 'Show the origin of the rotation point'), hash: '#m=eg&g=p6&herkunft=1&erkl=3;2/3,1/3' },
        beobachtung: t('Er ist 3-zählig. Die App zeigt, woher er kommt: Drehung um 120° um den Ursprung, gefolgt von der Translation um <i>a</i>.', 'It is 3-fold. The app shows where it comes from: a rotation by 120° about the origin, followed by the translation by <i>a</i>.'),
        erklaerung: t('Eine Drehung und eine Translation ergeben eine Drehung um denselben Winkel um einen verschobenen Punkt. Aus den Drehungen um 120° und 180° um den 6-zähligen Drehpunkt entstehen so Drehpunkte kleinerer Zähligkeit, wo keiner hineingesteckt wurde.', 'A rotation and a translation give a rotation by the same angle about a shifted point. So the rotations by 120° and 180° about the 6-fold rotation point produce rotation points of lower order where none was put in.'),
        skript: 'verknuepfung',
      },
      {
        frage: t('Und der Drehpunkt in der Mitte der Zellkante bei (½, 0)?', 'And the rotation point in the middle of the cell edge at (½, 0)?'),
        vermutung: ['6', '3', '2'], richtig: 2,
        handlung: { text: t('Herkunft des Drehpunkts zeigen', 'Show the origin of the rotation point'), hash: '#m=eg&g=p6&herkunft=1&erkl=2;1/2,0' },
        beobachtung: t('Er ist 2-zählig: Drehung um 180° um den Ursprung, gefolgt von der Translation um <i>a</i>. Er liegt in der Mitte der Translation.', 'It is 2-fold: a rotation by 180° about the origin, followed by the translation by <i>a</i>. It lies in the middle of the translation.'),
        erklaerung: t('Eine Elementarzelle von <i>p</i>6 enthält deshalb drei Sorten Drehpunkte: 6-zählige auf den Ecken, 3-zählige in den Mitten der beiden gleichseitigen Dreiecke der Zelle, bei (⅓, ⅔) und (⅔, ⅓), 2-zählige auf den Kantenmitten und in der Zellmitte.', 'A unit cell of <i>p</i>6 therefore contains three kinds of rotation points: 6-fold at the corners, 3-fold at the centres of the two equilateral triangles of the cell, at (⅓, ⅔) and (⅔, ⅓), and 2-fold at the edge midpoints and the cell centre.'),
        skript: 'verknuepfung',
      },
    ],
  },
  {
    id: 'punktgruppe', modus: 'eg', kapitel: 5, titel: t('Punktgruppe einer Ebenengruppe', 'Point group of a plane group'),
    schritte: [
      {
        frage: t('<i>pg</i> hat keine einzige Spiegellinie, nur Gleitspiegellinien. Welche Punktgruppe hat <i>pg</i>?', '<i>pg</i> has not a single mirror line, only glide lines. What is the point group of <i>pg</i>?'),
        vermutung: [t('1, weil es keine Spiegellinie gibt', '1, because there is no mirror line'), '<i>m</i>', '<i>g</i>'], richtig: 1,
        handlung: { text: t('<i>pg</i> zeigen', 'Show <i>pg</i>'), hash: '#m=eg&g=pg' },
        beobachtung: t('Die Kenndaten unter den Tafeln nennen die Punktgruppe <i>m</i>.', 'The key data below the panels name the point group <i>m</i>.'),
        erklaerung: t('Die Punktgruppe enthält die Operationen ohne ihre Verschiebungen. Ohne die Verschiebung um <i>b</i>/2 wird aus der Gleitspiegelung eine Spiegelung. Für die Punktgruppe zählt nur die Richtung eines Elements, nicht seine Lage und nicht die Gleitkomponente; ein Symbol <i>g</i> gibt es in Punktgruppen deshalb nicht.', 'The point group contains the operations without their shifts. Without the shift by <i>b</i>/2 the glide reflection becomes a reflection. For the point group only the direction of an element counts, not its position and not the glide component; hence there is no symbol <i>g</i> in point groups.'),
        skript: 'punktgruppe-system',
      },
      {
        frage: t('Und die Punktgruppe von <i>p</i>4<i>gm</i>?', 'And the point group of <i>p</i>4<i>gm</i>?'),
        vermutung: [t('4<i>mm</i>', '4<i>mm</i>'), '4', '4<i>m</i>'], richtig: 0,
        handlung: { text: t('<i>p</i>4<i>gm</i> zeigen', 'Show <i>p</i>4<i>gm</i>'), hash: '#m=eg&g=p4gm' },
        beobachtung: t('Die Kenndaten nennen 4<i>mm</i>.', 'The key data name 4<i>mm</i>.'),
        erklaerung: t('Aus dem Symbol: Zellbuchstaben weglassen und jedes <i>g</i> durch <i>m</i> ersetzen. Eine Punktgruppe 4<i>m</i> gibt es nicht: Eine Drehung um 90° und eine Spiegelung ergeben zusammen eine Spiegelung an einer Linie unter 45° zur ersten; es gibt also immer zwei Sorten Spiegellinien.', 'From the symbol: drop the cell letter and replace every <i>g</i> by <i>m</i>. There is no point group 4<i>m</i>: a rotation by 90° and a reflection together give a reflection in a line at 45° to the first; so there are always two kinds of mirror lines.'),
        skript: 'punktgruppe-system',
      },
    ],
  },
  {
    id: 'p3m1-p31m', modus: 'eg', kapitel: 5, titel: t('<i>p</i>3<i>m</i>1 oder <i>p</i>31<i>m</i>', '<i>p</i>3<i>m</i>1 or <i>p</i>31<i>m</i>'),
    schritte: [
      {
        frage: t('<i>p</i>31<i>m</i> hat 3-zählige Drehpunkte und Spiegellinien. Liegen alle 3-zähligen Drehpunkte auf Spiegellinien?', '<i>p</i>31<i>m</i> has 3-fold rotation points and mirror lines. Do all 3-fold rotation points lie on mirror lines?'),
        vermutung: [t('Ja, alle', 'Yes, all of them'), t('Nein, nur ein Teil', 'No, only some')], richtig: 1,
        handlung: { text: t('<i>p</i>31<i>m</i> zeigen', 'Show <i>p</i>31<i>m</i>'), hash: '#m=eg&g=p31m' },
        beobachtung: t('Nur die Drehpunkte auf den Ecken liegen auf Spiegellinien. Die beiden im Innern der Zelle, bei (⅓, ⅔) und (⅔, ⅓), liegen auf keiner.', 'Only the rotation points at the corners lie on mirror lines. The two inside the cell, at (⅓, ⅔) and (⅔, ⅓), lie on none.'),
        erklaerung: t('Die Spiegellinien von <i>p</i>31<i>m</i> laufen entlang der Zellkanten und der kurzen Diagonalen; die Drehpunkte im Innern liegen zwischen ihnen.', 'The mirror lines of <i>p</i>31<i>m</i> run along the cell edges and the short diagonals; the rotation points inside lie between them.'),
        skript: 'symbol',
      },
      {
        frage: t('Und in <i>p</i>3<i>m</i>1?', 'And in <i>p</i>3<i>m</i>1?'),
        vermutung: [t('Ja, alle', 'Yes, all of them'), t('Nein, nur ein Teil', 'No, only some')], richtig: 0,
        handlung: { text: t('<i>p</i>3<i>m</i>1 zeigen', 'Show <i>p</i>3<i>m</i>1'), hash: '#m=eg&g=p3m1' },
        beobachtung: t('Alle drei Sorten von 3-zähligen Drehpunkten liegen auf Schnittpunkten von Spiegellinien.', 'All three kinds of 3-fold rotation points lie on intersections of mirror lines.'),
        erklaerung: t('Daran unterscheidet man die beiden Gruppen, auch im Flussdiagramm zur Bestimmung der Ebenengruppe mit der Leitfrage „Gibt es einen Drehpunkt, der auf keiner Spiegellinie liegt?“ Im Symbol zeigt es die Stelle des <i>m</i>: Die Spiegellinien von <i>p</i>3<i>m</i>1 stehen senkrecht auf den Zellkanten, die von <i>p</i>31<i>m</i> laufen entlang.', 'This tells the two groups apart, also in the flow chart for determining the plane group, with the guiding question “Is there a rotation point that lies on no mirror line?” In the symbol it shows in the position of the <i>m</i>: the mirror lines of <i>p</i>3<i>m</i>1 are perpendicular to the cell edges, those of <i>p</i>31<i>m</i> run along them.'),
        skript: 'leitfragen',
      },
    ],
  },
  {
    id: 'gleitspiegel', modus: 'eg', kapitel: 5, titel: t('Spiegellinie oder Gleitspiegellinie', 'Mirror line or glide line'),
    schritte: [
      {
        frage: t('In <i>p</i>4<i>gm</i> gehen durch jeden 4-zähligen Drehpunkt zwei diagonale Linien. Sind es Spiegellinien?', 'In <i>p</i>4<i>gm</i> two diagonal lines pass through every 4-fold rotation point. Are they mirror lines?'),
        vermutung: [t('Ja, Spiegellinien', 'Yes, mirror lines'), t('Nein, Gleitspiegellinien', 'No, glide lines')], richtig: 1,
        handlung: { text: t('<i>p</i>4<i>gm</i> zeigen', 'Show <i>p</i>4<i>gm</i>'), hash: '#m=eg&g=p4gm' },
        beobachtung: t('Gleitspiegellinien (gestrichelt). Die Spiegellinien (durchgezogen) gehen nur durch die 2-zähligen Drehpunkte.', 'Glide lines (dashed). The mirror lines (solid) pass only through the 2-fold rotation points.'),
        erklaerung: t('Darin unterscheidet sich <i>p</i>4<i>gm</i> von <i>p</i>4<i>mm</i>, wo durch jeden 4-zähligen Drehpunkt Spiegellinien gehen.', 'This is how <i>p</i>4<i>gm</i> differs from <i>p</i>4<i>mm</i>, where mirror lines pass through every 4-fold rotation point.'),
        skript: 'symbol',
      },
    ],
  },
  {
    id: 'lage', modus: 'eg', kapitel: 6, titel: t('Allgemeine und spezielle Lage', 'General and special position'),
    schritte: [
      {
        frage: t('In <i>p</i>4<i>mm</i> liegen die Bilder eines Objekts in allgemeiner Lage an 8 Stellen je Elementarzelle. An wie vielen Stellen liegen sie, wenn das Objekt auf einer Spiegellinie liegt?', 'In <i>p</i>4<i>mm</i> the images of an object at a general position lie at 8 places per unit cell. At how many places do they lie if the object is on a mirror line?'),
        vermutung: [t('an 8', 'at 8'), t('an 4', 'at 4'), t('an 2', 'at 2')], richtig: 1,
        handlung: { text: t('Objekt auf eine Spiegellinie setzen', 'Put the object on a mirror line'), hash: '#m=eg&g=p4mm&x=1/5&y=1/5' },
        beobachtung: t('An 4 Stellen, alle auf den diagonalen Spiegellinien: An jeder liegen das Fähnchen und sein Spiegelbild übereinander.', 'At 4 places, all on the diagonal mirror lines: at each the flag and its mirror image lie on top of each other.'),
        erklaerung: t('Die Spiegelung hält das Objekt fest, seine Lagesymmetrie ist <i>m</i>. Zähligkeit mal Ordnung der Lagesymmetrie ergibt die 8 Operationen je Zelle: 4 · 2 = 8.', 'The reflection leaves the object in place, its site symmetry is <i>m</i>. Multiplicity times order of the site symmetry gives the 8 operations per cell: 4 · 2 = 8.'),
        skript: 'allgemein-speziell',
      },
      {
        frage: t('Und wenn das Objekt auf dem 4-zähligen Drehpunkt in der Mitte der Zelle liegt, durch den vier Spiegellinien gehen?', 'And if the object lies on the 4-fold rotation point in the middle of the cell, through which four mirror lines pass?'),
        vermutung: [t('an 4', 'at 4'), t('an 2', 'at 2'), t('an einer', 'at one')], richtig: 2,
        handlung: { text: t('Objekt auf den Drehpunkt setzen', 'Put the object on the rotation point'), hash: '#m=eg&g=p4mm&x=1/2&y=1/2' },
        beobachtung: t('An einer Stelle: Alle 8 Bilder liegen übereinander, denn alle 8 Operationen halten das Objekt fest.', 'At one place: all 8 images lie on top of each other, since all 8 operations leave the object in place.'),
        erklaerung: t('Lagesymmetrie 4<i>mm</i> mit 8 Operationen, also 8 / 8 = 1.', 'Site symmetry 4<i>mm</i> with 8 operations, so 8 / 8 = 1.'),
        skript: 'wyckoff',
      },
    ],
  },
  {
    id: 'ae', modus: 'eg', kapitel: 6, titel: t('Asymmetrische Einheit', 'Asymmetric unit'),
    schritte: [
      {
        frage: t('Welcher Teil der Elementarzelle von <i>p</i>4<i>mm</i> genügt, damit die Operationen der Gruppe daraus das ganze Muster erzeugen?', 'What part of the unit cell of <i>p</i>4<i>mm</i> is enough for the operations of the group to generate the whole pattern from it?'),
        vermutung: [t('ein Viertel', 'a quarter'), t('ein Achtel', 'an eighth'), t('ein Sechzehntel', 'a sixteenth')], richtig: 1,
        handlung: { text: t('Asymmetrische Einheit einblenden', 'Show the asymmetric unit'), hash: '#m=eg&g=p4mm&ae=1' },
        beobachtung: t('Ein Achtel der Zelle, ein Dreieck.', 'One eighth of the cell, a triangle.'),
        erklaerung: t('Die Gruppe hat 8 Operationen je Zelle; ihre Bilder der asymmetrischen Einheit füllen die Zelle ohne Lücken und Überlappungen.', 'The group has 8 operations per cell; their images of the asymmetric unit fill the cell without gaps or overlaps.'),
        skript: 'asymmetrische-einheit',
      },
      {
        frage: t('Die Punktgruppe von <i>c</i>2<i>mm</i> hat nur 4 Operationen. Welcher Teil der konventionellen, zentrierten Zelle ist die asymmetrische Einheit?', 'The point group of <i>c</i>2<i>mm</i> has only 4 operations. What part of the conventional, centred cell is the asymmetric unit?'),
        vermutung: [t('ein Viertel', 'a quarter'), t('ein Achtel', 'an eighth')], richtig: 1,
        handlung: { text: t('<i>c</i>2<i>mm</i> zeigen', 'Show <i>c</i>2<i>mm</i>'), hash: '#m=eg&g=c2mm&ae=1' },
        beobachtung: t('Ein Achtel der konventionellen Zelle.', 'One eighth of the conventional cell.'),
        erklaerung: t('Die Zentrierung verdoppelt die Operationen je Zelle: 4 · 2 = 8.', 'Centring doubles the operations per cell: 4 · 2 = 8.'),
        skript: 'zentriert',
      },
    ],
  },
  // ------------------------------------------------------------------ Modus „Gitter und Basis“
  {
    id: 'gitterpunkte', modus: 'struktur', kapitel: 1, titel: t('Gitterpunkte in der Zelle zählen', 'Counting the lattice points in the cell'),
    schritte: [
      {
        frage: t('Im rechteckig zentrierten Gitter liegt ein Gitterpunkt auf jeder Ecke der konventionellen Zelle und einer in ihrer Mitte. Wie viele Gitterpunkte gehören zur Zelle?', 'In the centred rectangular lattice there is a lattice point at every corner of the conventional cell and one at its centre. How many lattice points belong to the cell?'),
        vermutung: ['1', '2', '5'], richtig: 1,
        handlung: { text: t('Zentriertes Gitter laden', 'Load the centred lattice'), hash: '#m=struktur&v=zentriert&sel=0&sbind=0' },
        beobachtung: t('Auf und in der Zelle liegen fünf Punkte: vier auf den Ecken, einer in der Mitte. Die Kenndaten nennen 2 Gitterpunkte in der Zelle.', 'Five points lie on and in the cell: four at the corners, one in the middle. The key data name 2 lattice points in the cell.'),
        erklaerung: t('Ein Punkt auf einer Ecke gehört zu vier Zellen und zählt zu einem Viertel, einer im Innern ganz: 4 · ¼ + 1 = 2. Die zentrierte Zelle ist deshalb doppelt so gross wie eine primitive.', 'A point at a corner belongs to four cells and counts a quarter, one inside counts fully: 4 · ¼ + 1 = 2. The centred cell is therefore twice as large as a primitive one.'),
        skript: 'elementarzelle',
      },
    ],
  },
  {
    id: 'graphen', modus: 'struktur', kapitel: 1, titel: t('Atome und Gitterpunkte', 'Atoms and lattice points'),
    schritte: [
      {
        frage: t('Graphen besteht nur aus Kohlenstoffatomen. Liegt auf jedem Atom ein Gitterpunkt?', 'Graphene consists only of carbon atoms. Is there a lattice point on every atom?'),
        vermutung: ['Ja', t('Nein, die Zelle enthält zwei Atome', 'No, the cell contains two atoms')], richtig: 1,
        handlung: { text: t('Graphen laden', 'Load graphene'), hash: '#m=struktur&v=graphen' },
        beobachtung: t('Die Zelle enthält zwei Atome. Die Ebenengruppe ist <i>p</i>6<i>mm</i>.', 'The cell contains two atoms. The plane group is <i>p</i>6<i>mm</i>.'),
        erklaerung: t('Die Wabe ist kein Gitter: Die Verschiebung von einem Atom zu seinem Nachbarn bildet die Struktur nicht auf sich ab. Hexagonales Gitter mit zwei Atomen in der Basis.', 'The honeycomb is not a lattice: the shift from one atom to its neighbour does not map the structure onto itself. Hexagonal lattice with two atoms in the basis.'),
        skript: 'basis',
      },
    ],
  },
  {
    id: 'zentrierung', modus: 'struktur', kapitel: 1, titel: t('Gleiche Atome, zentrierte Zelle', 'Equal atoms, centred cell'),
    schritte: [
      {
        frage: t('Zwei Dreiecke verschiedener Farbe in einer rechteckigen Zelle. Welche Symmetrie bestimmt die App?', 'Two triangles of different colour in a rectangular cell. Which symmetry does the app determine?'),
        vermutung: [t('nur Spiegellinien (<i>pm</i>)', 'only mirror lines (<i>pm</i>)'), t('Spiegellinien und Drehpunkte (<i>p</i>2<i>mm</i>)', 'mirror lines and rotation points (<i>p</i>2<i>mm</i>)')], richtig: 0,
        handlung: { text: t('Dreiecksbeispiel laden', 'Load the triangle example'), hash: '#m=struktur&v=dreieck1' },
        beobachtung: t('<i>pm</i>: Spiegellinien, keine Drehpunkte.', '<i>pm</i>: mirror lines, no rotation points.'),
        erklaerung: t('Die Dreiecke sind spiegelsymmetrisch, aber nicht punktsymmetrisch; deshalb entstehen keine 2-zähligen Drehpunkte.', 'The triangles are mirror symmetric but not point symmetric; so no 2-fold rotation points arise.'),
        skript: 'basis-gitter',
      },
      {
        frage: t('Das Dreieck in der Mitte bekommt die Farbe des Eckdreiecks. Was geschieht?', 'The triangle in the middle is given the colour of the corner triangle. What happens?'),
        vermutung: [t('Nichts, es bleibt <i>pm</i>', 'Nothing, it stays <i>pm</i>'), t('Die Zelle wird zentriert (<i>cm</i>)', 'The cell becomes centred (<i>cm</i>)'), t('Es entstehen Drehpunkte', 'Rotation points appear')], richtig: 1,
        handlung: { text: t('Farbe angleichen', 'Match the colour'), hash: '#m=struktur&v=dreieck2' },
        beobachtung: t('<i>cm</i>: Die konventionelle Zelle ist zentriert, zwischen den Spiegellinien liegen Gleitspiegellinien.', '<i>cm</i>: the conventional cell is centred, glide lines lie between the mirror lines.'),
        erklaerung: t('Das mittlere Dreieck ist jetzt eine verschobene Kopie des Eckdreiecks: eine zusätzliche Translation um (½, ½).', 'The middle triangle is now a shifted copy of the corner triangle: an additional translation by (½, ½).'),
        skript: 'zentriert',
      },
    ],
  },
  {
    id: 'erniedrigen', modus: 'struktur', kapitel: 3, titel: t('Motive entfernen', 'Removing motifs'),
    schritte: [
      {
        frage: t('Vier Fähnchen je Zelle, um die Zellmitte jeweils um 90° gedreht. Welche Ebenengruppe hat das Muster?', 'Four flags per cell, each rotated by 90° about the cell centre. Which plane group does the pattern have?'),
        vermutung: ['<i>p</i>4', t('<i>p</i>4<i>mm</i>', '<i>p</i>4<i>mm</i>'), '<i>p</i>2'], richtig: 0,
        handlung: { text: t('Muster laden', 'Load the pattern'), hash: '#m=struktur&v=quadratisch&ba=1&gamma=90&basis=fahne,0,3/10,1/5,0;fahne,0,4/5,3/10,270;fahne,0,7/10,4/5,180;fahne,0,1/5,7/10,90&sae=1' },
        beobachtung: t('<i>p</i>4: 4-zählige Drehpunkte in der Zellmitte und auf den Ecken, 2-zählige auf den Kantenmitten, keine Spiegellinien. Die asymmetrische Einheit ist ein Viertel der Zelle.', '<i>p</i>4: 4-fold rotation points at the cell centre and at the corners, 2-fold ones at the edge midpoints, no mirror lines. The asymmetric unit is a quarter of the cell.'),
        erklaerung: t('Fähnchen haben keine eigene Symmetrie; Spiegellinien gibt es deshalb nur, wenn auch Spiegelbilder vorkommen. Hier sind alle Fähnchen nur gedreht.', 'Flags have no symmetry of their own; so there are mirror lines only if mirror images also occur. Here all flags are only rotated.'),
        skript: 'gitter-und-motiv',
      },
      {
        frage: t('Nun entfernt man die beiden Fähnchen, deren Stange waagrecht liegt. Was bleibt von der Symmetrie?', 'Now the two flags whose pole is horizontal are removed. What remains of the symmetry?'),
        vermutung: [t('<i>p</i>4 bleibt', '<i>p</i>4 remains'), t('2-zählige Drehpunkte (<i>p</i>2)', '2-fold rotation points (<i>p</i>2)'), t('nur Translationen (<i>p</i>1)', 'only translations (<i>p</i>1)')], richtig: 1,
        handlung: { text: t('Zwei Fähnchen entfernen', 'Remove two flags'), hash: '#m=struktur&v=quadratisch&ba=1&gamma=90&basis=fahne,0,3/10,1/5,0;fahne,0,7/10,4/5,180&sae=1' },
        beobachtung: t('<i>p</i>2: Die 4-zähligen Drehpunkte sind nur noch 2-zählig. Die Zelle bleibt gleich gross, die asymmetrische Einheit wird doppelt so gross, die halbe Zelle.', '<i>p</i>2: the 4-fold rotation points are now only 2-fold. The cell stays the same size, the asymmetric unit becomes twice as large, half the cell.'),
        erklaerung: t('Die beiden verbleibenden Fähnchen gehen durch eine Drehung um 180° um die Zellmitte auseinander hervor; diese Drehung bleibt eine Symmetrieoperation, die um 90° nicht. Weniger Motive heisst also nicht keine Symmetrie: Es bleibt eine Untergruppe.', 'The two remaining flags are related by a rotation by 180° about the cell centre; this rotation stays a symmetry operation, the one by 90° does not. So fewer motifs do not mean no symmetry: a subgroup remains.'),
        skript: 'gitter-und-motiv',
      },
    ],
  },
  {
    id: 'metrik', modus: 'struktur', kapitel: 3, titel: t('Quadratische Metrik, rechteckiges System', 'Square metric, rectangular system'),
    schritte: [
      {
        frage: t('Im Läuferverband sind die kürzesten Translationen gleich lang und stehen senkrecht aufeinander: Das Gitter hat die Metrik eines quadratischen Gitters. Hat der Verband deshalb 4-zählige Drehpunkte?', 'In the running bond the shortest translations have equal length and are perpendicular to each other: the lattice has the metric of a square lattice. Does the bond therefore have 4-fold rotation points?'),
        vermutung: [t('Ja, die Gruppe ist <i>p</i>4<i>mm</i>', 'Yes, the group is <i>p</i>4<i>mm</i>'), t('Nein, er bleibt <i>c</i>2<i>mm</i>', 'No, it stays <i>c</i>2<i>mm</i>')], richtig: 1,
        handlung: { text: t('Läuferverband mit Elementen zeigen', 'Show the running bond with elements'), hash: '#m=struktur&v=laeufer' },
        beobachtung: t('<i>c</i>2<i>mm</i>: nur 2-zählige Drehpunkte. Auch die konventionelle Zelle ist quadratisch, weil die Steine samt Fuge doppelt so lang wie breit sind.', '<i>c</i>2<i>mm</i>: only 2-fold rotation points. The conventional cell is square too, because the bricks including the joint are twice as long as they are wide.'),
        erklaerung: t('Das Kristallsystem folgt aus der Symmetrie, nicht aus der Metrik. Ein Ziegel ist zu einer Drehung um 90° nicht symmetrisch; die Metrik allein erzeugt keine 4-zähligen Drehpunkte.', 'The crystal system follows from the symmetry, not from the metric. A brick is not symmetric under a rotation by 90°; the metric alone does not create 4-fold rotation points.'),
        skript: 'gitter-und-motiv',
      },
    ],
  },
  {
    id: 'drehen', modus: 'struktur', kapitel: 4, titel: t('Motiv drehen', 'Rotating a motif'),
    schritte: [
      {
        frage: t('Zwei gleiche Dreiecke in einer rechteckigen Zelle, bei (0, 0) und (½, ½), beide mit der Spitze entlang <i>b</i>: <i>cm</i>. Nun wird das Dreieck in der Mitte um 180° gedreht. Was entsteht?', 'Two equal triangles in a rectangular cell, at (0, 0) and (½, ½), both with the tip along <i>b</i>: <i>cm</i>. Now the triangle in the middle is rotated by 180°. What arises?'),
        vermutung: [t('Drehpunkte und Gleitspiegellinien quer zu den Spiegellinien', 'Rotation points and glide lines across the mirror lines'), t('Keine Symmetrie mehr ausser Translationen', 'No symmetry except translations')], richtig: 0,
        handlung: { text: t('Um 180° drehen', 'Rotate by 180°'), hash: '#m=struktur&v=dreieck3' },
        beobachtung: t('<i>p</i>2<i>mg</i>: 2-zählige Drehpunkte und Gleitspiegellinien senkrecht zu den Spiegellinien.', '<i>p</i>2<i>mg</i>: 2-fold rotation points and glide lines perpendicular to the mirror lines.'),
        erklaerung: t('Hineingesteckt hat man sie nicht: Sie folgen aus Spiegelung und Translation. Der Ursprung der konventionellen Zelle wandert auf einen Drehpunkt.', 'They were not put in: they follow from reflection and translation. The origin of the conventional cell moves to a rotation point.'),
        skript: 'verknuepfung',
      },
    ],
  },
  {
    id: 'versatz', modus: 'struktur', kapitel: 7, titel: t('Versetzte Reihen', 'Offset rows'),
    schritte: [
      {
        frage: t('Ziegel ohne Versatz haben <i>p</i>2<i>mm</i>. Jede zweite Reihe wird um eine halbe Steinlänge versetzt. Bleiben die senkrechten Spiegellinien durch die Steinmitten?', 'Bricks without offset have <i>p</i>2<i>mm</i>. Every second row is offset by half a brick length. Do the vertical mirror lines through the brick centres remain?'),
        vermutung: [t('Ja, die Zelle wird zentriert (<i>c</i>2<i>mm</i>)', 'Yes, the cell becomes centred (<i>c</i>2<i>mm</i>)'), t('Nein, es bleiben nur Drehpunkte (<i>p</i>2)', 'No, only rotation points remain (<i>p</i>2)')], richtig: 0,
        handlung: { text: t('Läuferverband laden', 'Load the running bond'), hash: '#m=struktur&v=laeufer' },
        beobachtung: t('<i>c</i>2<i>mm</i>: Die Spiegellinien bleiben, dazu kommen Gleitspiegellinien entlang der waagrechten Fugen.', '<i>c</i>2<i>mm</i>: the mirror lines remain, and glide lines along the horizontal joints are added.'),
        erklaerung: t('Eine Steinmitte der versetzten Reihe liegt genau über einer Fuge der Reihe darunter; die Spiegelung an der senkrechten Linie durch sie passt zu beiden Reihen.', 'A brick centre of the offset row lies exactly above a joint of the row below; the reflection in the vertical line through it suits both rows.'),
        skript: 'mauerwerk',
      },
      {
        frage: t('Und wenn jede Reihe gegen die vorige um ein Drittel einer Steinlänge versetzt ist, immer in dieselbe Richtung?', 'And if every row is offset against the previous one by a third of a brick length, always in the same direction?'),
        vermutung: [t('Es bleibt <i>c</i>2<i>mm</i>', 'It stays <i>c</i>2<i>mm</i>'), t('Die Spiegellinien verschwinden (<i>p</i>2)', 'The mirror lines vanish (<i>p</i>2)')], richtig: 1,
        handlung: { text: t('Um ein Drittel versetzen', 'Offset by one third'), hash: '#m=struktur&v=drittel' },
        beobachtung: t('<i>p</i>2: keine Spiegellinien mehr, nur 2-zählige Drehpunkte.', '<i>p</i>2: no more mirror lines, only 2-fold rotation points.'),
        erklaerung: t('Eine Spiegelung, senkrecht oder waagrecht, würde die Richtung des Versatzes umkehren; die Reihen sind aber alle in dieselbe Richtung versetzt. Es bleiben nur Drehungen um 180°, etwa um die Steinmitten.', 'A reflection, vertical or horizontal, would reverse the direction of the offset; but all rows are offset in the same direction. Only rotations by 180° remain, e.g. about the brick centres.'),
        skript: 'mauerwerk',
      },
    ],
  },
  {
    id: 'farbe', modus: 'struktur', kapitel: 8, titel: t('Farbe gehört zum Muster', 'Colour belongs to the pattern'),
    schritte: [
      {
        frage: t('Eine Bienenwabe aus zwei Sorten Atomen im Wechsel (h-BN). Ist die Mitte eines Sechsecks ein 6-zähliger Drehpunkt?', 'A honeycomb of two kinds of atoms in turn (h-BN). Is the centre of a hexagon a 6-fold rotation point?'),
        vermutung: [t('Ja, 6-zählig', 'Yes, 6-fold'), t('Nein, nur 3-zählig', 'No, only 3-fold')], richtig: 1,
        handlung: { text: t('h-BN laden', 'Load h-BN'), hash: '#m=struktur&v=hbn' },
        beobachtung: t('<i>p</i>3<i>m</i>1: Die Sechseckmitten sind 3-zählige Drehpunkte.', '<i>p</i>3<i>m</i>1: the hexagon centres are 3-fold rotation points.'),
        erklaerung: t('Eine Drehung um 60° bringt Atome der einen Sorte auf die der anderen. Sie gehört deshalb nicht zur Symmetrie, die um 120° schon.', 'A rotation by 60° takes atoms of one kind to those of the other. So it is not part of the symmetry, the one by 120° is.'),
        skript: 'fehler',
      },
      {
        frage: t('Und wenn beide Sorten gleich sind, wie bei Graphen?', 'And if both kinds are equal, as in graphene?'),
        vermutung: [t('Es bleibt <i>p</i>3<i>m</i>1', 'It stays <i>p</i>3<i>m</i>1'), t('Es wird <i>p</i>6<i>mm</i>', 'It becomes <i>p</i>6<i>mm</i>')], richtig: 1,
        handlung: { text: t('Graphen laden', 'Load graphene'), hash: '#m=struktur&v=graphen' },
        beobachtung: t('<i>p</i>6<i>mm</i>: Die Sechseckmitten sind jetzt 6-zählig.', '<i>p</i>6<i>mm</i>: the hexagon centres are now 6-fold.'),
        erklaerung: t('Wer beim Bestimmen die Farbe übersieht, kommt zu dieser höheren Symmetrie. Farben unterscheiden Motive; sie gehören zum Muster.', 'If you overlook the colour when determining, you arrive at this higher symmetry. Colours distinguish motifs; they belong to the pattern.'),
        skript: 'fehler',
      },
    ],
  },
  // ------------------------------------------------------------------ Modus „Muster entwerfen“
  {
    id: 'entwurf-gitter', modus: 'entwurf', kapitel: 3, titel: t('Ein Atom in <i>p</i>1', 'One atom in <i>p</i>1'),
    schritte: [
      {
        frage: t('Gewählt ist <i>p</i>1, die Gruppe nur aus Translationen. In der Mitte der Zelle, bei (½, ½), sitzt ein Atom.', 'Chosen is <i>p</i>1, the group of translations only. In the middle of the cell, at (½, ½), sits one atom.'),
        handlung: { text: t('Atom in <i>p</i>1 setzen', 'Place an atom in <i>p</i>1'), hash: '#m=entwurf&g=p1&basis=atom,0,1/2,1/2,0' },
        beobachtung: t('Ein Atom je Zelle, keine Symmetrieelemente: Die App zeigt die gewählte Gruppe <i>p</i>1.', 'One atom per cell, no symmetry elements: the app shows the chosen group <i>p</i>1.'),
        skript: 'gitter-und-motiv',
      },
      {
        frage: t('Hat dieses Muster ausser den Translationen weitere Symmetrie? Zum Prüfen wählt man <i>p</i>2 und lässt das Atom, wo es ist.', 'Does this pattern have further symmetry besides the translations? To check, choose <i>p</i>2 and leave the atom where it is.'),
        vermutung: [t('nein, nur Translationen', 'no, only translations'), t('ja, 2-zählige Drehpunkte', 'yes, 2-fold rotation points'), t('ja, Spiegellinien', 'yes, mirror lines')], richtig: 1,
        handlung: { text: t('<i>p</i>2 wählen', 'Choose <i>p</i>2'), hash: '#m=entwurf&g=p2&basis=atom,0,1/2,1/2,0' },
        beobachtung: t('Das Muster bleibt gleich: ein Atom je Zelle. Die App zeigt jetzt 2-zählige Drehpunkte, auf dem Atom, auf den Ecken und auf den Kantenmitten. Die Kenndaten nennen die Lage 1<i>d</i>.', 'The pattern stays the same: one atom per cell. The app now shows 2-fold rotation points, on the atom, at the corners and at the edge midpoints. The key data name the position 1<i>d</i>.'),
        erklaerung: t('Jedes Gitter hat 2-zählige Drehpunkte auf den Gitterpunkten, den Kantenmitten und den Zellmitten. Ein rundes Atom hat selbst jede Symmetrie und nimmt dem Gitter keine davon. Das Muster hatte also schon in <i>p</i>1 die Symmetrie <i>p</i>2; die App zeigt im Entwurf nur die gewählte Gruppe, sie bestimmt die Symmetrie nicht.', 'Every lattice has 2-fold rotation points at the lattice points, the edge midpoints and the cell centres. A round atom has every symmetry itself and takes none of them away from the lattice. So the pattern already had the symmetry <i>p</i>2 in <i>p</i>1; in the design the app shows only the chosen group, it does not determine the symmetry.'),
        skript: 'gitter-und-motiv',
      },
    ],
  },
  {
    id: 'entwurf-lage', modus: 'entwurf', kapitel: 6, titel: t('Motiv auf einem Drehpunkt', 'Motif on a rotation point'),
    schritte: [
      {
        frage: t('In <i>p</i>4 sitzt ein Fähnchen mit dem Fuss auf dem 4-zähligen Drehpunkt in der Zellmitte. Wie viele verschiedene Fähnchen liegen dort?', 'In <i>p</i>4 a flag sits with its foot on the 4-fold rotation point in the cell centre. How many different flags lie there?'),
        vermutung: ['1', '2', '4'], richtig: 2,
        handlung: { text: t('Fähnchen auf den Drehpunkt setzen', 'Put the flag on the rotation point'), hash: '#m=entwurf&g=p4&basis=fahne,0,1/2,1/2,0' },
        beobachtung: t('Vier Fähnchen mit gemeinsamem Fuss, je um 90° gedreht. Die Kenndaten nennen sie „überlagert“.', 'Four flags with a common foot, each rotated by 90°. The key data call them “superimposed”.'),
        erklaerung: t('Die Lage 1<i>b</i> hat die Lagesymmetrie 4. Ein Motiv erscheint dort nur einmal, wenn es selbst 4-zählig ist; das Fähnchen ist es nicht (in einem Kristall wäre das eine Fehlordnung).', 'The position 1<i>b</i> has the site symmetry 4. A motif appears there only once if it is itself 4-fold; the flag is not (in a crystal this would be disorder).'),
        skript: 'punktlagen',
      },
      {
        frage: t('Und wenn statt des Fähnchens ein Windrad mit vier Flügeln auf dem Drehpunkt sitzt?', 'And if a pinwheel with four blades sits on the rotation point instead of the flag?'),
        vermutung: [t('Vier Windräder übereinander', 'Four pinwheels on top of each other'), t('Ein Windrad', 'One pinwheel'), t('Vier Windräder nebeneinander', 'Four pinwheels side by side')], richtig: 1,
        handlung: { text: t('Windrad auf den Drehpunkt setzen', 'Put the pinwheel on the rotation point'), hash: '#m=entwurf&g=p4&basis=w4,0,1/2,1/2,0' },
        beobachtung: t('Ein Windrad, keine überlagerten Bilder.', 'One pinwheel, no superimposed images.'),
        erklaerung: t('Das Windrad hat die Symmetrie 4, genau die Lagesymmetrie von 1<i>b</i>. Seine vier Bilder fallen zusammen.', 'The pinwheel has the symmetry 4, exactly the site symmetry of 1<i>b</i>. Its four images coincide.'),
        skript: 'punktlagen',
      },
    ],
  },
  {
    id: 'entwurf-gruppen', modus: 'entwurf', kapitel: 6, titel: t('Dasselbe Motiv, andere Gruppe', 'Same motif, different group'),
    schritte: [
      {
        frage: t('In <i>p</i>4 steht ein Fähnchen in allgemeiner Lage. Wie viele Fähnchen erscheinen je Zelle?', 'In <i>p</i>4 there is a flag at a general position. How many flags appear per cell?'),
        vermutung: ['1', '4', '8'], richtig: 1,
        handlung: { text: t('Fähnchen in <i>p</i>4 setzen', 'Place a flag in <i>p</i>4'), hash: '#m=entwurf&g=p4&basis=fahne,0,2/5,1/10,0' },
        beobachtung: t('Vier Fähnchen, je um 90° gedreht.', 'Four flags, each rotated by 90°.'),
        erklaerung: t('<i>p</i>4 hat vier Operationen je Zelle; in allgemeiner Lage macht jede ein eigenes Bild.', '<i>p</i>4 has four operations per cell; at a general position each makes its own image.'),
        skript: 'punktlagen',
      },
      {
        frage: t('Nun wählt man <i>p</i>4<i>mm</i>; das Fähnchen bleibt, wo es ist. Wie viele Fähnchen erscheinen jetzt je Zelle?', 'Now choose <i>p</i>4<i>mm</i>; the flag stays where it is. How many flags appear per cell now?'),
        vermutung: ['4', '8', '16'], richtig: 1,
        handlung: { text: t('<i>p</i>4<i>mm</i> wählen', 'Choose <i>p</i>4<i>mm</i>'), hash: '#m=entwurf&g=p4mm&basis=fahne,0,2/5,1/10,0' },
        beobachtung: t('Acht Fähnchen: die vier Drehbilder und ihre Spiegelbilder.', 'Eight flags: the four rotated images and their mirror images.'),
        erklaerung: t('<i>p</i>4<i>mm</i> hat acht Operationen je Zelle, doppelt so viele wie <i>p</i>4. Dasselbe Motiv ergibt in einer anderen Gruppe ein anderes Muster.', '<i>p</i>4<i>mm</i> has eight operations per cell, twice as many as <i>p</i>4. The same motif gives a different pattern in another group.'),
        skript: 'punktlagen',
      },
    ],
  },
  {
    id: 'entwurf-gleitlinie', modus: 'entwurf', kapitel: 6, titel: t('Atom auf der Gleitspiegellinie', 'Atom on the glide line'),
    schritte: [
      {
        frage: t('In <i>pm</i> sitzt ein Atom auf der Spiegellinie bei <i>x</i> = ½. Wie viele Atome gibt es je Zelle?', 'In <i>pm</i> an atom sits on the mirror line at <i>x</i> = ½. How many atoms are there per cell?'),
        vermutung: ['1', '2'], richtig: 0,
        handlung: { text: t('Atom auf die Spiegellinie setzen', 'Put an atom on the mirror line'), hash: '#m=entwurf&g=pm&basis=atom,0,1/2,1/3,0&bind=0' },
        beobachtung: t('Ein Atom je Zelle: Atom und Spiegelbild fallen zusammen. Die Kenndaten nennen die Lage 1<i>b</i>.', 'One atom per cell: atom and mirror image coincide. The key data name the position 1<i>b</i>.'),
        erklaerung: t('Die Spiegelung hält das Atom fest; die Lage ist speziell, mit der Lagesymmetrie <i>m</i>.', 'The reflection leaves the atom in place; the position is special, with site symmetry <i>m</i>.'),
        skript: 'allgemein-speziell',
      },
      {
        frage: t('In <i>pg</i> liegt an dieser Stelle eine Gleitspiegellinie. Das Atom sitzt auf ihr, bei (½, ¼). Wie viele Atome gibt es je Zelle?', 'In <i>pg</i> there is a glide line at this place. The atom sits on it, at (½, ¼). How many atoms are there per cell?'),
        vermutung: ['1', '2'], richtig: 1,
        handlung: { text: t('Atom auf die Gleitspiegellinie setzen', 'Put an atom on the glide line'), hash: '#m=entwurf&g=pg&basis=atom,0,1/2,1/4,0&bind=0' },
        beobachtung: t('Zwei Atome, beide auf der Linie, um <i>b</i>/2 gegeneinander verschoben. Die Kenndaten nennen die Lage 2<i>a</i> mit der Lagesymmetrie 1.', 'Two atoms, both on the line, shifted by <i>b</i>/2 against each other. The key data name the position 2<i>a</i> with site symmetry 1.'),
        erklaerung: t('Die Gleitspiegelung bringt einen Punkt auf der Linie an eine andere Stelle, um die halbe Translation entlang der Linie verschoben; sie hält ihn nicht fest. Eine Gleitspiegellinie macht eine Lage deshalb nicht speziell. <i>pg</i> hat nur die allgemeine Lage.', 'The glide reflection takes a point on the line to another place, shifted by half the translation along the line; it does not leave it in place. So a glide line does not make a position special. <i>pg</i> has only the general position.'),
        skript: 'allgemein-speziell',
      },
    ],
  },
  {
    id: 'entwurf-zentriert', modus: 'entwurf', kapitel: 6, titel: t('Zentrierte Zelle, mehr Bilder', 'Centred cell, more images'),
    schritte: [
      {
        frage: t('Die Punktgruppe <i>m</i> von <i>cm</i> hat zwei Operationen. Ein Fähnchen steht in allgemeiner Lage. Wie viele Fähnchen liegen in der konventionellen Zelle?', 'The point group <i>m</i> of <i>cm</i> has two operations. A flag is at a general position. How many flags lie in the conventional cell?'),
        vermutung: ['2', '4', '8'], richtig: 1,
        handlung: { text: t('Fähnchen in <i>cm</i> setzen', 'Place a flag in <i>cm</i>'), hash: '#m=entwurf&g=cm&basis=fahne,0,2/5,1/3,0' },
        beobachtung: t('Vier Fähnchen: das Fähnchen und sein Spiegelbild, dazu beide um (½, ½) verschoben. Die Kenndaten nennen die Lage 4<i>b</i>.', 'Four flags: the flag and its mirror image, and both shifted by (½, ½). The key data name the position 4<i>b</i>.'),
        erklaerung: t('Die konventionelle Zelle von <i>cm</i> ist zentriert: Zu jedem Punkt gehört auch der um (½, ½) verschobene. Die zwei Operationen der Punktgruppe ergeben deshalb vier Punkte je Zelle; die allgemeine Lage ist 4-zählig.', 'The conventional cell of <i>cm</i> is centred: with every point comes the one shifted by (½, ½). So the two operations of the point group give four points per cell; the general position has multiplicity 4.'),
        skript: 'wyckoff',
      },
    ],
  },
  {
    id: 'entwurf-ausrichtung', modus: 'entwurf', kapitel: 6, titel: t('Spiegelsymmetrisch, aber quer', 'Mirror symmetric, but across'),
    schritte: [
      {
        frage: t('In <i>pm</i> sitzt ein gleichschenkliges Dreieck mit seiner Mitte auf der Spiegellinie bei <i>x</i> = ½, die Spitze quer zur Linie. Das Dreieck ist selbst spiegelsymmetrisch. Wie viele Dreiecke liegen an dieser Stelle?', 'In <i>pm</i> an isosceles triangle sits with its centre on the mirror line at <i>x</i> = ½, its tip across the line. The triangle is itself mirror symmetric. How many triangles lie at this place?'),
        vermutung: ['eines', t('zwei übereinander', 'two on top of each other')], richtig: 1,
        handlung: { text: t('Dreieck quer auf die Spiegellinie setzen', 'Put the triangle across the mirror line'), hash: '#m=entwurf&g=pm&basis=dreieck,0,1/2,1/3,0' },
        beobachtung: t('Zwei Dreiecke übereinander, die Spitzen in entgegengesetzte Richtungen. Die Kenndaten nennen sie „überlagert“.', 'Two triangles on top of each other, the tips in opposite directions. The key data call them “superimposed”.'),
        erklaerung: t('Die Spiegellinie der Gruppe bildet das Dreieck auf sein Spiegelbild ab. Liegt die eigene Spiegellinie des Dreiecks quer zu ihr, ist das Spiegelbild ein zweites Dreieck an derselben Stelle (in einem Kristall wäre das Fehlordnung).', 'The mirror line of the group maps the triangle onto its mirror image. If the triangle’s own mirror line is across it, the mirror image is a second triangle at the same place (in a crystal this would be disorder).'),
        skript: 'allgemein-speziell',
      },
      {
        frage: t('Nun wird das Dreieck um 90° gedreht; die Spitze zeigt entlang der Linie. Wie viele Dreiecke liegen jetzt dort?', 'Now the triangle is rotated by 90°; the tip points along the line. How many triangles lie there now?'),
        vermutung: ['eines', t('zwei übereinander', 'two on top of each other')], richtig: 0,
        handlung: { text: t('Dreieck um 90° drehen', 'Rotate the triangle by 90°'), hash: '#m=entwurf&g=pm&basis=dreieck,0,1/2,1/3,90' },
        beobachtung: t('Ein Dreieck.', 'One triangle.'),
        erklaerung: t('Jetzt liegt die Spiegellinie des Dreiecks auf der Spiegellinie der Gruppe; sein Spiegelbild fällt auf es selbst. Ein Motiv auf einer speziellen Lage muss mindestens deren Lagesymmetrie haben und passend ausgerichtet sein.', 'Now the mirror line of the triangle lies on the mirror line of the group; its mirror image falls on itself. A motif on a special position must have at least its site symmetry and be oriented accordingly.'),
        skript: 'allgemein-speziell',
      },
    ],
  },
];
