// Geführte Abläufe (Experimente, Erste Schritte, später die geführte Bestimmung, #87): je Schritt
// Frage → Vermutung → Handlung → Beobachtung → Erklärung. Die App bleibt dabei normal bedienbar; die Handlung setzt
// den Zustand über die Link-Adresse (Ausnahme: eine benannte Aktion der App). Vor der Handlung merkt sich der
// Ablauf die Adresse; danach schaltet „Vorher/Nachher“ zwischen beiden um (#69).
// Die Abläufe selbst sind Daten der App (Leitfaden Abschn. 9); Texte dürfen einfaches HTML enthalten (<i>, <b>,
// <sub>), sie stammen aus der App und nicht aus Eingaben. pruefeAblaeufe() hilft den Tests der App.
// Der Stand der Experimente wird wie der Fortschritt im Quiz gespeichert (#91, gleicher Aufbau wie in quiz-core.ts).
// Ab GLIEDERN_AB Experimenten je Modus gliedert die Liste sie nach den Kapiteln des Skripts, wie im Quiz (#107), sofern
// im Schnitt mindestens SCHNITT_AB Experimente auf ein Kapitel kommen.

import { t } from './language.ts';
import { emptyProgress, progressFrom, noteDown, priority } from './quiz-core.ts';

import type { Progress, Chapter } from './quiz-core.ts';

/**
 * Handlung eines Schritts: Text des Knopfs und entweder eine Link-Adresse (`#…`, Regelfall, auch für die Hilfeseite)
 * oder der Name einer Aktion der App (für Bedienhandlungen, die nicht in der Adresse stehen).
 */
export type Action = { text: string, hash?: string, act?: string };
/**
 * Schritt. Drei Arten:
 * - Experiment: handlung, dazu meist vermutung (2–3 Antworten) mit richtig (Index der zutreffenden, nach der
 *   Beobachtung markiert, ohne Punkte). Mit Antworten ist die Handlung gesperrt, bis eine gewählt ist.
 * - Frage ohne Handlung: die Wahl beantwortet sie (z. B. Ja/Nein bei der Bestimmung); weiter führt je Antwort
 *   (Index als Schlüssel) zur id eines Schritts. Die Antwort lässt sich ändern.
 * - Text: nur frage (z. B. ein Ergebnis), dazu beobachtung oder erklaerung.
 * In einem Ablauf mit Verzweigung endet ein Schritt ohne weiter den Ablauf; sonst geht es der Reihe nach weiter.
 * skript: Anker im Skript (ohne #). Für die Hilfeseite (Erste Schritte, `help-page.ts`; in der App ohne Wirkung):
 * zeige = CSS-Selektor des Bedienelements, das das Bild des Schritts markiert; bild = Link-Adresse des Zustands im
 * Bild, wo er nicht aus den Adressen der vorigen Schritte folgt (z. B. nach einer Aktion); vorher = Bedienhandlungen
 * vor dem Bild für einen Zustand, der nicht in der Adresse steht (z. B. ein gewähltes Werkzeug, ein Strich).
 */
export type ImageAction = { click: string } | { drag: string, points: [number, number][] };
export type Step = { id?: string, question: string, guess?: string[], correct?: number, action?: Action,
  observation?: string, explanation?: string, notes?: string, next?: Record<string, string>, showIt?: string,
  image?: string, previous?: ImageAction[] };
/**
 * Ablauf (Lernexperiment) mit festen Schritten. modus: Modus der App, in dem er angeboten wird. kapitel: Nummer des
 * Kapitels im Skript wie im Quiz (`nr` in `Kapitel`), nach dem die Liste gliedert (#107). variante: bei einem aus
 * einem erzeugten Experiment gebildeten Ablauf dessen Parameter (setzt ablaufKarte).
 */
export type Walkthrough = { id: string, mode?: string, chapter?: number, title: string, steps: Step[], variant?: string };
/**
 * Erzeugtes Experiment (#92, wie ein Generator im Quiz): params() liefert die Parameter, make(p) die Schritte zu
 * einem Parameter. Es bietet am Ende „Neue Aufgabe“ an; sein Stand steht unter `<id>:<parameter>`. kapitel wie bei Ablauf.
 */
export type Generated = { id: string, mode?: string, chapter?: number, title: string, params: () => string[], make: (p: string) => Step[] };
/** Eintrag der Karte: fester oder erzeugter Ablauf. */
export type Experiment = Walkthrough | Generated;
/**
 * Stand eines laufenden Ablaufs. weg: Indizes der besuchten Schritte (für „Zurück“), gewaehlt: Antwort je
 * Schrittindex, erste: Antwort, die bei der Auflösung galt (zählt für das Ergebnis, auch wenn sie danach geändert
 * wird), gezeigt: Schritte, deren Beobachtung sichtbar ist, vorher/nachher: Adressen um die Handlung,
 * zurueck: Adresse beim Umschalten auf „Vorher“ (dorthin führt „Nachher“), vorherAktiv: „Vorher“ ist angewandt.
 */
export type Snapshot = { walkthrough: Walkthrough, way: number[], selected: Record<number, number>, firstOne: Record<number, number>, shown: Set<number>,
  previous: Record<number, string>, later_: Record<number, string>, back: string | null, previouslyActive: boolean };

/** Ab so vielen Experimenten eines Modus gliedert die Liste nach Kapiteln (Entscheidung Thomas, 9.11.2026, #107). */
export const GROUP_FROM = 6;
/**
 * Gegliedert wird nur, wenn im Schnitt mindestens so viele Experimente auf eine Gruppe kommen (Entscheidung Thomas,
 * 15.11.2026): Viele Kapitel mit je einem Eintrag gliedern nichts. Gruppen zählen wie in nachKapitel (je Kapitel mit
 * Einträgen, dazu „Weitere“).
 */
export const CUT_FROM = 2;

/**
 * Experimente eines Modus in Gruppen nach Kapitel (Liste in der App und auf der Hilfeseite): ab GLIEDERN_AB Einträgen
 * und mit Kapiteln je Kapitel eine Gruppe, in der Reihenfolge der Kapitel und darin der Daten; Einträge ohne bekanntes
 * Kapitel zuletzt in einer Gruppe ohne Kapitel („Weitere“). Kämen im Schnitt weniger als SCHNITT_AB Einträge auf eine
 * Gruppe, oder fehlen Kapitel bzw. Einträge, eine Gruppe ohne Kapitel mit allen Einträgen in der Reihenfolge der Daten.
 * Die Daten einer App stehen deshalb je Modus in der Reihenfolge der Kapitel (pruefeAblaeufe prüft es), damit die
 * Nummern gleich bleiben, ob die Liste flach oder gegliedert ist.
 */
export function byChapter<T extends Experiment>(list: T[], chapter?: readonly Chapter[]): { chapter: Chapter | null, entryList: T[] }[] {
  if (!chapter?.length || list.length < GROUP_FROM) return [{ chapter: null, entryList: list }];
  const groups = chapter.map((k) => ({ chapter: k, entryList: list.filter((a) => a.chapter === k.no) })).filter((g) => g.entryList.length);
  const rest = list.filter((a) => !chapter.some((k) => k.no === a.chapter));
  const all = rest.length ? [...groups, { chapter: null, entryList: rest }] : groups;
  return list.length < CUT_FROM * all.length ? [{ chapter: null, entryList: list }] : all;
}
/**
 * Titel einer Gruppe (HTML): Nummer und Kurztitel wie in der Auswahl des Quiz, für Screenreader mit „Kapitel“ davor,
 * damit „5 17 Ebenengruppen“ nicht als Zahl gelesen wird. Ohne Kapitel „Weitere“.
 */
export const chapterTitle = (k: Chapter | null) => (k ? t(`<span class="sr">Kapitel </span>${k.no} ${k.short}`, `<span class="sr">Chapter </span>${k.no} ${k.short}`) : t('Weitere', 'Other'));

/** Index eines Schritts nach id. */
const indexOf_ = (a: Walkthrough, id: string) => a.steps.findIndex((s) => s.id === id);
/** Hat der Ablauf Verzweigungen? */
const branched = (a: Walkthrough) => a.steps.some((s) => s.next);
/** Wird der Ablauf erzeugt? */
export const generated = (a: Experiment): a is Generated => 'params' in a;
/** Ablauf zu einem Parameter eines erzeugten Experiments. */
export const variant = (a: Generated, p: string): Walkthrough => ({ id: a.id, mode: a.mode, title: a.title, variant: p, steps: a.make(p) });
/** Schlüssel im Stand: id, bei erzeugten Abläufen id:parameter. */
export const key_ = (a: Walkthrough) => (a.variant === undefined ? a.id : `${a.id}:${a.variant}`);
/** Art eines Schritts. */
const art = (s: Step): 'experiment' | 'question' | 'text' => (s.action ? 'experiment' : s.guess ? 'question' : 'text');

/**
 * Nächster Schritt nach i (Index) oder -1 am Ende: bei Verzweigung nach der gewählten Antwort; in einem Ablauf mit
 * Verzweigung endet ein Schritt ohne weiter, sonst folgt der nächste.
 */
export function nextItem(a: Walkthrough, i: number, answer: number | undefined) {
  const s = a.steps[i];
  if (s.next) return answer === undefined || !(String(answer) in s.next) ? -1 : indexOf_(a, s.next[String(answer)]);
  if (branched(a)) return -1;
  return i + 1 < a.steps.length ? i + 1 : -1;
}

/**
 * Prüft Abläufe auf Fehler in den Daten, für die Tests der App. hashGueltig: Prüffunktion der App für eine
 * Link-Adresse (z. B. Rundlauf durch die Prüffunktion des Zustands), aktionen: Namen der Aktionen der App,
 * modi: Modi der App, anker: Anker im Skript, kapitel: Nummern der Kapitel (je ohne Angabe nicht geprüft). Mit
 * kapitel (`KAPITEL` der App) meldet sie unbekannte Kapitel, in einem Modus mit mindestens GLIEDERN_AB Experimenten
 * fehlende (#107), und Daten eines Modus, die nicht in der Reihenfolge der Kapitel stehen: Eine flache Liste zeigt sie
 * in der Reihenfolge der Daten, und die Nummern sollen gleich bleiben, wenn sie später gegliedert wird.
 * Rückgabe: Liste der Fehler (leer, wenn alles stimmt).
 */
export function checkWalkthroughs(walkthroughs: Experiment[], { hashValid = () => true, acts = [], modes: modes, anchor, chapter: chapter }: { hashValid?: (hash: string) => boolean, acts?: string[], modes?: string[], anchor?: string[], chapter?: readonly Chapter[] } = {}): string[] {
  const f: string[] = [];
  const ids = new Set();
  const numbers = chapter?.map((k) => k.no);
  const concrete: Walkthrough[] = [];
  for (const a of walkthroughs) {
    if (ids.has(a.id)) f.push(`${a.id}: id doppelt`);
    ids.add(a.id);
    if (a.id.includes(':')) f.push(`${a.id}: id mit Doppelpunkt`);
    if (modes && a.mode !== undefined && !modes.includes(a.mode)) f.push(`${a.id}: unbekannter Modus ${a.mode}`);
    if (numbers && a.chapter !== undefined && !numbers.includes(a.chapter)) f.push(`${a.id}: unbekanntes Kapitel ${a.chapter}`);
    if (generated(a)) {
      if ('steps' in a || typeof a.make !== 'function') { f.push(`${a.id}: erzeugt braucht params und make, keine schritte`); continue; }
      const ps = a.params();
      if (!ps.length) f.push(`${a.id}: keine Parameter`);
      if (new Set(ps).size !== ps.length) f.push(`${a.id}: Parameter doppelt`);
      for (const p of ps) concrete.push({ ...variant(a, p), id: `${a.id}:${p}` });
    } else if ('make' in a) f.push(`${a.id}: make ohne params`);
    else if (!a.steps) f.push(`${a.id}: keine Schritte`);
    else concrete.push(a);
  }
  if (chapter) {
    // Modi wie in ablaufKarte: ein Experiment ohne Modus erscheint in jedem
    const all = modes ?? [...new Set(walkthroughs.map((a) => a.mode).filter((m) => m !== undefined))];
    const without: Set<string> = new Set();
    for (const m of all.length ? all : [undefined]) {
      const inMode = walkthroughs.filter((a) => a.mode === undefined || a.mode === m);
      if (inMode.length >= GROUP_FROM) for (const a of inMode) if (a.chapter === undefined) without.add(a.id);
      // Reihenfolge: je bekanntem Kapitel seine Stelle in kapitel, nie kleiner als beim Eintrag davor
      const spots = inMode.map((a) => ({ id: a.id, i: chapter.findIndex((k) => k.no === a.chapter) })).filter((x) => x.i >= 0);
      const wrong = spots.findIndex((x, j) => j > 0 && x.i < spots[j - 1].i);
      if (wrong > 0) f.push(`Modus ${m ?? '(without)'}: ${spots[wrong].id} steht nach ${spots[wrong - 1].id}, nicht in der Reihenfolge der Kapitel`);
    }
    for (const id of without) f.push(`${id}: Kapitel fehlt (ab ${GROUP_FROM} Experimenten je Modus Pflicht)`);
  }
  for (const a of concrete) {
    if (!a.steps.length) { f.push(`${a.id}: keine Schritte`); continue; }
    const sids = a.steps.map((s) => s.id).filter(Boolean);
    if (new Set(sids).size !== sids.length) f.push(`${a.id}: Schritt-id doppelt`);
    a.steps.forEach((s, i) => {
      const w = `${a.id}, Schritt ${i + 1}`;
      const n = s.guess?.length ?? 0;
      const experiment = art(s) === 'experiment';
      if (s.guess && (n < 2 || ((experiment || s.correct !== undefined) && n > 3))) f.push(`${w}: ${experiment || s.correct !== undefined ? '2–3' : 'mindestens 2'} Antworten erwartet, ${n} gefunden`);
      if (s.correct !== undefined && (!s.guess || !Number.isInteger(s.correct) || s.correct < 0 || s.correct >= n)) f.push(`${w}: richtig ausserhalb der Antworten`);
      if (s.action) {
        const h = s.action;
        if ((h.hash === undefined) === (h.act === undefined)) f.push(`${w}: Handlung braucht genau eines von hash und aktion`);
        if (h.hash !== undefined && (!h.hash.startsWith('#') || !hashValid(h.hash))) f.push(`${w}: ungültige Adresse ${h.hash}`);
        if (h.act !== undefined && !acts.includes(h.act)) f.push(`${w}: unbekannte Aktion ${h.act}`);
        if (s.guess && !s.observation) f.push(`${w}: Beobachtung fehlt`);
      } else if (!s.guess && !s.observation && !s.explanation) f.push(`${w}: Text ohne Beobachtung oder Erklärung`);
      if (anchor && s.notes !== undefined && !anchor.includes(s.notes)) f.push(`${w}: unbekannter Anker ${s.notes}`);
      if (s.image !== undefined && (!s.image.startsWith('#') || !hashValid(s.image))) f.push(`${w}: ungültige Adresse des Bildes ${s.image}`);
      if (s.next) {
        if (s.action || !s.guess) f.push(`${w}: Verzweigung nur bei Antworten ohne Handlung`);
        for (const k of Object.keys(s.next)) if (String(Number(k)) !== k || Number(k) < 0 || Number(k) >= n) f.push(`${w}: Verzweigung für unbekannte Antwort ${k}`);
        for (let k = 0; k < n; k++) if (!(String(k) in s.next)) f.push(`${w}: Antwort ${k + 1} ohne Ziel`);
        for (const z of Object.values(s.next)) if (indexOf_(a, z) < 0) f.push(`${w}: Ziel ${z} fehlt`);
      }
    });
    // jeder Weg endet (keine Schleifen) und jeder Schritt ist erreichbar: Tiefensuche über alle Antworten
    const reached: Set<number> = new Set();
    const ends = (i: number, path_: Set<number>): boolean => {
      if (i < 0) return true;
      if (path_.has(i)) return false;
      reached.add(i);
      const s = a.steps[i];
      const p = new Set(path_).add(i);
      return s.next ? Object.keys(s.next).every((k) => ends(nextItem(a, i, Number(k)), p)) : ends(nextItem(a, i, undefined), p);
    };
    if (!ends(0, new Set())) f.push(`${a.id}: Schleife im Ablauf`);
    a.steps.forEach((_, i) => { if (!reached.has(i)) f.push(`${a.id}, Schritt ${i + 1}: nicht erreichbar`); });
  }
  return f;
}

/** Neuer Stand für einen Ablauf. */
export const newProgress = (walkthrough: Walkthrough): Snapshot => ({ walkthrough: walkthrough, way: [0], selected: {}, firstOne: {}, shown: new Set(), previous: {}, later_: {}, back: null, previouslyActive: false });

/**
 * Ergebnis eines abgeschlossenen Durchgangs wie im Quiz: richtig, wenn es auf dem gegangenen Weg mindestens eine
 * aufgelöste Vermutung gab und jede bei der Auflösung zutraf (erste). Schritte ohne Auflösung (Bedienschritte,
 * Fragen einer Verzweigung) zählen nicht; ein Ablauf ganz ohne Auflösung gilt nur als durchgespielt.
 */
export function result(st: Snapshot) {
  const reviewed = st.way.filter((i) => st.walkthrough.steps[i].correct !== undefined);
  return reviewed.length > 0 && reviewed.every((i) => (st.firstOne[i] ?? st.selected[i]) === st.walkthrough.steps[i].correct);
}

/** Stand der Experimente aus dem Speicher (gesperrt oder unbrauchbar: leer). */
export function readSnapshot(key_: string): Progress {
  try { return progressFrom(localStorage.getItem(key_)); } catch { return emptyProgress(); }
}
/** Stand der Experimente speichern (gesperrter Speicher: nichts). */
export function writeSnapshot(key_: string, f: Progress) {
  try { localStorage.setItem(key_, JSON.stringify(f)); } catch { /* ohne Speicher weiter */ }
}

/** Zuletzt gespielter Parameter eines erzeugten Experiments (oder undefined). */
export function lastly(a: Generated, snapshot: Progress) {
  let p: string | undefined;
  for (const q of a.params()) { const v = snapshot.questions[`${a.id}:${q}`]; if (v && (p === undefined || v.t > snapshot.questions[`${a.id}:${p}`].t)) p = q; }
  return p;
}

/**
 * Eintrag eines Experiments im Stand; bei einem erzeugten der des zuletzt gespielten Parameters.
 */
export function entry(a: Experiment, snapshot: Progress): import('./quiz-core.ts').AnswerState | undefined {
  if (!generated(a)) return snapshot.questions[a.id];
  const p = lastly(a, snapshot);
  return p === undefined ? undefined : snapshot.questions[`${a.id}:${p}`];
}

/**
 * Parameter für die nächste Aufgabe eines erzeugten Ablaufs, wie im Quiz nach Vorrang: zuerst nie gespielte,
 * dann zuletzt falsche, dann die übrigen; innerhalb davon zufällig. ausser: zuletzt gestellter Parameter (nur
 * wenn es andere gibt).
 */
export function chooseParameter(a: Generated, snapshot: Progress, chance: () => number = Math.random, except?: string) {
  const all = a.params();
  const ps = all.length > 1 ? all.filter((p) => p !== except) : all;
  const rank = (p: string) => priority(snapshot, `${a.id}:${p}`);
  const best = Math.min(...ps.map(rank));
  const choice = ps.filter((p) => rank(p) === best);
  return choice[Math.min(choice.length - 1, Math.floor(chance() * choice.length))];
}

/**
 * HTML der Liste der Abläufe eines Modus (Knöpfe data-ablauf). Nach dem Stand (Fortschritt, Schlüssel = id):
 * zuletzt richtig ✓, durchgespielt ○, je mit Text für Screenreader (nicht nur über Farbe); darunter die Übersicht
 * und „Stand löschen“ (data-loeschen), sobald etwas durchgespielt ist. Mit kapitel nach Kapiteln gegliedert, wie
 * nachKapitel() entscheidet (ab GLIEDERN_AB Einträgen, im Schnitt SCHNITT_AB je Kapitel): je Gruppe ein Titel und eine Liste, durchgehend nummeriert (#107). Der Titel ist
 * keine Überschrift, sondern beschriftet die Liste (aria-labelledby, wie `.group-title`): Die Karte „Experimente“ hat
 * nur ein `<summary>`, keine Überschrift, unter die sie sich einordnen liesse.
 */
export function listHTML(list: Experiment[], snapshot: Progress = emptyProgress(), chapter?: readonly Chapter[]) {
  if (!list.length) return '';
  const done = list.filter((a) => entry(a, snapshot));
  const correct = done.filter((a) => entry(a, snapshot)?.lastOne).length;
  const summary = done.length
    ? t(`<p class="walkthrough-snapshot">Stand: ${correct} ✓ (zuletzt richtig), ${done.length - correct} ○ (durchgespielt), ${list.length - done.length} offen. <button class="linkbtn" type="button" data-remove="1">Stand löschen</button></p>`, `<p class="walkthrough-snapshot">So far: ${correct} ✓ (last right), ${done.length - correct} ○ (played through), ${list.length - done.length} open. <button class="linkbtn" type="button" data-remove="1">Delete progress</button></p>`) : '';
  const point = (a: Experiment) => {
    const e = entry(a, snapshot);
    const mark = !e ? '' : e.lastOne ? t(' <span aria-hidden="true">✓</span><span class="sr"> (zuletzt richtig)</span>', ' <span aria-hidden="true">✓</span><span class="sr"> (last right)</span>') : ' <span aria-hidden="true">○</span><span class="sr"> (durchgespielt)</span>';
    const fresh_ = generated(a) ? t(' <span class="walkthrough-fresh" aria-hidden="true">↻</span><span class="sr"> (immer neue Aufgaben)</span>', ' <span class="walkthrough-fresh" aria-hidden="true">↻</span><span class="sr"> (new tasks each time)</span>') : '';
    return `<li${e ? ` class="${e.lastOne ? 'done' : 'played'}"` : ''}><button class="linkbtn" type="button" data-walkthrough="${a.id}">${a.title}${fresh_}${mark}</button></li>`;
  };
  const groups = byChapter(list, chapter);
  // Breiter Einzug nur, wenn die Nummern zweistellig werden (#123); in einer gegliederten Liste für alle Teillisten,
  // damit die Nummern untereinander stehen
  const cls = list.length >= 10 ? 'walkthrough-list twoDigit' : 'walkthrough-list';
  let no_ = 1;
  const listen = groups.map((g) => {
    const start = no_;
    no_ += g.entryList.length;
    const title = groups.length > 1 || g.chapter;
    const id = `walkthrough-ch-${g.chapter ? g.chapter.no : 'further'}`;
    const ol = `<ol class="${cls}"${start > 1 ? ` start="${start}"` : ''}${title ? ` aria-labelledby="${id}"` : ''}>${g.entryList.map(point).join('')}</ol>`;
    return title ? `<p class="walkthrough-chapter" id="${id}">${chapterTitle(g.chapter)}</p>${ol}` : ol;
  }).join('');
  return t(`<p class="walkthrough-note">Kleine Experimente: erst vermuten, dann ausprobieren.</p>${listen}${summary}`, `<p class="walkthrough-note">Small experiments: guess first, then try it out.</p>${listen}${summary}`);
}

/** Entitäten, die `esc()` erzeugt, und das geschützte Leerzeichen. */
const CHARS: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&amp;': '&' };

/** Symbol aus hmHTML/hklHTML (format.ts): Grafik mit Ansagetext, innen Text und Querstriche. */
const SYMBOL = /<span role="img" aria-label="([^"]*)">(?:[^<]|<span class="ov">[^<]*<\/span>)*<\/span>/g;
/**
 * Querstrich im übrigen Text, auch mit Auszeichnung darin (koordHTML in plane-groups: `<i>x</i>`), in jeder
 * Attributform; `class="ovs"` (SVG) nicht. Grenze: ein weiteres `<span>` innerhalb des Querstrichs wird nicht erkannt
 * (dann ohne „quer“ angesagt).
 */
const OVERBAR = /<span\b[^>]*\bclass\s*=\s*["'](?:[^"']*\s)?ov(?:\s[^"']*)?["'][^>]*>((?:[^<]|<(?!\/?span\b)[^<>]*>)*)<\/span>/gi;

/**
 * Text ohne Auszeichnung für die Ansage, gesprochen wie in der Darstellung für Screenreader (Leitfaden Abschn. 4):
 * Symbole aus hmHTML/hklHTML mit ihrem Ansagetext (#82), andere Querstriche als „x quer“ (#90). Das Ergebnis geht nur
 * in textContent (nie in innerHTML); die Tags werden trotzdem wiederholt entfernt, bis nichts mehr zu entfernen ist,
 * und verbliebene spitze Klammern fallen weg. Danach werden die Entitäten aus `esc()` und `&nbsp;` zurückübersetzt
 * (andere bleiben stehen; die Apps schreiben Zeichen wie „−“ oder „½“ direkt) und Leerraum vereinheitlicht: kein
 * Leerzeichen innerhalb von Klammern und Anführungszeichen, vor . , ! ? und vor einem Bindestrich vor einem Wort
 * („4 quer-Achse“); „2 : 1“ bleibt.
 */
export const withoutHTML = (h: string) => {
  let text = h.replace(SYMBOL, ' $1 ').replace(OVERBAR, t(' $1 quer ', ' $1 bar '));
  for (let alt = ''; alt !== text;) { alt = text; text = text.replace(/<[^<>]*>/g, ''); }
  return text.replace(/[<>]/g, '').replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (e) => CHARS[e])
    .replace(/\s+/g, ' ').replace(/([([{⟨„]) /g, '$1').replace(/ ([)\]}⟩“.,!?])/g, '$1').replace(/ -(?=\w)/g, '-').trim();
};

/**
 * Ansage nach Handlung oder Antwort (für die Live-Region): Auflösung der Vermutung und Beobachtung.
 */
export function announcement(st: Snapshot) {
  const i = st.way[st.way.length - 1];
  const s = st.walkthrough.steps[i];
  if (!st.shown.has(i) && art(s) !== 'text') return '';
  const parts: string[] = [];
  if (s.guess && s.correct !== undefined) {
    parts.push(t(`Zutreffend: ${withoutHTML(s.guess[s.correct])}.`, `Correct: ${withoutHTML(s.guess[s.correct])}.`));
    const w = st.selected[i];
    if (w !== undefined) parts.push(w === s.correct ? t('Deine Vermutung trifft zu.', 'Your guess is right.') : t(`Deine Vermutung: ${withoutHTML(s.guess[w])}.`, `Your guess: ${withoutHTML(s.guess[w])}.`));
  }
  if (s.observation) parts.push(withoutHTML(s.observation));
  if (s.explanation) parts.push(withoutHTML(s.explanation));
  return parts.join(' ');
}

/**
 * HTML des aktuellen Schritts. skriptUrl: Adresse zu einem Anker im Skript (ohne Angabe kein Link); liste: false
 * ohne „Alle Experimente“ (geführter Einstieg mit nur einem Ablauf).
 */
export function stepHTML(st: Snapshot, { notesUrl, list: list = true }: { notesUrl?: (anchor: string) => string, list?: boolean } = {}) {
  const a = st.walkthrough;
  const i = st.way[st.way.length - 1];
  const s = a.steps[i];
  const type = art(s);
  const shown = st.shown.has(i);
  const choice = st.selected[i];
  const progress = branched(a) ? t(`Schritt ${st.way.length}`, `Step ${st.way.length}`) : t(`Schritt ${i + 1} von ${a.steps.length}`, `Step ${i + 1} of ${a.steps.length}`);
  // Antworten eines Experiments nach der Handlung: nicht mehr wählbar (aria-disabled, bleiben im Fokus-Ablauf)
  const fixed = type === 'experiment' && shown;
  const resolved = shown && s.correct !== undefined;
  const answers = s.guess ? t(`<div class="walkthrough-guess" role="group" aria-label="${type === 'experiment' ? 'Deine Vermutung' : 'Deine Antwort'}">${s.guess.map((t, k) => {
    const sm_ = [resolved && s.correct === k ? 'correct' : '', resolved && choice === k && s.correct !== k ? 'wrong' : ''].filter(Boolean).join(' ');
    const mark = (resolved && s.correct === k ? ' <span class="walkthrough-mark">✓ trifft zu</span>' : '')
      + (resolved && choice === k ? ' <span class="walkthrough-yours">(deine Vermutung)</span>' : '');
    return `<button type="button" data-answer="${k}" aria-pressed="${choice === k}"${sm_ ? ` class="${sm_}"` : ''}${fixed ? ' aria-disabled="true"' : ''}>${t}${mark}</button>`;
  }).join('')}</div>`, `<div class="walkthrough-guess" role="group" aria-label="${type === 'experiment' ? 'Your guess' : 'Your answer'}">${s.guess.map((t, k) => {
    const sm_ = [resolved && s.correct === k ? 'correct' : '', resolved && choice === k && s.correct !== k ? 'wrong' : ''].filter(Boolean).join(' ');
    const mark = (resolved && s.correct === k ? ' <span class="walkthrough-mark">✓ correct</span>' : '')
      + (resolved && choice === k ? ' <span class="walkthrough-yours">(your guess)</span>' : '');
    return `<button type="button" data-answer="${k}" aria-pressed="${choice === k}"${sm_ ? ` class="${sm_}"` : ''}${fixed ? ' aria-disabled="true"' : ''}>${t}${mark}</button>`;
  }).join('')}</div>`) : '';
  const withoutGuess = type === 'experiment' && s.guess !== undefined && choice === undefined;
  const action = type === 'experiment' && !shown
    ? `<p><button class="linkbtn walkthrough-do" type="button" data-do="1"${withoutGuess ? ' disabled aria-describedby="walkthrough-why"' : ''}>${s.action?.text}</button></p>`
      + (withoutGuess ? t('<p class="walkthrough-why" id="walkthrough-why">Zuerst eine Vermutung wählen.</p>', '<p class="walkthrough-why" id="walkthrough-why">Choose a guess first.</p>') : '') : '';
  const comparison = shown && st.previous[i] !== undefined && st.previous[i] !== st.later_[i]
    ? `<p><button class="linkbtn" type="button" data-comparison="1">${st.previouslyActive ? t('Nachher zeigen', 'Show after') : t('Vorher zeigen', 'Show before')}</button></p>` : '';
  const notes = s.notes && notesUrl ? t(` <a href="${notesUrl(s.notes)}">Im Skript nachlesen</a>`, ` <a href="${notesUrl(s.notes)}">Read about it in the notes</a>`) : '';
  const visible = shown || type === 'text';
  const result = visible && (s.observation || s.explanation || notes)
    ? `${s.observation ? `<p class="walkthrough-observation" tabindex="-1">${s.observation}</p>` : ''}${s.explanation || notes ? `<p class="walkthrough-explanation">${s.explanation ?? ''}${notes}</p>` : ''}` : '';
  // vor der Antwort einer Verzweigung: „Weiter“ (gesperrt), nicht „Fertig“
  const ende = s.next ? choice !== undefined && nextItem(a, i, choice) < 0 : nextItem(a, i, choice) < 0;
  // ein Bedienschritt ohne Vermutung (Erste Schritte) darf man überspringen
  const nextFree = type === 'text' || shown || (type === 'experiment' && !s.guess);
  // im geführten Einstieg steht der Titel schon über der Karte
  return `<div class="walkthrough-header">${list ? `<b>${a.title}</b> ` : ''}<span class="walkthrough-progress">${progress}</span></div>`
    + `<p class="walkthrough-question" tabindex="-1">${s.question}</p>${answers}${action}<div class="walkthrough-result">${result}${comparison}</div>`
    + t(`<div class="walkthrough-nav"><button class="linkbtn" type="button" data-nav="back"${st.way.length > 1 ? '' : ' disabled'}>Zurück</button>`, `<div class="walkthrough-nav"><button class="linkbtn" type="button" data-nav="back"${st.way.length > 1 ? '' : ' disabled'}>Back</button>`)
    + (list ? t('<button class="linkbtn" type="button" data-nav="list">Alle Experimente</button>', '<button class="linkbtn" type="button" data-nav="list">All experiments</button>') : '')
    + (list && ende && a.variant !== undefined ? t(`<button class="linkbtn" type="button" data-nav="fresh"${nextFree ? '' : ' disabled'}>Neue Aufgabe</button>`, `<button class="linkbtn" type="button" data-nav="fresh"${nextFree ? '' : ' disabled'}>New task</button>`) : '')
    + `<button class="linkbtn" type="button" data-nav="${ende ? 'done' : 'next'}"${nextFree ? '' : ' disabled'}>${ende ? t('Fertig', 'Done') : t('Weiter', 'Next')}</button></div>`;
}

/**
 * Karte mit den Abläufen der App (Abschnitt „Experimente“ oder Karte „Erste Schritte“); ein Klick ist eine
 * Handlung, Antwort oder Navigation (Ereignis-Delegation, Tastatur über die Knöpfe). Neu erscheinender Text wird
 * über eine bleibende Live-Region angesagt; nach jedem Klick liegt der Fokus auf einem passenden Element.
 * - anwenden(hash): Zustand der App aus einer Adresse setzen und zeichnen,
 * - adresse(): aktuelle Adresse (für Vorher/Nachher),
 * - aktionen: Aktionen der App nach Namen,
 * - skriptUrl(anker), beiAbschluss(id) (nach „Fertig“ und „Neue Aufgabe“): optional,
 * - speicher: Schlüssel im Browser für den Stand der Experimente, `<präfix>-experimente` (Leitfaden Abschn. 5.3;
 *   „Alle Einstellungen zurücksetzen“ verschont ihn wie das Quiz). Ohne Angabe gilt der Stand nur bis zum Neuladen.
 * - zufall: Zufallszahl in [0, 1) für die Wahl des Parameters erzeugter Abläufe (Vorgabe Math.random),
 * - liste: false für einen geführten Einstieg (Erste Schritte): je Modus ein Ablauf, ohne Liste und ohne Stand; nach
 *   „Fertig“ beginnt er wieder von vorn (beiAbschluss schliesst z. B. die Karte).
 * - kapitel: Kapitel des Skripts wie im Quiz (`KAPITEL` der App); ab GLIEDERN_AB Experimenten eines Modus gliedert die
 *   Liste nach ihnen, sofern im Schnitt SCHNITT_AB auf ein Kapitel kommen (#107). Ohne Angabe bleibt sie flach.
 */
export function walkthroughCard(el: HTMLElement, walkthroughs: Experiment[], o: { applyTo: (hash: string) => void, urlState: () => string, acts?: Record<string, () => void>,
  notesUrl?: (anchor: string) => string, onCompletion?: (id: string) => void, storage?: string,
  list?: boolean, chance?: () => number, chapter?: readonly Chapter[] }) {
  let mode: string | undefined;
  let st: Snapshot | null = null;
  let progress: Progress = o.storage ? readSnapshot(o.storage) : emptyProgress();
  // vor jedem Schreiben neu lesen, damit ein zweiter offener Tab nichts überschreibt
  const fresh = () => { if (o.storage) progress = readSnapshot(o.storage); };
  const store_ = () => { if (o.storage) writeSnapshot(o.storage, progress); };
  el.innerHTML = '<div class="walkthrough-content"></div><p class="sr walkthrough-announcement" aria-live="polite"></p>';
  const content = (el.firstElementChild as HTMLElement);
  const announcementEl = (el.lastElementChild as HTMLElement);
  const inMode = () => walkthroughs.filter((a) => a.mode === undefined || a.mode === mode);
  /** Zeichnen und den Fokus auf das Element zum Selektor legen (Tastatur, Screenreader). */
  const draw = (focusEl: string | null = null) => {
    if (!st && o.list === false) { const a = inMode()[0]; st = a ? newProgress(concreteOf(a)) : null; }
    content.innerHTML = st ? stepHTML(st, { notesUrl: o.notesUrl, list: o.list !== false }) : listHTML(inMode(), progress, o.chapter);
    const z = focusEl ? content.querySelector(focusEl) : null;
    if (z instanceof HTMLElement) z.focus({ preventScroll: true });
  };
  let later: number | null = null;
  /**
   * Ansage über die bleibende Live-Region (erst leeren, damit auch gleicher Text erneut angesagt wird). Eine noch
   * ausstehende frühere Ansage entfällt, damit sie nicht nach dem Leeren doch noch erscheint.
 */
  const say = (t: string) => {
    if (later !== null) { cancelAnimationFrame(later); later = null; }
    announcementEl.textContent = '';
    if (t) later = requestAnimationFrame(() => { later = null; announcementEl.textContent = t; });
  };
  /**
   * Ist „Vorher“ angewandt und hat seither niemand die App bedient, zurück zum Stand vor dem Umschalten, damit die
   * App nicht im alten Zustand bleibt; eine eigene Änderung bleibt.
   */
  const restoreAfter = () => {
    if (!st || !st.previouslyActive) return;
    const i = st.way[st.way.length - 1];
    const back = st.back;
    st.previouslyActive = false; st.back = null;
    if (back !== null && o.urlState() === st.previous[i]) o.applyTo(back);
  };
  /**
   * Ablauf zu einem Experiment: fest, oder zu einem nach Vorrang gewählten Parameter erzeugt, nie dieselbe Aufgabe
   * wie zuletzt (ausser: eben gestellt, sonst die zuletzt gespielte).
 */
  const concreteOf = (a: Experiment, except?: string) => (generated(a) ? variant(a, chooseParameter(a, progress, o.chance, except ?? lastly(a, progress))) : a);
  /** @param opt fokus: false beim automatischen Start */
  const startIt = (id: string, { focusEl = true }: { focusEl?: boolean } = {}) => {
    const a = walkthroughs.find((x) => x.id === id);
    if (!a) throw new Error(`ablaufKarte: kein Ablauf „${id}“`);
    restoreAfter();
    st = newProgress(concreteOf(a)); draw(focusEl ? '.walkthrough-question' : null); say('');
  };
  /** Zur Liste. */
  const toList = (focusEl: boolean = false) => { restoreAfter(); st = null; draw(focusEl ? (o.list === false ? '.walkthrough-question' : '[data-walkthrough]') : null); say(''); };
  // ein anderer Tab hat den Stand geändert: die Liste neu zeichnen (ein laufender Ablauf bleibt)
  if (o.storage && typeof window !== 'undefined') window.addEventListener('storage', (e) => {
    if (e.key !== o.storage && e.key !== null) return;
    fresh(); if (!st) draw();
  });
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b || !(b instanceof HTMLButtonElement) || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    if (b.dataset.walkthrough) { startIt(b.dataset.walkthrough); return; }
    if (b.dataset.remove) {
      if (!confirm(t('Den Stand aller Experimente in allen Modi löschen?', 'Delete the progress of all experiments in all modes?'))) return;
      progress = emptyProgress(); store_(); draw('[data-walkthrough]'); say(t('Stand gelöscht', 'Progress deleted')); return;
    }
    const snapshot = st;
    if (!snapshot) return;
    const i = snapshot.way[snapshot.way.length - 1];
    const s = snapshot.walkthrough.steps[i];
    if (b.dataset.answer !== undefined) {
      const k = Number(b.dataset.answer);
      if (!s.action) {
        // Frage ohne Handlung: die Wahl beantwortet sie; eine andere Antwort verwirft den Stand späterer Schritte
        if (snapshot.selected[i] !== k) {
          for (const m of [snapshot.selected, snapshot.firstOne, snapshot.previous, snapshot.later_]) for (const j of Object.keys(m).map(Number)) if (!snapshot.way.includes(j)) delete m[j];
          for (const j of [...snapshot.shown]) if (!snapshot.way.includes(j)) snapshot.shown.delete(j);
        }
        snapshot.shown.add(i);
        snapshot.firstOne[i] ??= k; // aufgelöst: diese Antwort zählt
      }
      snapshot.selected[i] = k;
      draw(`[data-answer="${k}"]`); say(announcement(snapshot)); return;
    }
    if (b.dataset.do && s.action) {
      if (snapshot.selected[i] !== undefined) snapshot.firstOne[i] ??= snapshot.selected[i];
      snapshot.previous[i] = o.urlState();
      if (s.action.hash !== undefined) o.applyTo(s.action.hash);
      else o.acts?.[(s.action.act as string)]?.();
      if (st !== snapshot) return; // die App hat den Ablauf beendet (z. B. Wechsel des Modus)
      snapshot.later_[i] = o.urlState();
      snapshot.shown.add(i);
      // ohne Beobachtung (Erste Schritte) auf den Knopf zum nächsten Schritt; sie steht vor den Knöpfen und gilt sonst zuerst
      draw('.walkthrough-observation, [data-nav="next"], [data-nav="done"]'); say(announcement(snapshot)); return;
    }
    if (b.dataset.comparison) {
      if (!snapshot.previouslyActive) {
        snapshot.back = o.urlState(); o.applyTo(snapshot.previous[i]);
        if (st !== snapshot) return;
        snapshot.previouslyActive = true;
      } else restoreAfter();
      draw('[data-comparison]'); say(snapshot.previouslyActive ? t('Vorher', 'Before') : t('Nachher', 'After')); return;
    }
    const nav = b.dataset.nav;
    if (nav === 'back' && snapshot.way.length > 1) {
      restoreAfter(); snapshot.way.pop();
      // die App in den Zustand des vorigen Schritts, damit sein Text wieder passt
      const j = snapshot.way[snapshot.way.length - 1];
      if (snapshot.later_[j] !== undefined && o.urlState() !== snapshot.later_[j]) o.applyTo(snapshot.later_[j]);
      if (st !== snapshot) return;
      draw('.walkthrough-question'); say('');
    } else if (nav === 'next') {
      restoreAfter();
      const n = nextItem(snapshot.walkthrough, i, snapshot.selected[i]);
      if (n >= 0) { snapshot.way.push(n); draw('.walkthrough-question'); say(announcement(snapshot)); }
    } else if (nav === 'done' || nav === 'list' || nav === 'fresh') {
      if ((nav === 'done' || nav === 'fresh') && o.list !== false) {
        const ok = result(snapshot);
        fresh(); noteDown(progress, key_(snapshot.walkthrough), ok); store_();
        restoreAfter();
        o.onCompletion?.(snapshot.walkthrough.id); // auch bei „Neue Aufgabe“
        if (st !== snapshot) return; // die App hat die Karte umgestellt (z. B. Liste oder Modus)
        const text = ok ? t('Alle Vermutungen trafen zu.', 'All your guesses were right.') : t('Durchgespielt.', 'Played through.');
        const basis = walkthroughs.find((x) => x.id === snapshot.walkthrough.id);
        if (nav === 'fresh' && basis) {
          // neue Aufgabe derselben Art, nicht dieselbe wie eben
          st = newProgress(concreteOf(basis, snapshot.walkthrough.variant)); draw('.walkthrough-question'); say(t(`${text} Neue Aufgabe.`, `${text} New task.`));
          return;
        }
        st = null; draw(`[data-walkthrough="${snapshot.walkthrough.id}"]`); say(text);
        return;
      }
      if (nav === 'done') o.onCompletion?.(snapshot.walkthrough.id);
      toList(true);
    }
  });
  return {
    /**
     * Modus setzen: zeigt die Liste seiner Abläufe (ein laufender Ablauf eines anderen Modus endet). Bei einem Wechsel
     * wird die Live-Region geleert, damit sie nicht den Text des vorigen Modus behält (#90).
 */
    mode(m: string) {
      // ein Wechsel des Modus ist eine eigene Handlung: „Vorher“ nicht mehr herstellen
      if (st && st.walkthrough.mode !== undefined && st.walkthrough.mode !== m) st = null;
      if (m !== mode) say('');
      mode = m; draw();
    },
    startIt,
    /** Erster Ablauf des aktuellen Modus (beim ersten Aufruf) oder null. */
    firstItem: () => inMode()[0]?.id ?? null,
    /** Läuft gerade ein Ablauf? */
    running: () => st !== null,
    /** Zur Liste (z. B. beim Schliessen der Karte); stellt „Nachher“ her. */
    list: () => toList(false),
  };
}
