// Quiz: Auswahl, Ziehen, Auswerten und Fortschritt, ohne Zugriff auf die Seite (testbar mit Node).
// Die Seite (quiz-seite.ts) zeigt die Fragen an. Fragen, Generatoren und Kapitel liefert die App.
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
//   import type { Frage, Generator, Kapitel } from 'kristallographie-gemeinsam/js/quiz-core.ts';

import { t } from './language.ts';

export type Stufe = 1 | 2 | 3;
export type Status = 'entwurf' | 'geprüft';
export type Fragetyp = 'einfach' | 'mehrfach' | 'bild-text' | 'text-bild' | 'bild-bild';
/** Was die Bildfunktion der App versteht, üblich eine Link-Adresse der App. */
export type Bildangabe = string;
/** An die Bildfunktion der App weitergereicht; klein für Antwortbilder. */
export type BildOptionen = { klein?: boolean, [name: string]: unknown };
/** Antwort als Bild (Fragetypen 'text-bild' und 'bild-bild'). */
export type Bildantwort = { app: Bildangabe, alt: string };
/**
 * Inhalt einer Frage, ohne Einordnung (so liefert ihn ein Generator).
 * antworten: HTML bzw. bei 'text-bild' und 'bild-bild' Bilder; richtig: Indizes der richtigen Antworten;
 * hinweise: je Antwort, warum falsch (null bei richtigen); pruefung: Angaben für eine Nachrechnung in den Tests der
 * App (Aufbau legt die App fest; art, falls angegeben, nennt die Fragenliste als Art der Nachrechnung).
 */
export type Frageinhalt = {
  typ: Fragetyp;
  frage: string;
  lernziel?: string;
  bild?: Bildangabe;
  bildAlt?: string;
  bildOpt?: BildOptionen;
  antworten: (string | Bildantwort)[];
  richtig: number[];
  hinweise?: (string | null)[] | null;
  erklaerung: string;
  skript?: string;
  app?: string;
  quelle: string;
  pruefung?: { art?: string, [name: string]: unknown };
};
/** Frage mit Einordnung. */
export type Frage = Frageinhalt & { id: string, stufe: Stufe, kapitel: number, status: Status };
/** Gestellte Frage: Antworten gemischt, key wie beim Kandidaten. */
export type GestellteFrage = Frage & { key: string };
/**
 * Erzeugte Fragen: je Stufe Parameter, je Parameter eine Frage.
 */
export type Generator = {
  id: string;
  kapitel: number;
  status: Status;
  stufen: Stufe[];
  params: (s: Stufe) => string[];
  make: (p: string, s: Stufe) => Frageinhalt;
};
/** Kapitel des Skripts. */
export type Kapitel = { nr: number, titel: string, kurz: string, anker: string };
/** Kandidat für ein Quiz: eine handgeschriebene Frage oder ein Parameter eines Generators. */
export type Kandidat = { key: string, stufe: Stufe, kapitel: number, frage?: Frage, gen?: Generator, param?: string };
/** Antworten auf eine Frage: Versuche n, davon richtig r, letzte richtig (1) oder falsch (0), Zeitpunkt t. */
export type Antwortstand = { n: number, r: number, letzte: 0 | 1, t: number };
/** Fortschritt im Browser. */
export type Fortschritt = { v: 1, fragen: Record<string, Antwortstand> };

/** Die drei Stufen (Konzept „Quiz“, Abschnitt 2). */
export const STUFEN: Record<Stufe, { name: string, text: string }> = {
  1: { name: t('Grundlagen', 'Basics'), text: t('Hauptthemen des Grundstoffs: ein Begriff, ein Schritt, ein Bild.', 'Main topics of the core material: one term, one step, one picture.') },
  2: { name: t('Anwendung', 'Application'), text: t('Nur Grundstoff, aber mehrschrittig; auch Randthemen.', 'Core material only, but with several steps; side topics too.') },
  3: { name: t('Vertiefung', 'In depth'), text: t('Zusätzlich die Vertiefungen des Skripts.', 'Also the in-depth parts of the notes.') },
};

/** Anteile der Stufen in einem Quiz der gewählten Stufe (höchste Stufe zuerst). */
export const ANTEILE: Record<Stufe, Partial<Record<Stufe, number>>> = { 1: { 1: 1 }, 2: { 2: 0.7, 1: 0.3 }, 3: { 3: 0.5, 2: 0.3, 1: 0.2 } };
/** Höchstens dieser Anteil eines Quiz stammt aus demselben Generator, solange die gewählte Länge so erreichbar ist (ziehen()). */
export const GEN_ANTEIL = 0.3;
/** Höchstens dieser Anteil eines Quiz sind erzeugte Fragen, alle Generatoren zusammen (Vorgabe 25.10.2026). Reichen die
 *  handgeschriebenen Fragen dafür nicht, gilt nur „nie mehr erzeugte als handgeschriebene“ (ziehen(), LEITFADEN.md Abschn. 7). */
export const GEN_GESAMT = 0.5;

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

export function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sichtbar = (status: Status, entwurf: boolean) => status === 'geprüft' || entwurf;

/**
 * Alle Kandidaten für ein Quiz: handgeschriebene Fragen und je Generator eine Kandidatin je Parameter.
 * Kandidat: { key, stufe, kapitel, frage?: Frage, gen?: Generator, param? }.
 */
export function kandidaten(bank: readonly Frage[], gens: readonly Generator[], { entwurf = false }: { entwurf?: boolean } = {}): Kandidat[] {
  const out: Kandidat[] = [];
  for (const q of bank) if (sichtbar(q.status, entwurf)) out.push({ key: q.id, stufe: q.stufe, kapitel: q.kapitel, frage: q });
  for (const g of gens) {
    if (!sichtbar(g.status, entwurf)) continue;
    for (const s of g.stufen) for (const param of g.params(s)) out.push({ key: `${g.id}:${param}`, stufe: s, kapitel: g.kapitel, gen: g, param });
  }
  // Der Schlüssel trägt den Fortschritt und enthält keine Stufe: Ein Parameter darf nur auf einer Stufe vorkommen.
  // Geprüft werden nur sichtbare Kandidaten; die Tests der Apps rufen kandidaten() deshalb mit { entwurf: true } auf.
  const gesehen: Map<string, Kandidat> = new Map();
  for (const k of out) {
    const vorher = gesehen.get(k.key);
    if (vorher) {
      throw new Error(k.gen
        ? `Quiz: Generator ${k.gen.id} hat den Parameter ${k.param} auf Stufe ${vorher.stufe} und ${k.stufe}; Parameter müssen über alle Stufen eindeutig sein`
        : `Quiz: Schlüssel ${k.key} doppelt (Frage-ID oder Generator-Schlüssel); jeder Schlüssel nur einmal`);
    }
    gesehen.set(k.key, k);
  }
  return out;
}

/**
 * Wie viele Kandidaten je Kapitel und Stufe (für die Startseite).
 */
export function zaehlen(kands: readonly Kandidat[]): Record<number, Record<Stufe, number>> {
  const n: Record<number, Record<Stufe, number>> = {};
  for (const k of kands) {
    n[k.kapitel] ??= { 1: 0, 2: 0, 3: 0 };
    n[k.kapitel][k.stufe] += 1;
  }
  return n;
}

/**
 * Vorrang beim Ziehen: nie beantwortet, zuletzt falsch, dann der Rest (je Gruppe zufällig).
 */
function nachVorrang(list: readonly Kandidat[], progress: Fortschritt | null, rand: () => number) {
  return shuffle(list, rand).sort((a, b) => vorrang(progress, a.key) - vorrang(progress, b.key));
}

/**
 * Vorrang eines Schlüssels beim Ziehen: 0 nie beantwortet, 1 zuletzt falsch, 2 zuletzt richtig (auch für die
 * erzeugten Experimente in ablauf.ts, damit beide gleich wählen).
 */
export function vorrang(progress: Fortschritt | null | undefined, key: string) {
  const p = progress?.fragen?.[key];
  return !p ? 0 : p.letzte ? 2 : 1;
}

/**
 * Zieht n Kandidaten für ein Quiz der Stufe `stufe` aus den gewählten Kapiteln.
 * Stufe s enthält auch Fragen der niedrigeren Stufen (ANTEILE); fehlt Nachschub, füllen die anderen Stufen auf.
 * `nur`: nur diese Schlüssel (Wiederholen der falsch beantworteten Fragen).
 */
export function ziehen(kands: readonly Kandidat[], { stufe, kapitel = null, n = 10, progress = null, rand = Math.random, nur = null }: { stufe: Stufe, kapitel?: number[] | null, n?: number, progress?: Fortschritt | null, rand?: () => number, nur?: string[] | null }): Kandidat[] {
  let pool = kands.filter((k) => k.stufe <= stufe && (!kapitel || kapitel.includes(k.kapitel)));
  if (nur) pool = pool.filter((k) => nur.includes(k.key));
  // auch wenn das Quiz mangels handgeschriebener Fragen kürzer wird: g ≤ (h + g) · GEN_GESAMT, also g ≤ h · GEN_GESAMT / (1 − GEN_GESAMT)
  const hand = pool.filter((k) => !k.gen).length;
  const genGesamt = Math.min(Math.floor(n * GEN_GESAMT), Math.floor((hand * GEN_GESAMT) / (1 - GEN_GESAMT)));
  // zuerst streng, bezogen auf die tatsächliche Länge (LEITFADEN.md Abschn. 7): abgerundet, ohne Mindestwert
  const genMax = Math.floor(Math.min(n, hand + genGesamt) * GEN_ANTEIL);
  const genZahl: Record<string, number> = {};
  let genSumme = 0;
  const gewaehlt: Kandidat[] = [];
  const nimm = (k: Kandidat) => {
    if (gewaehlt.length >= n || gewaehlt.includes(k)) return false;
    if (k.gen && !nur) {
      if ((genZahl[k.gen.id] || 0) >= genMax || genSumme >= genGesamt) return false;
      genZahl[k.gen.id] = (genZahl[k.gen.id] || 0) + 1;
      genSumme += 1;
    }
    gewaehlt.push(k);
    return true;
  };
  const anteile = ANTEILE[stufe];
  for (const s of (Object.keys(anteile).map(Number) as Stufe[]).sort((a, b) => b - a)) {
    const soll = Math.round(n * (anteile[s] as number));
    let genommen = 0;
    for (const k of nachVorrang(pool.filter((x) => x.stufe === s), progress, rand)) {
      if (genommen >= soll) break;
      if (nimm(k)) genommen += 1;
    }
  }
  // auffüllen, wenn eine Stufe zu wenige Fragen hat
  for (const k of nachVorrang(pool, progress, rand)) { if (gewaehlt.length >= n) break; nimm(k); }
  // Fiel das Quiz kürzer aus als erwartet, zuletzt gewählte erzeugte Fragen streichen, bis beide Grenzen gelten
  /** Index der zuletzt gewählten erzeugten Frage (eines Generators oder irgendeines). */
  const zuletzt = (id?: string) => { for (let i = gewaehlt.length - 1; i >= 0; i--) { const g = gewaehlt[i].gen; if (g && (!id || g.id === id)) return i; } return -1; };
  while (!nur) {
    const laenge = gewaehlt.length;
    const id = Object.keys(genZahl).find((x) => genZahl[x] > Math.floor(laenge * GEN_ANTEIL));
    const i = id !== undefined ? zuletzt(id) : genSumme > Math.floor(laenge * GEN_GESAMT) ? zuletzt() : -1;
    if (i < 0) break;
    const weg = (gewaehlt.splice(i, 1)[0].gen as Generator);
    genZahl[weg.id] -= 1;
    genSumme -= 1;
  }
  // Reichen die handgeschriebenen Fragen mit den strengen Grenzen nicht für die gewählte Länge, gilt nur noch:
  // nie mehr erzeugte als handgeschriebene Fragen (LEITFADEN.md Abschn. 7). Aufgefüllt wird gleichmässig
  // über die Generatoren: jeweils aus dem Generator mit den wenigsten Fragen, innerhalb davon nach Vorrang.
  if (!nur && gewaehlt.length < n) {
    // erzeugte Fragen neu verteilen (die strenge Runde hat sie nach Vorrang, nicht gleichmässig gewählt)
    const nurHand = gewaehlt.filter((k) => !k.gen);
    gewaehlt.length = 0;
    gewaehlt.push(...nurHand);
    for (const id of Object.keys(genZahl)) delete genZahl[id];
    genSumme = 0;
    const handImQuiz = nurHand.length;
    const rest = nachVorrang(pool.filter((k) => k.gen), progress, rand);
    while (gewaehlt.length < n && genSumme < handImQuiz) {
      let wahl: Kandidat | null = null;
      for (const k of rest) {
        const id = (k.gen as Generator).id;
        if (!gewaehlt.includes(k) && (!wahl || (genZahl[id] || 0) < (genZahl[(wahl.gen as Generator).id] || 0))) wahl = k;
      }
      if (!wahl) break;
      const id = (wahl.gen as Generator).id;
      gewaehlt.push(wahl);
      genZahl[id] = (genZahl[id] || 0) + 1;
      genSumme += 1;
    }
  }
  return shuffle(gewaehlt, rand);
}

/**
 * Konkrete Frage zu einem Kandidaten, mit gemischten Antworten (richtig und hinweise umnummeriert).
 */
export function stellen(kand: Kandidat, rand: () => number = Math.random): GestellteFrage {
  // ohne Frage stammt der Kandidat von einem Generator (kandidaten())
  const gen = (kand.gen as Generator);
  const q0 = kand.frage || { ...gen.make((kand.param as string), kand.stufe), id: kand.key, stufe: kand.stufe, kapitel: gen.kapitel, status: gen.status };
  const order = shuffle(q0.antworten.map((_, i) => i), rand);
  const h = q0.hinweise;
  return {
    ...q0,
    key: kand.key,
    antworten: order.map((i) => q0.antworten[i]),
    hinweise: h ? order.map((i) => h[i]) : null,
    richtig: q0.richtig.map((i) => order.indexOf(i)).sort((a, b) => a - b),
  };
}

/**
 * Richtig nur, wenn genau die richtigen Antworten gewählt sind.
 */
export function pruefen(q: { richtig: readonly number[] }, gewaehlt: readonly number[]) {
  const a = [...new Set(gewaehlt)].sort((x, y) => x - y);
  return a.length === q.richtig.length && a.every((x, i) => x === q.richtig[i]);
}

// ------------------------------------------------------------------ Fortschritt (lokal im Browser)
export const leererFortschritt = (): Fortschritt => ({ v: 1, fragen: {} });

/**
 * Gespeicherten Fortschritt lesen; Unbrauchbares ergibt einen leeren Fortschritt.
 */
export function fortschrittAus(text: string | null): Fortschritt {
  try {
    const p = JSON.parse((text as string)); // null (nichts gespeichert) ergibt null
    if (p && p.v === 1 && p.fragen && typeof p.fragen === 'object' && !Array.isArray(p.fragen)) return p;
  } catch { /* leer weiter */ }
  return leererFortschritt();
}

/**
 * Antwort vermerken: Zahl der Versuche n, davon richtig r, letzte Antwort richtig (1) oder falsch (0).
 */
export function vermerken(progress: Fortschritt, key: string, ok: boolean, t: number = Date.now()) {
  const p = progress.fragen[key] || { n: 0, r: 0, letzte: 0, t: 0 };
  progress.fragen[key] = { n: p.n + 1, r: p.r + (ok ? 1 : 0), letzte: ok ? 1 : 0, t };
  return progress;
}

/**
 * Je Kapitel: Zahl der Kandidaten und davon zuletzt richtig beantwortet.
 */
export function stand(kands: readonly Kandidat[], progress: Fortschritt): Record<number, { gesamt: number, richtig: number }> {
  const out: Record<number, { gesamt: number, richtig: number }> = {};
  for (const k of kands) {
    out[k.kapitel] ??= { gesamt: 0, richtig: 0 };
    out[k.kapitel].gesamt += 1;
    if (progress.fragen[k.key]?.letzte) out[k.kapitel].richtig += 1;
  }
  return out;
}
