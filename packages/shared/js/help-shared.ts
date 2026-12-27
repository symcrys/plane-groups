// Shared texts of the help page (shared guide §5.3, #114): what is the same for all apps of the family. Data file
// (shared guide §9): literals only, HTML allowed. The app extends a text with `HelpData.addenda[id]` or leaves it out
// with `HelpData.without`; the mechanics are in js/help-page.ts.
//
// The help page explains how to operate the app, not the subject; for that it refers to the notes.

import { t } from './language.ts';
import type { HelpText } from './help-page.ts';

/** Overview: parts of the app and the family (a new app adds itself there, shared guide §10), after the purpose of the
 * app. */
export const OVERVIEW: readonly HelpText[] = [
  {
    id: 'parts',
    title: t('App, Skript, Quiz und Hilfe', 'App, notes, quiz and help'),
    text: t(`<p>Die <b>App</b> ist eine Werkbank: In der Seitenleiste wählt man, was dargestellt wird, die beiden Tafeln
      zeigen es, die Kenndaten darunter fassen zusammen, was man sieht. Das <b>Skript</b> erklärt die Begriffe und
      Konventionen; jede Abbildung öffnet mit „In der App öffnen“ genau diese Ansicht. Das <b>Quiz</b> übt die Lernziele
      des Skripts in drei Stufen, mit Rückmeldung, Link ins Skript und, wo sinnvoll, in die App. Die <b>Hilfe</b> (diese
      Seite) erklärt die Bedienung. Skript, Quiz und Hilfe („?“) stehen in der Kopfzeile der App.</p>`, `<p>The <b>app</b> is a workbench: in the sidebar you choose what is shown, the two panels show it, and the key
      data below them sum up what you see. The <b>notes</b> explain the terms and conventions; each figure opens exactly
      this view with “Open in the app”. The <b>quiz</b> practises the learning goals of the notes at three levels, with
      feedback, a link into the notes and, where useful, into the app. <b>Help</b> (this page) explains how to use it.
      Notes, quiz and help (“?”) are in the header of the app.</p>`),
  },
  {
    id: 'family',
    title: t('Die App-Familie', 'The family of apps'),
    text: t(`<p>Die App gehört zu einer Familie von Lern-Apps zur Kristallographie mit derselben Bedienung. Bisher sind
      es <a href="../stereography/">Stereographische Projektion</a> und <a href="../plane-groups/">Symmetrie in der Ebene</a>.
      Wo ein Thema in einer anderen App weitergeht, führt ein Link dorthin, z. B. von einer Ebenengruppe zu ihrer
      Punktgruppe im Stereogramm.</p>`, `<p>The app belongs to a family of learning apps for crystallography that are used in the same way. So far these
      are <a href="../stereography/">Stereographic Projection</a> and <a href="../plane-groups/">Symmetry in the Plane</a>.
      Where a topic continues in another app, a link leads there, for example from a plane group to its point group in
      the stereogram.</p>`),
  },
];

/** Operating concepts that apply in all apps (before those of the app). */
export const CONCEPTS: readonly HelpText[] = [
  {
    id: 'sidebar-panel',
    title: t('Seitenleiste, Tafeln und Kenndaten', 'Sidebar, panels and key data'),
    text: t(`<p>Die <b>Seitenleiste</b> sagt, <em>was</em> dargestellt ist: Gruppe, Objekt und seine Eigenschaften, Gitter,
      Darstellung. Was man <em>mit der Zeichnung tut</em>, steht in der <b>Tafel</b> oder nahe daran, etwa die Werkzeuge
      im Kopf der Tafel. Die <b>Legende</b> unter einer Zeichnung nennt ihre Zeichen und sagt, was ein Klick oder Tippen
      auf die Zeichnung bewirkt. Die <b>Kenndaten</b> unter den Tafeln fassen zusammen, was die Darstellung zeigt, auch
      als Text; Begriffe darin führen ins Skript.</p>`, `<p>The <b>sidebar</b> says <em>what</em> is shown: group, object and its properties, lattice, display. What you
      <em>do with the drawing</em> is in the <b>panel</b> or close to it, for example the tools in the header of the
      panel. The <b>legend</b> below a drawing names its symbols and says what a click or tap on the drawing does. The
      <b>key data</b> below the panels sum up what the view shows, also as text; terms in them lead into the notes.</p>`),
  },
  {
    id: 'sections',
    title: t('Abschnitte, Tooltips und ⓘ', 'Sections, tooltips and ⓘ'),
    text: t(`<p>Oben in der Seitenleiste steht, was man meist braucht; Weiteres liegt in einklappbaren Abschnitten, unter
      deren Überschrift steht, was sie enthalten. Mit der Maus oder der Tastatur zeigt jedes Bedienelement einen
      <b>Tooltip</b>, einen kurzen Satz zu seiner Funktion. Das <b>ⓘ</b> an einer Überschrift klappt die Erklärungen
      des Abschnitts auf: eine Einleitung und die Sätze aller Bedienelemente, auf jedem Gerät. „Mehr in der Hilfe“ am
      Ende führt an die passende Stelle dieser Seite.</p>`, `<p>The top of the sidebar holds what you usually need; the rest is in collapsible sections, and below each
      heading it says what the section contains. With the mouse or the keyboard every control shows a <b>tooltip</b>, a
      short sentence about what it does. The <b>ⓘ</b> at a heading opens the explanations of the section: an
      introduction and the sentences of all controls, on every device. “More in Help” at the end leads to the matching
      place on this page.</p>`),
  },
  {
    id: 'tools',
    title: t('Werkzeuge, Schalter und Handlungen', 'Tools, switches and actions'),
    text: t(`<p>Ein <b>Werkzeug</b> bestimmt, was ein Klick oder Tippen auf die Zeichnung tut, z. B. messen oder zeichnen.
      Von mehreren Werkzeugen ist höchstens eines gewählt; wählt man ein anderes, ist das erste abgewählt. Ein
      <b>Schalter</b> (ein Kontrollkästchen oder ein Knopf, der eingedrückt bleibt) blendet etwas ein oder aus oder
      ändert, wie die App reagiert. Eine <b>Handlung</b> (z. B. Rückgängig, Löschen, Zurücksetzen) wirkt sofort und hat
      keinen eigenen Zustand.</p>`, `<p>A <b>tool</b> determines what a click or tap on the drawing does, for example measuring or drawing. At most
      one of several tools is selected; choosing another one deselects the first. A <b>switch</b> (a checkbox or a button
      that stays pressed) shows or hides something or changes how the app reacts. An <b>action</b> (for example undo,
      delete, reset) takes effect immediately and has no state of its own.</p>`),
  },
  {
    id: 'locked',
    title: t('Gesperrte Bedienelemente', 'Disabled controls'),
    text: t(`<p>Ein Schalter, der gerade nicht wirken kann, ist blass und gesperrt, bleibt aber gewählt; darunter oder bei
      der Tafel steht kurz, warum (z. B. weil das Kristallsystem einen Winkel festlegt). Fällt der Grund weg, wirkt er
      wieder. Ein Werkzeug, das gerade ausgeschlossen ist, ist abgewählt und gesperrt. Eine Handlung ist gesperrt,
      solange es nichts zu tun gibt, etwa „Rückgängig“ vor der ersten Änderung. Was es für das gewählte Objekt gar
      nicht gibt, fehlt.</p>`, `<p>A switch that cannot take effect at the moment is faded and disabled but stays selected; a short note below it
      or at the panel says why (for example because the crystal system fixes an angle). When the reason goes away, it
      works again. A tool that is ruled out at the moment is deselected and disabled. An action is disabled as long as
      there is nothing to do, for example “Undo” before the first change. What does not exist at all for the chosen object
      is not shown.</p>`),
  },
  {
    id: 'colors',
    title: t('Zeichen und Farben', 'Symbols and colours'),
    text: t(`<p>Die Zeichen der Symmetrieelemente folgen den <i>International Tables for Crystallography</i>. Farben haben
      in allen Apps der Familie dieselbe Bedeutung: Drehachsen bzw. Drehpunkte nach ihrer Zähligkeit, die drei
      Blickrichtungen des Hermann-Mauguin-Symbols (wo man danach färben lässt) und unterscheidbare Formen oder Motive.
      Die Farbe trägt die Bedeutung nie allein; Symbole, Linienarten und die Legende sagen dasselbe. Was die Zeichen
      fachlich bedeuten, erklärt das Skript.</p>`, `<p>The symbols of the symmetry elements follow the <i>International Tables for Crystallography</i>. Colours mean
      the same in all apps of the family: rotation axes and rotation points by their order, the three viewing directions
      of the Hermann–Mauguin symbol (where you can colour by them) and distinguishable forms or motifs. Colour never
      carries the meaning alone; symbols, line styles and the legend say the same. What the symbols mean is explained in
      the notes.</p>`),
  },
  {
    id: 'firstSteps',
    title: t('Erste Schritte und Experimente', 'First steps and experiments'),
    text: t(`<p>Beim ersten Aufruf eines Modus führt die Karte <b>„Erste Schritte“</b> in wenigen Schritten durch die
      Bedienung; ein Knopf in jedem Schritt bringt die App in den passenden Zustand. Die Karte lässt sich schliessen und
      erscheint nach „Zurücksetzen“ in der Werkzeugzeile wieder. Der Abschnitt <b>„Experimente“</b> enthält kleine
      Versuche: erst eine Vermutung wählen, dann per Knopf ausprobieren und die Beobachtung mit der Erklärung
      vergleichen. In der Liste heisst ✓, dass die Vermutungen zuletzt zutrafen, ○, dass das Experiment durchgespielt
      wurde; mit ↻ markierte stellen jedes Mal eine neue Aufgabe.</p>`, `<p>When you first open a mode, the card <b>“First steps”</b> leads through the controls in a few steps; a button
      in each step brings the app into the matching state. You can close the card, and it appears again after “Reset” in the
      toolbar. The section <b>“Experiments”</b> contains small trials: choose a guess first, then try it with a button
      and compare what you see with the explanation. In the list, ✓ means that your guesses were right last time, ○ that
      you have played the experiment through; those marked ↻ set a new task each time.</p>`),
  },
];

/** Link, storage, offline, export, devices and keyboard (at the end of the page). */
export const TECHNOLOGY: readonly HelpText[] = [
  {
    id: 'link',
    title: t('Link auf eine Ansicht', 'Link to a view'),
    text: t(`<p>Die Adresse der App enthält die Ansicht in lesbarer Form (nach dem Zeichen #). „Link kopieren“ legt sie in
      die Zwischenablage, etwa für Folien, Moodle oder ein Lesezeichen; wer den Link öffnet, sieht genau diese Ansicht.
      Ein Link hat Vorrang vor dem, was der Browser gespeichert hat. Die Apps sind noch in Entwicklung: Ändert sich das
      Format der Adresse, gilt ein alter Link nicht mehr, und die App zeigt ihren Startzustand.</p>`, `<p>The address of the app contains the view in readable form (after the # sign). “Copy link” puts it on the
      clipboard, for slides, Moodle or a bookmark; whoever opens the link sees exactly this view. A link takes priority
      over what the browser has saved. The apps are still in development: if the format of the address changes, an old
      link no longer works and the app shows its start state.</p>`),
  },
  {
    id: 'storage',
    title: t('Was die App speichert', 'What the app saves'),
    text: t(`<p>Die App merkt sich im Browser die letzte Ansicht, je nach App weitere Einstellungen der Seite und den
      Stand von Quiz und Experimenten. Nichts davon verlässt das Gerät; es gibt kein Konto. Ein anderer Browser oder ein anderes Gerät
      beginnt leer. Ändert sich in der Entwicklung das Format, geht der gespeicherte Stand verloren.</p>`, `<p>The app remembers in the browser the last view, depending on the app further settings of the page, and the
      progress of quiz and experiments. None of this leaves your device; there is no account. Another browser or another
      device starts empty. If the format changes during development, the saved progress is lost.</p>`),
  },
  {
    id: 'reset',
    title: t('Zurücksetzen', 'Reset'),
    text: t(`<p>Ein Zurücksetzen in einem Abschnitt („Objekt zurücksetzen“, „Gitter zurücksetzen“) stellt nur dessen Einstellungen
      zurück. „Zurücksetzen“ in der Werkzeugzeile (auf dem Handy und in einer Einheit in der Kopfzeile bzw. im ☰-Menü)
      löscht nach einem zweiten Klick alles, was die App gespeichert hat, ausser dem Stand von Quiz und Experimenten, und
      lädt sie im Startzustand neu; die Erste Schritte erscheinen wieder.</p>`, `<p>A reset in a section (“Reset object”, “Reset lattice”) restores only the settings of that section. “Reset” in the
      toolbar (on the phone and in a unit in the header or the ☰ menu) deletes, after a second click, everything the app
      has saved, except the progress of quiz and experiments, and loads it anew in its start state; the first steps appear
      again.</p>`),
  },
  {
    id: 'offline',
    title: t('Offline und als Web-App', 'Offline and as a web app'),
    text: t(`<p>Nach dem ersten Aufruf funktionieren App, Skript, Quiz und Hilfe auch ohne Netz; eine neue Version lädt die
      App beim nächsten Öffnen mit Netz. Über das Menü des Browsers lässt sie sich auf dem Home-Bildschirm ablegen
      (Safari: „Zum Home-Bildschirm“) bzw. als App installieren und dann wie eine App starten. Die App lädt keine
      Schriften oder Skripte von Dritten und sendet keine Daten.</p>`, `<p>After the first visit, app, notes, quiz and help also work without a network; a new version is loaded the
      next time you open the app with a network. Through the menu of the browser you can put the app on the home screen
      (Safari: “Add to Home Screen”) or install it, and then start it like any app. The app loads no fonts or scripts
      from third parties and sends no data.</p>`),
  },
  {
    id: 'export',
    title: t('Bilder exportieren', 'Exporting images'),
    text: t(`<p>Der Knopf „Export“ im Kopf einer Tafel öffnet ein Menü: „Kopieren (PNG)“ legt das Bild in die
      Zwischenablage, „SVG-Datei speichern“ und „PNG-Datei speichern“ laden es herunter. Was eine Tafel nicht kann,
      fehlt im Menü. Exportiert wird immer in den hellen Farben mit durchsichtigem Hintergrund, auch wenn die App dunkel
      angezeigt wird.</p>`, `<p>The “Export” button in the header of a panel opens a menu: “Copy (PNG)” puts the image on the clipboard,
      “Save SVG file” and “Save PNG file” download it. What a panel cannot do is missing from the menu. Export always uses
      the light colours with a transparent background, even when the app is shown dark.</p>`),
  },
  {
    id: 'devices',
    title: t('Maus, Touch und Telefon', 'Mouse, touch and phone'),
    text: t(`<p>Gedacht sind die Apps für Laptop und iPad; auf dem Telefon lassen sie sich ebenfalls bedienen. Mit der Maus
      erscheint der Tooltip nach kurzem Verweilen; mit Touch steht dieselbe Erklärung im ⓘ. Hinweise, die nur für Maus
      oder Touch gelten, richten sich nach dem zuletzt benutzten Gerät. Auf dem Telefon steht eine Tafel oben, der
      Umschalter in ihrem Kopf wechselt zur anderen; Export und „Link kopieren“ gibt es dort nicht.</p>`, `<p>The apps are meant for laptop and iPad; they can also be used on a phone. With the mouse the tooltip appears
      after resting briefly; with touch the same explanation is in the ⓘ. Hints that apply only to mouse or touch follow
      the device used last. On a phone one panel is at the top, and the switch in its header changes to the other; export
      and “Copy link” are not available there.</p>`),
  },
  {
    id: 'keyboard',
    title: t('Tastatur und Screenreader', 'Keyboard and screen reader'),
    text: t(`<p>Die Tabulatortaste führt durch die Bedienelemente; das Element mit dem Fokus zeigt seinen Tooltip, Escape
      schliesst ihn und ein offenes Menü. Liegt der Fokus auf einem Modus in der Kopfzeile, wechseln die Pfeiltasten den
      Modus, Pos1 und Ende springen zum ersten bzw. letzten. Für Screenreader werden Symbole Zeichen für Zeichen
      angesagt, ein Querstrich als „quer“; die Kenndaten fassen die Darstellung als Text zusammen.</p>`, `<p>The tab key moves through the controls; the element with the focus shows its tooltip, Escape closes it and an
      open menu. When the focus is on a mode in the header, the arrow keys change the mode, Home and End jump to the first
      and last one. Screen readers read symbols character by character, an overline as “bar”; the key data sum up the view
      as text.</p>`),
  },
];
