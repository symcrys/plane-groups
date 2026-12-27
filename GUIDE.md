# Regeln der App „Symmetrie in der Ebene“

Verbindlich, zusätzlich zum [Leitfaden der Familie](https://github.com/manganite/crystallography-common/blob/main/LEITFADEN.md). Nennt, was gilt;
Gründe stehen in Issues und Pull Requests (bis 24.12.2026: `docs/entscheidungen-bis-2026-12.md`).

Überholt ist, was hier darüber steht, wo und wie Bedienelemente erscheinen (Seitenleiste, Köpfe der Tafeln,
Zoom-Knöpfe, Subgrid): Dafür gilt die App ([#4](https://github.com/symcrys/plane-groups/issues/4)).

## Quiz

- Prüfung und Rückmeldungen in der gemeinsamen Fragenliste ([Ablauf](https://github.com/manganite/crystallography-common/blob/main/docs/quiz-vorschau.md));
  diese App liefert ihre Fragen über `tools/quiz-source.ts`.
- **Vorschau der App** (nicht öffentlich): Artifact https://claude.ai/artifact/KTA1WqaG68wj964pRJXP2i.
- Die richtige Antwort ist nicht an Länge oder Ausführlichkeit erkennbar (Test).
- Fragen lehren allgemeine Konventionen, nicht „was die App tut“.
- Bildfragen mit neutralem Bildtext (keine eigene Screenreader-Variante).
- **IDs:** Kapitelkürzel – Stufe – Nummer (`gl-2-03`); Kürzel gb, gs, gm, gl, eg, pl, tk, bs (Kap. 8), sc (Kap. 9).
  Lücken erlaubt, damit IDs stabil bleiben; wechselt eine Frage die Stufe, bekommt sie die nächste freie Nummer
  der neuen Stufe. Umbenennen heisst auch `befunde` migrieren.
- `tests/quiz.test.ts`: Lernziel wörtlich in Lernzielen oder Zusammenfassung des Kapitels; Stufe 3 genau dann,
  wenn das Lernziel unter „Zur Vertiefung“ steht; Skript-Anker im selben Kapitel; Stufe 1 und 2 verweisen nie auf
  eine Vertiefung; jedes Kapitel hat mindestens 4 Fragen der Stufe 1 (Vertiefungskapitel haben nur Stufe 3).
- Fragen nach Büchern: Antworten im Test mit dem Code der App nachrechnen (`tests/quiz-books.test.ts`).
- **Bildangaben:** `#…` Tafel A, `B#…` Tafel B (Muster); Endung `@k` setzt die Symbolgrösse;
  `sketch:3m|2mm|4mm|6mm|tile-p2` sind Skizzen aus dem Skript (`tile-p2` ohne Drehpunkte, Abb. 7.6c). Zerlegen nur mit `decompose()` aus
  `src/quiz-image.ts` (`applyHash` verträgt das `@` nicht).
- **Bilder:** Symbole, Linien und Achsennamen einheitlich (`K_QUESTION` 1,8, `K_ANSWER` 2, `K_PATTERN` 1,15,
  `K_SKETCH` 1,25 in `src/quiz-image.ts`; die Kachel 1, sie füllt das Bild); Fähnchen nur im Muster mit `K_PATTERN`, in Tafel A folgen sie dem Gitter.
- **Matrizen und Vektoren** in Quiztexten nur mit `mat()` aus `src/quiz-bank.ts`. Keine Blockelemente in Frage- und
  Erklärtexten (Test). Hilfen dort: `ov()` Querstrich, `sym()` Symbol kursiv, `LZ` sammelt die Lernziele.

## Begriffe und Schreibweise

- **Sprachen:** Die App startet englisch, Deutsch wählt der Knopf in der Kopfzeile (oder `?lang=de`); die Adresse
  bleibt dieselbe. Jeder sichtbare Text steht in beiden Sprachen und wird mit beiden geändert: im Code `t(de, en)`
  (`packages/shared/js/language.ts`), in den Seiten englisch mit `data-de`. Das Skript hat je Sprache eine Datei
  (`notes.html` englisch, `notes.de.html` deutsch) mit denselben Ankern. Web-Manifest nur englisch.
- Titel der Seiten: „Symmetrie in der Ebene – die 17 Ebenengruppen interaktiv“, Skript, Quiz und Hilfe mit „– die
  17 Ebenengruppen“, englisch entsprechend mit „Symmetry in the Plane“. Der Name der App (Kopfzeile, Moodle,
  Skript-PDF) ist „Symmetrie in der Ebene“ bzw. „Symmetry in the Plane“.
- **„rechteckig“** (wie Hoffmann); „rechtwinklig“ nur als Bezeichnung bei Borchardt-Ott.
- Dezimalkomma im Deutschen, Dezimalpunkt im Englischen; Querstrich statt Minus, wo die Kristallographie ihn
  verwendet.
- **Kein LaTeX:** Formeln in HTML (kursiv, Unicode, `<sub>`/`<sup>`, `.ov`).
- **Operationen der Punktgruppen** wie in Thomas' Vorlesung, für alle 10 ebenen Punktgruppen
  (`src/point-operations.ts`, Skript 4.4): Drehungen 1, 2, +*n*, −*n*. Spiegelungen mit der Normalen der Linie als
  Index: 2*mm*: *m*_a, *m*_b; 4*mm* zusätzlich *m*_{a+b}, *m*_{a−b}. 6*mm*: je Achse *a*ᵢ (a₃ = −(a+b)) zwei
  Linien, ⊥ bzw. ∥ am *m* sagt, ob die Linie senkrecht oder parallel zu *a*ᵢ liegt; *p*3*m*1 hat die *m*^⊥,
  *p*31*m* die *m*^∥. Ausnahme 3*m*: *m*₁–*m*₃.
- **Dreiecksbeispiel:** Spitzen entlang *b* (ITA-Standardaufstellung); Stufen pm → cm → p2mg (fester Testfall).

## Inhalt

- **Modi** mit je einer Frage: verstehen („Ebenengruppen“), analysieren („Gitter und Basis“), gestalten („Muster
  entwerfen“). Kein eigener Trainingsmodus für den Aufgabentyp aus
  `docs/konzept-2d-app.md`, Abschn. 1a; „Gitter und Basis“ muss dessen Schritte zeigen.
  - **Beugung** gehört in eine eigene App (crystallography-common#73): hier keine Auslöschungen in den Kenndaten;
    die „Reflection conditions“ der ITA nennt das Skript nur als Beschreibung der Seite, mit Hinweis auf die
    Beugung.
  - **Bestimmen** ist kein eigener Modus, sondern Skript und geführte Bestimmung (#38). Die Signatur nach Conway
    bestimmt man nur im Skript (#85); in den Kenndaten bleibt sie.
  - **Symmetriebruch** nur in „Gitter und Basis“; die anderen Modi ändern das Gitter nur innerhalb des
    Kristallsystems.
  - **Ein Gitterbereich für alle Modi** (`LATTICE_RANGE` in `src/state.ts`: *b*/*a* 0,5–2, γ 60–150°). In
    „Ebenengruppen“ bleibt die Gruppe die gewählte, auch wenn die Metrik zufällig höher ist; der Hinweis im Abschnitt
    „Gitter“ sagt es.
  - **„Darstellung“ gleich in allen Modi:** eine Karte unten in der Seitenleiste, dieselben Schalter, Felder und
    Link-Schlüssel (`COMMON_TOGGLES` in `src/state.ts`), dazu Einrasten; Schalter nur von „Ebenengruppen“
    stehen nicht im Link der anderen Modi. Startwert `col=1`; Abbildungen in Skript und Quiz geben
    `colors: false` ausdrücklich an. Die Tapete zeigt weder Zelle noch Symmetrieelemente; Bindungen folgen ihrem
    eigenen Schalter. „Füllen“ in „Gitter und Basis“ füllt die asymmetrische Einheit
    der bestimmten Gruppe und ist ohne Motive gesperrt. Der Zoom von Tafel A rechnet in
    allen Modi gleich (`zoomViewport`); ohne verschobene Mitte ist sie das Objekt bzw. gewählte Motiv, sonst die
    Mitte der Zelle; beim Ziehen und Zeichnen bleibt der Ausschnitt stehen.
  - Erweiterungen: Escher #86 und #37, Oberflächen #39, zweifarbige Muster #40.
- **Skript Kap. 7:** „Fliesen und die Alhambra“, „Escher“, „Farbe“ sind Vertiefung; Fragen dazu und der Generator
  `parquet` Stufe 3.
- **Skript Kap. 8 „Ebenengruppen bestimmen“:** Flussdiagramm nach dem Algorithmus von Brian Sanderson (Fassung von
  D. Bar-Natan), eigene Zeichnung aus `src/determine.ts` (`flowchart` in `sketches.ts`), Test gegen die Elemente
  aller 17 Gruppen (`tests/determine.test.ts`). Eigenständig formuliert, nicht als Zusammenfassung von Hoffmann
  (nur in den Quellen); keine Tabelle neben dem Diagramm. Beispiele in drei Schritten: Muster ohne Zelle und
  Elemente (Abb. 8.2), gefundene Elemente ohne Zelle (Abb. 8.3, `structurePanelB` mit `cell: false,
  elemente: true`), Zelle (Abb. 8.4); der Fehler „Farbe übersehen“ an h-BN (→ *p*6*mm*); sechstes Beispiel *p*6 als
  Ornament (Vorgabe `tendrils`). Leitfrage 3: „Gibt es eine Gleitspiegellinie?“. Wo das Diagramm fragt, haben die
  Nein-Gruppen gar keine Gleitspiegellinien (Test). Vorgabe „Dreiergruppen“ (*p*31*m*), Name ohne Gruppe.
  Dieselben Daten nutzen der Generator `leitfragen` und die geführte Bestimmung (#38).
- **Quiz zu Kap. 8:** Kap. 8 hat keine Vertiefung, Links nur zu Stufe 1 und 2. Kein eigener Generator
  „Muster → Gruppe“; `leitfragen` (Stufe 2) fragt aus den Antworten auf die Leitfragen nach der Gruppe; die
  Antworten kommen aus den Symmetrieelementen (`keyAnswers` in `src/quiz-gen.ts`, unabhängig geprüft in `tests/determine.test.ts`). Fragen nennen das Diagramm „Flussdiagramm zur
  Bestimmung der Ebenengruppe (Skript, Kap. 8)“ (Satzbau frei) und die Leitfragen im Wortlaut von `KEY_QUESTIONS` (Test), nie nur als
  Nummer; kein Link auf das Diagramm vor dem Antworten.
- **Alles zur Signatur nach Conway** steht in Kap. 9, Vertiefungskapitel am Ende des Skripts (`data-level` am Kapitel, Anker `#conway`);
  Fragen sc-3-…. Abb. 9.1: Skizze `conway` mit `data-variant` 4*2, *x, o; Markierungen in accent2, Motive blau
  (wall=1), Elemente in Tinte (col=0), Lagen aus `symmetry.ts`.
- **Alhambra:** Archimedische Parkettierungen und Alhambra nur über den Begriff Parkettierung verbinden; dass
  Alhambra-Mosaiken auf archimedischen Parkettierungen beruhen, ist nicht belegt.
- **Farbsymmetrie:** 17 gewöhnliche + 46 Schwarz-Weiss + 17 graue = 80 Gruppen. Paramagnet: graue Gruppe.
  Schwarz-Weiss-Gruppe mit farbwechselnder Translation nur bei Antiferromagneten, nie bei Ferromagneten. Vergleich
  Farbe ↔ Moment in der Ebene nur qualitativ (eine Spiegellinie kehrt ein Moment ⊥ Ebene um).
- Escher nur beschreiben und verlinken (Werke geschützt).

## Motive („Gitter und Basis“ und „Muster entwerfen“)

- **Auswahl nach Eigensymmetrie** in vier Zeilen: Atom; ohne Eigensymmetrie; nur Drehsymmetrie; mit
  Spiegelsymmetrie (`MOTIF_ROWS`, Test gegen `symmetry`). Knöpfe mit Bild, Name und Punktgruppe im Tooltip und
  `aria-label`.
- Gleichschenkliges Dreieck schmal (Spitze etwa 28°, Test höchstens 40°).
- **Ornamente** (Blatt, Tropfen, Ranke; `ORNAMENTS` in `src/drawing.ts`) gibt es nur als Motive; sie sind chiral.
  Objekte in „Ebenengruppen“ sind Fähnchen und Kreis mit Komma; der Kreis mit Komma ist kein Motiv. Jedes Ornament
  trägt 4 oder 5 verschiedenartige Punkte auf seinem Pfad, damit es keine Symmetrie vortäuscht (Test: jedes allein
  ergibt *p*1).
- **Aufpunkt:** Gleiche Objekte haben in allen Modi denselben Aufpunkt (Lage, Drehpunkt). Das Fähnchen liegt mit
  dem Fuss auf der Lage, die übrigen Motive mit der Mitte; neue Objekte, die in mehreren Modi vorkommen, ebenso.
- **Spiegelbilder:** Ein Basiseintrag hat `angle` und `mirror`. Bei achiralen Motiven fehlen Feld und Schalter
  „Gespiegelt“.
- **Ziegel:** Rechteck 2 : 1, ohne Fuge lückenlos; „Mit Fuge“ schrumpft ihn um einen Anteil seiner Grösse. Die
  Kantenmitten sind Punkte der Bestimmung.
- **Grösse** logarithmisch von 0,02 bis 1; die Grösse des Objekts in „Ebenengruppen“ linear.

## Modus „Muster entwerfen“

Format von Link und Speicher im README. Gruppe und Zelle bleiben fest (wie in VESTA): Jedes Motiv und jeder Strich
erscheint mit allen Operationen; die App bestimmt die Symmetrie des Musters nicht.

- **Zustand:** Feld `design`, unabhängig von `structure`. Je Bahn ein **Vertreter**, die Bilder schreibt
  `src/orbits.ts` aus (dort auch ihre Orientierung). Änderungen an einem Bild gehen über die Umkehroperation an den
  Vertreter. Startentwurf leer in *p*4*mm*.
- **Zusammenfallende Bilder:** Unterschiedliche Bilder bleiben alle, gleiche erscheinen einmal; die Kenndaten
  nennen überlagerte.
- **Wechsel der Gruppe:** Vertreter und Striche bleiben, die Bilder entstehen neu; das Gitter bleibt, wenn es zum
  System passt, sonst gilt das Startgitter. Kein Gitter je System gemerkt.
- **Übergang aus „Gitter und Basis“** („In „Muster entwerfen“ weiterbearbeiten“): Die bestimmte Gruppe steht im
  Entwurf in der Aufstellung nach ITA; weichen Zelle oder Ursprung ab, wird umgerechnet (Kenndaten nennen die
  Umstellung); eine linkshändige Zelle wird vorher rechtshändig. Liegen Metrik oder Motivgrösse ausserhalb der
  Regler oder wäre die Grenze überschritten, ist der Knopf gesperrt, mit Grund. Die Übernahme ersetzt den Entwurf
  samt Strichen (Hinweis); kein Weg zurück. Ort: in den Kenndaten bei der bestimmten Gruppe (`nextHTML` in
  `src/structure-ui.ts`, Tooltip über `setTip`).
- **Grenze** von 48 ausgeschriebenen Bildern (`BASIS_LIMIT`); ein Vertreter zählt mit der Zähligkeit der
  allgemeinen Lage, wo er auch liegt.
- **Ungültig aus Link oder Speicher:** Unbekannte oder fehlende Gruppe ergibt den leeren Startentwurf, ein nicht
  passendes Gitter das Startgitter des Systems.
- **Bindungen** wie in „Gitter und Basis“, standardmässig an; Skript- und Quizbilder geben `bonds: false` an.
- **Zeichnen** (Werkzeuge „Zeichnen“, „Radieren“, nur hier): Striche in Bruchkoordinaten, mit allen Operationen
  vervielfältigt, Farbe wie bei den Motiven. **Nur im Speicher, nicht im Link**; ein
  Link lässt die Striche stehen.
- **Prüfung der Bedienung** im Browser: `tools/check-design.ts` (CI-Job `pdf`).
- **Hilfen, Skript, Quiz:** 8 bis 12 Experimente in „Ebenengruppen“ und „Gitter und Basis“, in „Muster entwerfen“
  mindestens 5 (Ziel etwa 6; Test). Abbildungen in Kap. 7 und 9 laufen über `m=design` mit einem Motiv in
  allgemeiner Lage als Tapete; Abb. 7.1a bleibt in „Ebenengruppen“.

## Seitenleiste und Tafel (Leitfaden Abschn. 5.1)

- **Werkzeugleiste als Symbole** über Tafel A; Einrasten als Schalter und Zoom neben dem Titel, in allen Modi. Auf
  dem iPad quer darf sie in zwei Zeilen umbrechen.
- **Rückgängig** für Motive und Striche, je Modus ein Verlauf, nur für die Sitzung; Gruppe, Gitter und Anzeigen
  gehören nicht dazu. Ein Verlauf gehört zu einem Zustandsobjekt; Vorgabe, Übernahme und Link beginnen einen neuen.
  Die Wahl einer Gruppe im Entwurf behält ihn und verwirft nur Stände, die die Grenze überschritten.
  Einrasten auf 15° am Drehregler nur mit dem Zeiger (Pfeiltasten ±1°).
- **Löschknöpfe:** „Alle Motive löschen“ (beide Modi mit Basis) und „Alle Striche löschen“ (Entwurf).
- **Einrasten** ist ein Zustand für alle Modi; in „Ebenengruppen“ ruht es ohne Objekt.
- **Hinweise in der Seitenleiste** nur zum Zustand, unter gesperrten Elementen nur der Grund in einem Halbsatz
  (`LATTICE_FIXED` in `src/help-texts.ts`); Erklärungen im ⓘ. Was ein Tippen auf die Zeichnung tut, sagt die Legende.
- **Kopf der Tafeln:** Der Untertitel bricht unter den Titel um, bevor er unter Schalter und Export läuft.
  Reihenfolge in beiden Tafeln: Titel, Schalter, Zoom, Export ganz rechts; in Tafel A bilden Schalter, Zoom und
  Export eine Gruppe (`.headerButtons`), die als Ganzes rechtsbündig umbricht (kein `order`). Inhalt der Köpfe oben
  ausgerichtet.
- **Tafeln auf gleicher Höhe:** nebeneinander (ab 1000 px) teilen beide die Zeilen Kopf, Zeichnung, Leiste bzw.
  Fusszeile und Legende über ein CSS-Subgrid (`.figs` im `<style>` von `index.html`). Ohne Erklärleiste reicht die
  Legende von Tafel A über die Zeile der Fusszeile von Tafel B.
- Kein Hinweis „Füllen und Zoom ruhen“ in der Legende. „Bilder rund um die Zelle“ ohne „(wie ITA)“; der Tooltip
  nennt die ITA.

## Zeichnung, Erklärungen, Zoom

- **Grösse des Objekts:** Fähnchen und Komma sind im Gitter festgelegt (`objectScale` in `src/drawing.ts`), in
  beiden Tafeln, mit Zoom und bei 2 × 2 Zellen im selben Verhältnis. Der Rand wächst, bis ein Objekt mit dem Fuss
  auf dem Zellrand ganz sichtbar ist, gleich für jede Lage.
- **Erklärungen im Symmetriegerüst** („Schritt für Schritt“, „Aufbau aus Erzeugenden“, „Herkunft der Elemente“):
  Objekt in fester Grösse, keine gefüllte asymmetrische Einheit im Gerüst (im Muster bleibt sie), Füllen und Zoom
  ruhen (`explaining` in `src/drawing.ts`) ab dem Einschalten; beide bleiben eingestellt und wirken danach wieder.
- **Erklärungen in Tafel A:** im Kopf eine Auswahl aus drei Knöpfen, höchstens einer gewählt, zweiter Klick wählt
  ab; unter der Zeichnung eine Leiste (◀ Schritt *n* von *N* ▶, Abspielen, ×). Der ausführliche Text eines Schritts
  steht in den Kenndaten. Die Zahl verschiedener Stellen steht, wo ein Bild zusammenfällt, und im letzten Schritt.
  Eine gewählte Erklärung, die ruht, bleibt gewählt; den Grund nennt die Leiste, bei nicht gewählten, gesperrten
  die Legende. Ein Link oder Speicher mit mehreren Erklärungen ergibt für alle den Startwert.
- **„Herkunft der Elemente“:** Zustand und Link `derivation`, Texte `src/derivation-text.ts`, Rechnung `src/derivation.ts`,
  Bedienelement `explain-derivation`. Ein gewähltes Element (`explain`) gibt es nur mit ihr; Links mit `explain` brauchen
  `derivation=1` (`tests/links-explanation.test.ts`). Ohne Elemente ist sie gesperrt, bleibt aber
  gewählt, und das gewählte Element wird nicht gezeichnet, bis die Elemente wieder an sind. Die Leiste
  zeigt ohne Element den Hinweis, mit Element dessen Namen; Abspielen wiederholt den Ablauf.
- **Zoom und Verschieben** (`src/zoom.ts`): beide Tafeln mit Mausrad, zwei Fingern und −, +, Einpassen im Kopf; kein
  Regler. Tafel A verschieben: Ziehen ins Leere mit „Wählen und ziehen“, zwei Finger, Leertaste + Ziehen (auch beim Zeichnen),
  Pfeiltasten (`tabindex`). Tafel B zoomt um die Mitte der Zelle, nicht verschiebbar. Wert in % zwischen − und +
  (entfällt zwischen 720 und 1100 px; auf dem Telefon keine Knöpfe). Zoom in Link und Speicher (`zoomA`, `zoomB`),
  die Mitte nur im Speicher; ein Link lässt sie stehen, `zoomViewport` hält sie in der ganzen Ansicht. Bereich
  Tafel A 1–8, Tafel B 0,5–3, Schritt 1,25. Die Zwei-Finger-Geste hört am berührten Element, weil die Tafel beim
  Neuzeichnen Elemente entfernt.

## Experimente

- In Experimenten zur Zähligkeit liegt das Objekt nach Möglichkeit auf einem Symmetrieelement im Innern der Zelle,
  nicht auf ihrem Rand (`tests/walkthrough.test.ts`). Das anteilige Zählen übt das Experiment „Anteilig zählen“
  (Kap. 1); erzeugte Varianten (Lagen in #108) sind nicht beauftragt.
- Jedes hat ein `chapter` (das, in dem es vor allem übt), je Modus in der Reihenfolge der Kapitel („Spiegellinie
  oder Gleitspiegellinie“ Kap. 5).
- **„Muster entwerfen“:** je eine Fehlvorstellung zur gewählten Gruppe (ein Atom in *p*1 hat schon die
  Symmetrie *p*2), zur Gleitspiegellinie (keine spezielle Lage), zur Zentrierung (mehr Bilder als Operationen der
  Punktgruppe) und zur Ausrichtung eines Motivs auf einer Spiegellinie. Eine Handlung bleibt im Modus (ein
  Moduswechsel beendet das Experiment). Atome in der Gleitspiegel-Aufgabe mit `bind=0`.
- **Erzeugte Experimente** (`src/experiments.ts`): „An wie vielen Stellen?“ fragt je Wyckoff-Lage jeder Ebenengruppe (ausser p1) nach
  der Zähligkeit; Lagen, deren Punkte immer ein Bild auf Kante oder Ecke haben, entfallen (Liste: #108). Die App
  wählt den Punkt, dessen Bilder am weitesten auseinander, vom Rand und von den übrigen Elementen weg liegen;
  Koordinaten als Brüche mit Nenner 5, 8, 10 oder 12; wo die Bilder eng liegen, `og=0.5`.

## Rechenkern symcrys

`symcrys` ist das npm-Paket von manganite/symcrys (Rust mit WebAssembly) in fester Version; Vite baut die
`.wasm`-Datei mit ein. Anbindung in `src/core.ts`. Probleme und Ideen zu symcrys werden dort als Issue
erfasst; was fehlt, wird keine Rechnung in der App.

- Aus symcrys: Operationen, Zentrierung, Erzeugende, Art beliebiger Operationen und die Linie, zu der eine
  Spiegelung oder Gleitspiegelung gehört, Symmetrieelemente, Bahnen,
  Lagesymmetrie, Wyckoff-Lagen und Punkte auf ihnen, Einrasten, Ecken und Bedingungen der asymmetrischen Einheit,
  die Schreibweise „Symmetry operations“ der ITA (`describe`; *a* und *b* nur für +½, sonst *g* mit Vektor).
- In der App: Darstellung und deutsche Texte, die Form `{ R, t }`, der Text einer Linie (`lineText`), die Erzeugenden
  in der Reihenfolge der App (Zentrierung zuletzt), der Bereich, den Bedingungen der asymmetrischen Einheit
  zulassen (`src/asymmetric-unit.ts`, Link `aup`), die Bestimmung der Gruppe eines Musters
  (`src/determination.ts`, symcrys#376) und `pointGroup` (`src/symmetry.ts`).
- **Einrasten** nach der Regel von symcrys: unter den Lagen in der Toleranz die mit der kleinsten Zähligkeit, unter
  gleichen die nächste (Abstand je Koordinate).
- **Gegenprobe:** `tests/ita2006.ts` und `tests/previous.ts`, verglichen in `tests/core.test.ts`, die Linie einer
  Operation in `tests/derivation.test.ts`. In `src/plane-groups.ts` steht nur, was symcrys nicht hat.
- **Reihenfolge der Elemente:** Drehpunkte nach Koordinaten, Linien nach Richtung, darin die ursprungsnächste
  zuerst („Herkunft der Elemente“ nennt je Klasse das erste).

## Daten getrennt vom Code (Leitfaden Abschn. 9)

- Datendateien: `plane-groups.ts`, `symbols.ts`, `determine.ts`, `quiz-bank.ts`, `help-texts.ts`,
  `help-guide.ts`, `presets.ts`.
- `presets.ts` ist eine Ausnahme (Bauhelfer und Ausdrücke statt Literale), abgesichert durch
  `tests/structure.test.ts`. Suche nach Kennung (`planeGroup(id)`, `preset(id)`) bleibt in der Datendatei.
- Im Code: Formen der Motive und Ornamente (`motifs.ts`, `ORNAMENTS`, `FLAG`), Schriften in `sketches.ts`,
  `STEREO_HASH` in `references.ts` (Schnittstelle zur Stereo-App).
- `help-data.ts` ist Code: Sie stellt Modi, Erste Schritte und Experimente zusammen; App und Hilfeseite nehmen
  die Liste `EXPERIMENTS` von dort.
- `derivation.ts`, `derivation-text.ts`, `text.ts` setzen Sätze aus berechneten Teilen zusammen.

## Konventionen

- **Speicher:** Service-Worker-Cache `plane-groups-`, Zustand `plane-groups-appState`, Quiz `plane-groups-quiz`, Erste
  Schritte `plane-groups-intro` (gesehene Modi, z. B. `group,structure`), Experimente `plane-groups-experiments` (bleibt beim
  Zurücksetzen wie das Quiz), Sprache `plane-groups-language` (bleibt ebenfalls). Das Präfix `plane-groups-` bleibt (gemeinsamer Ursprung der Apps). Ändert sich das Format
  des Zustands, steigt `STORAGE_VERSION` (`src/state.ts`), ein Stand anderer Version wird verworfen; unbekannte
  Werte in `plane-groups-intro` zählen nicht.
- **Link-Adressen** sind Schnittstelle, noch nicht stabil: Ein Bruch ist erlaubt (MINOR, CHANGELOG „Geändert“ mit
  Hinweis), alter Code zum Umrechnen entfällt. Die Werte stehen in `src/state.ts` (`TOGGLES`, `SHAPES`,
  `ZOOM_RANGE`, `ZOOM_A_RANGE`, `OBJECT_RANGE`). Zur Stereo-App verlinkt die App mit `blick=1–3` die 10 polaren
  Punktgruppen.
- **Zahlen aus Link und Speicher:** Regler-Werte (Gitter, „Gitter und Basis“, Zoom, Objekt- und Motivgrösse) auf
  den nächsten gültigen Wert, Drehwinkel in 0° bis unter 360°. `step` und `build` sind ganzzahlige Auswahl:
  ausserhalb 0 … 25 bzw. 0 … 20 der Startwert. Koordinaten jenseits ±10⁶ (Basis ±10³) ebenso. Neue Felder gehören
  in `checkState` und `tests/roundtrip.test.ts`.
- **Bindungen** aus der periodischen Zelle (`bondsBasis`): einmal je Paar der Basis bestimmt und auf die Bilder
  übertragen.

## Fallstricke

- Lokale Tests mit HTML-Fragmenten laufen im Quirks-Modus; Fehler wie `<table>` in `<p>` zeigen sich erst im
  Standards-Modus.
- **Toleranzen der Bestimmung** (`src/determination.ts`): Lagen mit `TOL` = 10⁻⁴, Metrik mit 10⁻⁹ relativ; keine
  grössere Toleranz der Metrik. Translationen der kleinsten Zelle auf Vielfache von 1/*N* gerundet, Ursprung bis
  `TOL` lösbar (`tests/tolerances.test.ts`).
- Bekannte Fehler in Büchern: `docs/literatur.md`.

## Konzepte

`docs/konzept-2d-app.md` und `docs/konzept-muster-entwerfen.md` haben einen Statuskopf und werden nicht
nachgeführt. Neue Entscheidungen stehen hier, offene Punkte in den Issues (z. B. #38).
