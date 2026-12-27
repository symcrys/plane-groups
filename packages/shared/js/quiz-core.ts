// Quiz: Auswahl, Ziehen, Auswerten und Fortschritt, ohne Zugriff auf die Seite (testbar mit Node).
// Die Seite (quiz-page.ts) zeigt die Fragen an. Fragen, Generatoren und Kapitel liefert die App.
//
// Frage (handgeschrieben, in der Fragenbank der App):
//   id, stufe (1–3), kapitel (Nummer im Skript), lernziel (wörtlich aus dem Skript), status ('entwurf' | 'geprüft'),
//   typ: 'einfach' | 'mehrfach' | 'bild-text' (Frage mit Bild) | 'text-bild' (Antworten sind Bilder)
//   | 'bild-bild' (Frage mit Bild, Antworten sind Bilder),
//   frage (HTML), bild (Bildangabe), bildAlt, bildOpt (an die Bildfunktion der App weitergereicht),
//   antworten (HTML bzw. bei 'text-bild' und 'bild-bild' { app: Bildangabe, alt }),
//   richtig (Indizes), hinweise (je Antwort: warum falsch; null bei richtigen),
//   erklaerung, skript (Anker im Skript), app (Link-Adresse einer Ansicht der App), quelle.
//   Bildangabe: was die Bildfunktion der App versteht, üblich eine Link-Adresse der App.
// Generator (erzeugte Fragen): { id, kapitel, status, stufen: [s], params(s) → [p], make(p, s) → Frage ohne
//   id, stufe, kapitel, status }; je Parameter entsteht eine Kandidatin.
//
// Die Typen dazu (Frage, Generator, Kapitel usw.) stehen unten; eine App bindet sie ein mit
//   import type { Frage, Generator, Kapitel } from 'crystallography-shared/js/quiz-core.ts';

import { t } from './language.ts';

export type Level = 1 | 2 | 3;
export type Status = 'design' | 'reviewed';
export type QuestionType = 'simple' | 'multiple' | 'image-text' | 'text-image' | 'image-image';
/** Was die Bildfunktion der App versteht, üblich eine Link-Adresse der App. */
export type ImageSpec = string;
/** An die Bildfunktion der App weitergereicht; klein für Antwortbilder. */
export type ImageOptions = { small?: boolean, [name: string]: unknown };
/** Antwort als Bild (Fragetypen 'text-bild' und 'bild-bild'). */
export type ImageAnswer = { app: ImageSpec, alt: string };
/**
 * Inhalt einer Frage, ohne Einordnung (so liefert ihn ein Generator).
 * antworten: HTML bzw. bei 'text-bild' und 'bild-bild' Bilder; richtig: Indizes der richtigen Antworten;
 * hinweise: je Antwort, warum falsch (null bei richtigen); pruefung: Angaben für eine Nachrechnung in den Tests der
 * App (Aufbau legt die App fest; art, falls angegeben, nennt die Fragenliste als Art der Nachrechnung).
 */
export type QuestionContent = {
  type: QuestionType;
  question: string;
  learningGoal?: string;
  image?: ImageSpec;
  imageAlt?: string;
  imageOpt?: ImageOptions;
  answers: (string | ImageAnswer)[];
  correct: number[];
  notes_?: (string | null)[] | null;
  explanation: string;
  notes?: string;
  app?: string;
  source: string;
  checkRun?: { art?: string, [name: string]: unknown };
};
/** Frage mit Einordnung. */
export type Question = QuestionContent & { id: string, level: Level, chapter: number, status: Status };
/** Gestellte Frage: Antworten gemischt, key wie beim Kandidaten. */
export type PosedQuestion = Question & { key: string };
/**
 * Erzeugte Fragen: je Stufe Parameter, je Parameter eine Frage.
 */
export type Generator = {
  id: string;
  chapter: number;
  status: Status;
  levels: Level[];
  params: (s: Level) => string[];
  make: (p: string, s: Level) => QuestionContent;
};
/** Kapitel des Skripts. */
export type Chapter = { no: number, title: string, short: string, anchor: string };
/** Kandidat für ein Quiz: eine handgeschriebene Frage oder ein Parameter eines Generators. */
export type Candidate = { key: string, level: Level, chapter: number, question?: Question, gen?: Generator, param?: string };
/** Antworten auf eine Frage: Versuche n, davon richtig r, letzte richtig (1) oder falsch (0), Zeitpunkt t. */
export type AnswerState = { n: number, r: number, lastOne: 0 | 1, t: number };
/** Fortschritt im Browser. */
export type Progress = { v: 1, questions: Record<string, AnswerState> };

/** Die drei Stufen (Konzept „Quiz“, Abschnitt 2). */
export const LEVELS: Record<Level, { name: string, text: string }> = {
  1: { name: t('Grundlagen', 'Basics'), text: t('Hauptthemen des Grundstoffs: ein Begriff, ein Schritt, ein Bild.', 'Main topics of the core material: one term, one step, one picture.') },
  2: { name: t('Anwendung', 'Application'), text: t('Nur Grundstoff, aber mehrschrittig; auch Randthemen.', 'Core material only, but with several steps; side topics too.') },
  3: { name: t('Vertiefung', 'In depth'), text: t('Zusätzlich die Vertiefungen des Skripts.', 'Also the in-depth parts of the notes.') },
};

/** Anteile der Stufen in einem Quiz der gewählten Stufe (höchste Stufe zuerst). */
export const SHARES: Record<Level, Partial<Record<Level, number>>> = { 1: { 1: 1 }, 2: { 2: 0.7, 1: 0.3 }, 3: { 3: 0.5, 2: 0.3, 1: 0.2 } };
/** Höchstens dieser Anteil eines Quiz stammt aus demselben Generator, solange die gewählte Länge so erreichbar ist (ziehen()). */
export const GEN_SHARE = 0.3;
/** Höchstens dieser Anteil eines Quiz sind erzeugte Fragen, alle Generatoren zusammen (Vorgabe 25.10.2026). Reichen die
 *  handgeschriebenen Fragen dafür nicht, gilt nur „nie mehr erzeugte als handgeschriebene“ (ziehen(), LEITFADEN.md Abschn. 7). */
export const GEN_TOTAL = 0.5;

/**
 * Reproduzierbarer Zufall (mulberry32), für Tests mit festem Startwert.
 */
export function rng(seed: number = Date.now()): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[], edge: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(edge() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const visible = (status: Status, drafts: boolean) => status === 'reviewed' || drafts;

/**
 * Alle Kandidaten für ein Quiz: handgeschriebene Fragen und je Generator eine Kandidatin je Parameter.
 * Kandidat: { key, stufe, kapitel, frage?: Frage, gen?: Generator, param? }.
 */
export function candidates(bank: readonly Question[], gens: readonly Generator[], { design: drafts = false }: { design?: boolean } = {}): Candidate[] {
  const out: Candidate[] = [];
  for (const q of bank) if (visible(q.status, drafts)) out.push({ key: q.id, level: q.level, chapter: q.chapter, question: q });
  for (const g of gens) {
    if (!visible(g.status, drafts)) continue;
    for (const s of g.levels) for (const param of g.params(s)) out.push({ key: `${g.id}:${param}`, level: s, chapter: g.chapter, gen: g, param });
  }
  // Der Schlüssel trägt den Fortschritt und enthält keine Stufe: Ein Parameter darf nur auf einer Stufe vorkommen.
  // Geprüft werden nur sichtbare Kandidaten; die Tests der Apps rufen kandidaten() deshalb mit { entwurf: true } auf.
  const seen: Map<string, Candidate> = new Map();
  for (const k of out) {
    const previous = seen.get(k.key);
    if (previous) {
      throw new Error(k.gen
        ? `Quiz: Generator ${k.gen.id} hat den Parameter ${k.param} auf Stufe ${previous.level} und ${k.level}; Parameter müssen über alle Stufen eindeutig sein`
        : `Quiz: Schlüssel ${k.key} doppelt (Frage-ID oder Generator-Schlüssel); jeder Schlüssel nur einmal`);
    }
    seen.set(k.key, k);
  }
  return out;
}

/**
 * Wie viele Kandidaten je Kapitel und Stufe (für die Startseite).
 */
export function count_(kands: readonly Candidate[]): Record<number, Record<Level, number>> {
  const n: Record<number, Record<Level, number>> = {};
  for (const k of kands) {
    n[k.chapter] ??= { 1: 0, 2: 0, 3: 0 };
    n[k.chapter][k.level] += 1;
  }
  return n;
}

/**
 * Vorrang beim Ziehen: nie beantwortet, zuletzt falsch, dann der Rest (je Gruppe zufällig).
 */
function byPriority(list: readonly Candidate[], progress: Progress | null, edge: () => number) {
  return shuffle(list, edge).sort((a, b) => priority(progress, a.key) - priority(progress, b.key));
}

/**
 * Vorrang eines Schlüssels beim Ziehen: 0 nie beantwortet, 1 zuletzt falsch, 2 zuletzt richtig (auch für die
 * erzeugten Experimente in walkthrough.ts, damit beide gleich wählen).
 */
export function priority(progress: Progress | null | undefined, key: string) {
  const p = progress?.questions?.[key];
  return !p ? 0 : p.lastOne ? 2 : 1;
}

/**
 * Zieht n Kandidaten für ein Quiz der Stufe `stufe` aus den gewählten Kapiteln.
 * Stufe s enthält auch Fragen der niedrigeren Stufen (ANTEILE); fehlt Nachschub, füllen die anderen Stufen auf.
 * `nur`: nur diese Schlüssel (Wiederholen der falsch beantworteten Fragen).
 */
export function drag(kands: readonly Candidate[], { level: level, chapter: chapter = null, n = 10, progress = null, edge = Math.random, only: only = null }: { level: Level, chapter?: number[] | null, n?: number, progress?: Progress | null, edge?: () => number, only?: string[] | null }): Candidate[] {
  let pool = kands.filter((k) => k.level <= level && (!chapter || chapter.includes(k.chapter)));
  if (only) pool = pool.filter((k) => only.includes(k.key));
  // auch wenn das Quiz mangels handgeschriebener Fragen kürzer wird: g ≤ (h + g) · GEN_GESAMT, also g ≤ h · GEN_GESAMT / (1 − GEN_GESAMT)
  const hand = pool.filter((k) => !k.gen).length;
  const genTotal = Math.min(Math.floor(n * GEN_TOTAL), Math.floor((hand * GEN_TOTAL) / (1 - GEN_TOTAL)));
  // zuerst streng, bezogen auf die tatsächliche Länge (LEITFADEN.md Abschn. 7): abgerundet, ohne Mindestwert
  const genMax = Math.floor(Math.min(n, hand + genTotal) * GEN_SHARE);
  const genCount: Record<string, number> = {};
  let genSum = 0;
  const selected: Candidate[] = [];
  const take = (k: Candidate) => {
    if (selected.length >= n || selected.includes(k)) return false;
    if (k.gen && !only) {
      if ((genCount[k.gen.id] || 0) >= genMax || genSum >= genTotal) return false;
      genCount[k.gen.id] = (genCount[k.gen.id] || 0) + 1;
      genSum += 1;
    }
    selected.push(k);
    return true;
  };
  const shares = SHARES[level];
  for (const s of (Object.keys(shares).map(Number) as Level[]).sort((a, b) => b - a)) {
    const expected_ = Math.round(n * (shares[s] as number));
    let taken = 0;
    for (const k of byPriority(pool.filter((x) => x.level === s), progress, edge)) {
      if (taken >= expected_) break;
      if (take(k)) taken += 1;
    }
  }
  // auffüllen, wenn eine Stufe zu wenige Fragen hat
  for (const k of byPriority(pool, progress, edge)) { if (selected.length >= n) break; take(k); }
  // Fiel das Quiz kürzer aus als erwartet, zuletzt gewählte erzeugte Fragen streichen, bis beide Grenzen gelten
  /** Index der zuletzt gewählten erzeugten Frage (eines Generators oder irgendeines). */
  const lastly = (id?: string) => { for (let i = selected.length - 1; i >= 0; i--) { const g = selected[i].gen; if (g && (!id || g.id === id)) return i; } return -1; };
  while (!only) {
    const length_ = selected.length;
    const id = Object.keys(genCount).find((x) => genCount[x] > Math.floor(length_ * GEN_SHARE));
    const i = id !== undefined ? lastly(id) : genSum > Math.floor(length_ * GEN_TOTAL) ? lastly() : -1;
    if (i < 0) break;
    const way = (selected.splice(i, 1)[0].gen as Generator);
    genCount[way.id] -= 1;
    genSum -= 1;
  }
  // Reichen die handgeschriebenen Fragen mit den strengen Grenzen nicht für die gewählte Länge, gilt nur noch:
  // nie mehr erzeugte als handgeschriebene Fragen (LEITFADEN.md Abschn. 7). Aufgefüllt wird gleichmässig
  // über die Generatoren: jeweils aus dem Generator mit den wenigsten Fragen, innerhalb davon nach Vorrang.
  if (!only && selected.length < n) {
    // erzeugte Fragen neu verteilen (die strenge Runde hat sie nach Vorrang, nicht gleichmässig gewählt)
    const handOnly = selected.filter((k) => !k.gen);
    selected.length = 0;
    selected.push(...handOnly);
    for (const id of Object.keys(genCount)) delete genCount[id];
    genSum = 0;
    const handInQuiz = handOnly.length;
    const rest = byPriority(pool.filter((k) => k.gen), progress, edge);
    while (selected.length < n && genSum < handInQuiz) {
      let choice: Candidate | null = null;
      for (const k of rest) {
        const id = (k.gen as Generator).id;
        if (!selected.includes(k) && (!choice || (genCount[id] || 0) < (genCount[(choice.gen as Generator).id] || 0))) choice = k;
      }
      if (!choice) break;
      const id = (choice.gen as Generator).id;
      selected.push(choice);
      genCount[id] = (genCount[id] || 0) + 1;
      genSum += 1;
    }
  }
  return shuffle(selected, edge);
}

/**
 * Konkrete Frage zu einem Kandidaten, mit gemischten Antworten (richtig und hinweise umnummeriert).
 */
export function spots(cand: Candidate, edge: () => number = Math.random): PosedQuestion {
  // ohne Frage stammt der Kandidat von einem Generator (kandidaten())
  const gen = (cand.gen as Generator);
  const q0 = cand.question || { ...gen.make((cand.param as string), cand.level), id: cand.key, level: cand.level, chapter: gen.chapter, status: gen.status };
  const order = shuffle(q0.answers.map((_, i) => i), edge);
  const h = q0.notes_;
  return {
    ...q0,
    key: cand.key,
    answers: order.map((i) => q0.answers[i]),
    notes_: h ? order.map((i) => h[i]) : null,
    correct: q0.correct.map((i) => order.indexOf(i)).sort((a, b) => a - b),
  };
}

/**
 * Richtig nur, wenn genau die richtigen Antworten gewählt sind.
 */
export function check(q: { correct: readonly number[] }, selected: readonly number[]) {
  const a = [...new Set(selected)].sort((x, y) => x - y);
  return a.length === q.correct.length && a.every((x, i) => x === q.correct[i]);
}

// ------------------------------------------------------------------ Fortschritt (lokal im Browser)
export const emptyProgress = (): Progress => ({ v: 1, questions: {} });

/**
 * Gespeicherten Fortschritt lesen; Unbrauchbares ergibt einen leeren Fortschritt.
 */
export function progressFrom(text: string | null): Progress {
  try {
    const p = JSON.parse((text as string)); // null (nichts gespeichert) ergibt null
    if (p && p.v === 1 && p.questions && typeof p.questions === 'object' && !Array.isArray(p.questions)) return p;
  } catch { /* leer weiter */ }
  return emptyProgress();
}

/**
 * Antwort vermerken: Zahl der Versuche n, davon richtig r, letzte Antwort richtig (1) oder falsch (0).
 */
export function noteDown(progress: Progress, key: string, ok: boolean, t: number = Date.now()) {
  const p = progress.questions[key] || { n: 0, r: 0, lastOne: 0, t: 0 };
  progress.questions[key] = { n: p.n + 1, r: p.r + (ok ? 1 : 0), lastOne: ok ? 1 : 0, t };
  return progress;
}

/**
 * Je Kapitel: Zahl der Kandidaten und davon zuletzt richtig beantwortet.
 */
export function snapshot(kands: readonly Candidate[], progress: Progress): Record<number, { total: number, correct: number }> {
  const out: Record<number, { total: number, correct: number }> = {};
  for (const k of kands) {
    out[k.chapter] ??= { total: 0, correct: 0 };
    out[k.chapter].total += 1;
    if (progress.questions[k.key]?.lastOne) out[k.chapter].correct += 1;
  }
  return out;
}
