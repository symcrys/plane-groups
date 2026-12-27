// Quiz-Seite: Auswahl, Fragen mit sofortiger Rückmeldung, Auswertung, Fortschritt im Browser.
// Die Logik steht in quiz-core.ts; Fragen, Generatoren, Kapitel und Bilder liefert die App (initQuiz).
// Stile in css/quiz.css; den Aufbau der Seite (IDs) zeigt vorlagen/quiz.html.

import { LANG, t } from './language.ts';
import {
  STUFEN, kandidaten, zaehlen, ziehen, stellen, pruefen,
  fortschrittAus, leererFortschritt, vermerken, stand,
} from './quiz-core.ts';
import { $, eingabe, knopf, eingabetasteBegrenzen } from './seite.ts';

import type { Frage, Generator, Kapitel, Stufe, GestellteFrage, BildOptionen, Bildantwort, Fortschritt } from './quiz-core.ts';
/**
 * Laufendes Quiz: gestellte Fragen, aktuelle Nummer i, gegebene Antworten.
 */
export type Runde = { fragen: GestellteFrage[], i: number, antworten: { key: string, ok: boolean, frage: GestellteFrage }[] };

const ALLE_STUFEN: Stufe[] = [1, 2, 3];

/**
 * Quiz einrichten.
 * bank: handgeschriebene Fragen; generatoren: erzeugte Fragen; kapitel: [{ nr, titel, kurz, anker }].
 * speicher: Präfix der Einträge im Browser (<Präfix>-v1 Fortschritt, -entwurf, -lauf); nur nach Leitfaden Abschn. 7 und 8 ändern (Umbenennen verwirft den Lernstand).
 * bild(angabe, alt, opt): SVG (HTML) zu einer Bildangabe; opt.klein für Antwortbilder.
 * app, skript: Seiten der App und des Skripts (Links in der Rückmeldung).
 */
export function initQuiz({ bank, generatoren = [], kapitel, speicher, bild, app = 'index.html', skript = 'skript.html' }: { bank: readonly Frage[]; generatoren?: readonly Generator[]; kapitel: readonly Kapitel[]; speicher: string; bild: (angabe: string, alt: string | undefined, opt: BildOptionen) => string; app?: string; skript?: string }) {
  const KAPITEL = kapitel;
  const FORTSCHRITT = `${speicher}-v1`;
  // Elemente der Seite (Aufbau wie in vorlagen/app/quiz.html): $, eingabe, knopf aus seite.ts, geprüft
  const eingaben = (id: string, sel: string) => ($(id).querySelectorAll(sel) as NodeListOf<HTMLInputElement>);
  const antwortKnoepfe = () => ($('antworten').querySelectorAll('.antwort') as NodeListOf<HTMLButtonElement>);
  /** Zeichenfläche einer Abbildung. */
  const art = (fig: Element) => (fig.querySelector('.fig-art') as HTMLElement);
  /** Kapitel einer Frage (jede Frage gehört zu einem Kapitel der App). */
  const kapitelVon = (nr: number) => (KAPITEL.find((k) => k.nr === nr) as Kapitel);
  const START = new URLSearchParams(location.search);
  // Ungeprüfte Fragen (Entwürfe): Schalter auf der Startseite, im Browser gemerkt; quiz.html?entwurf schaltet ihn ein
  const ENTWURF = `${speicher}-entwurf`;
  let entwurf = START.has('entwurf');
  try { entwurf = entwurf || localStorage.getItem(ENTWURF) === '1'; } catch { /* ohne Speicher weiter */ }
  // Links aus dem Skript („Lernziele prüfen“): quiz.html?kap=4&stufe=1 wählt Kapitel und Stufe vor
  const startKap = (START.get('kap') || '').split(',').map(Number).filter((n) => KAPITEL.some((k) => k.nr === n));
  const startStufe = Number(START.get('stufe'));
  const GEPRUEFT = kandidaten(bank, generatoren, {});
  const ALLE = kandidaten(bank, generatoren, { entwurf: true });
  let KANDS = entwurf ? ALLE : GEPRUEFT;
  let ANZ = zaehlen(KANDS);
  const BU = ['A', 'B', 'C', 'D', 'E', 'F'];

  // ------------------------------------------------------------------ Fortschritt (localStorage, abgesichert)
  function laden() {
    try { return fortschrittAus(localStorage.getItem(FORTSCHRITT)); } catch { return leererFortschritt(); }
  }
  function sichern(p: Fortschritt) {
    try { localStorage.setItem(FORTSCHRITT, JSON.stringify(p)); } catch { /* ohne Speicher weiter */ }
  }
  let fortschritt = laden();

  // ------------------------------------------------------------------ Auswahl
  const wahl = { stufe: ALLE_STUFEN.find((s) => s === startStufe) ?? 1, n: 10 };

  function anzahl(stufe: Stufe, kap: number[] | null) {
    let n = 0;
    for (const k of KAPITEL) if (!kap || kap.includes(k.nr)) for (const s of ALLE_STUFEN) if (s <= stufe) n += ANZ[k.nr]?.[s] || 0;
    return n;
  }

  function zeigeStufen() {
    const box = $('stufen');
    box.innerHTML = '';
    for (const s of ALLE_STUFEN) {
      const eigene = KAPITEL.reduce((n, k) => n + (ANZ[k.nr]?.[s] || 0), 0);
      const lab = document.createElement('label');
      lab.className = 'stufe';
      lab.innerHTML = t(`<input type="radio" name="stufe" value="${s}"${eigene ? '' : ' disabled'}>
        <span class="nr">Stufe ${s}</span><b>${STUFEN[s].name}</b><span class="t">${STUFEN[s].text}</span>
        <span class="n">${eigene ? `${eigene} ${eigene === 1 ? 'Frage' : 'Fragen'}${s > 1 ? `, dazu die der Stufe${s > 2 ? 'n 1 und 2' : ' 1'}` : ''}` : 'folgt'}</span>`, `<input type="radio" name="stufe" value="${s}"${eigene ? '' : ' disabled'}>
        <span class="nr">Level ${s}</span><b>${STUFEN[s].name}</b><span class="t">${STUFEN[s].text}</span>
        <span class="n">${eigene ? `${eigene} ${eigene === 1 ? 'question' : 'questions'}${s > 1 ? `, plus those of level${s > 2 ? 's 1 and 2' : ' 1'}` : ''}` : 'to come'}</span>`);
      box.append(lab);
    }
    if (!KAPITEL.some((k) => ANZ[k.nr]?.[wahl.stufe])) wahl.stufe = ALLE_STUFEN.find((s) => KAPITEL.some((k) => ANZ[k.nr]?.[s])) || 1;
    eingaben('stufen', `input[value="${wahl.stufe}"]`)[0].checked = true;
  }

  /** Schalter „Auch ungeprüfte Fragen zeigen“: Kandidaten, Zählungen und Auswahl neu. */
  function zeigeEntwurf() {
    const n = ALLE.length - GEPRUEFT.length;
    $('vorschau').hidden = n === 0;
    eingabe('entwurf-schalter').checked = entwurf;
    $('entwurf-hinweis').textContent = t(`${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} noch nicht fachlich durchgesehen; im Quiz tragen sie die Markierung „Entwurf“.`, `${n} ${n === 1 ? 'question has' : 'questions have'} not yet been reviewed for content; in the quiz they are marked “Draft”.`);
    KANDS = entwurf ? ALLE : GEPRUEFT;
    ANZ = zaehlen(KANDS);
    $('leer').hidden = KANDS.length > 0;
    $('auswahl').hidden = !KANDS.length;
    if (KANDS.length) { zeigeStufen(); zeigeKapitel(); }
    zeigeStand();
  }

  function zeigeKapitel() {
    const box = $('kapitel');
    const vorher = new Set([...eingaben('kapitel', 'input:checked')].map((i) => Number(i.value)));
    if (!box.children.length) startKap.forEach((n) => vorher.add(n));
    box.innerHTML = '';
    for (const k of KAPITEL) {
      const n = anzahl(wahl.stufe, [k.nr]);
      const lab = document.createElement('label');
      lab.className = 'chip';
      lab.title = k.titel;
      const an = n > 0 && (!vorher.size || vorher.has(k.nr));
      lab.innerHTML = `<input type="checkbox" value="${k.nr}"${n ? '' : ' disabled'}${an ? ' checked' : ''}> ${k.nr} ${k.kurz} <small>${n ? n : t('folgt', 'to come')}</small>`;
      box.append(lab);
    }
    // Vorgewähltes Kapitel ohne Fragen in dieser Stufe: alle Kapitel mit Fragen wählen
    if (!box.querySelector('input:checked')) eingaben('kapitel', 'input:not(:disabled)').forEach((i) => { i.checked = true; });
    aktualisiereStart();
  }

  function gewaehlteKapitel() {
    return [...eingaben('kapitel', 'input:checked')].map((i) => Number(i.value));
  }

  function aktualisiereStart() {
    const kap = gewaehlteKapitel();
    knopf('los').disabled = !kap.length || !anzahl(wahl.stufe, kap);
  }

  /** Stand je Kapitel für die gewählte Stufe (mit den niedrigeren), gezählt wie in der Auswahl darüber. */
  function zeigeStand() {
    const st = stand(KANDS.filter((k) => k.stufe <= wahl.stufe), fortschritt);
    $('stand-stufe').textContent = wahl.stufe === 1 ? t('Stufe 1', 'Level 1') : t(`Stufen 1–${wahl.stufe}`, `Levels 1–${wahl.stufe}`);
    const ul = $('stand');
    ul.innerHTML = '';
    for (const k of KAPITEL) {
      const s = st[k.nr];
      if (!s) continue;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * s.richtig) / s.gesamt}%"></i></span><span class="z">${s.richtig} von ${s.gesamt}</span>`, `<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * s.richtig) / s.gesamt}%"></i></span><span class="z">${s.richtig} of ${s.gesamt}</span>`);
      ul.append(li);
    }
    $('stand-card').hidden = !ul.children.length;
  }

  // ------------------------------------------------------------------ Laufendes Quiz (nur dieser Tab)
  // Das laufende Quiz übersteht so ein Neuladen, den Zurück-Knopf und einen Abstecher in App oder Skript im selben
  // Tab (z. B. über die Links im Kopf). Es gilt nur für diesen Tab und endet mit der Auswertung.
  const LAUF = `${speicher}-lauf`;
  function laufSichern() {
    try { sessionStorage.setItem(LAUF, JSON.stringify({ v: 1, lang: LANG, runde, gewaehlt: [...gewaehlt], beantwortet })); } catch { /* ohne Speicher weiter */ }
  }
  function laufLoeschen() {
    try { sessionStorage.removeItem(LAUF); } catch { /* ohne Speicher weiter */ }
  }
  function laufLaden() {
    try {
      const l: { v: 1, lang: string, runde: Runde, gewaehlt: number[], beantwortet: boolean } | null = JSON.parse((sessionStorage.getItem(LAUF) as string)); // nichts gespeichert: null
      const r = l?.runde;
      // die Fragen sind mit ihren Texten gespeichert: nach einem Sprachwechsel beginnt das Quiz neu
      if (l?.v !== 1 || l.lang !== LANG || !Array.isArray(r?.fragen) || !Array.isArray(r.antworten) || !(r.i >= 0 && r.i < r.fragen.length)) return null;
      return l;
    } catch { return null; }
  }

  // ------------------------------------------------------------------ Ablauf
  let runde: Runde | null = null;

  function starten(nur: string[] | null = null) {
    const kap = nur ? null : gewaehlteKapitel();
    const auswahl = ziehen(KANDS, { stufe: nur ? 3 : wahl.stufe, kapitel: kap, n: nur ? nur.length : wahl.n, progress: fortschritt, nur });
    if (!auswahl.length) return;
    runde = { fragen: auswahl.map((k) => stellen(k)), i: 0, antworten: [] };
    ansicht('frage-view');
    zeigeFrage();
    laufSichern();
  }

  function ansicht(id: string) {
    for (const v of ['start', 'frage-view', 'ende']) $(v).hidden = v !== id;
    window.scrollTo({ top: 0 });
  }

  /**
   * Ein Knopf, der mit seiner Handlung verschwindet, gibt den Fokus weiter (Leitfaden Abschn. 5.4): auf den Anfang
   * dessen, was jetzt da ist, eine Überschrift oder die Frage. Nicht auf einen Knopf, sonst würde ein zweites Drücken der
   * Eingabetaste gleich antworten oder ein neues Quiz starten.
   */
  function fokusNach(id: string, handlung: () => void) {
    const a = document.activeElement;
    handlung();
    if (a && a !== document.body && a.getClientRects().length) return;
    const ziel = $(id);
    ziel.tabIndex = -1;
    ziel.focus({ preventScroll: true });
  }

  /**
   * Abbildung einer Bildangabe (SVG als HTML), gezeichnet von der App.
 */
  const bildSVG = (angabe: string, alt: string | undefined, opt: BildOptionen = {}) => bild(angabe, alt, opt);

  /** Antworten sind Bilder (Fragetypen „text-bild“ und „bild-bild“). */
  const bildAntworten = (q: Frage) => q.typ === 'text-bild' || q.typ === 'bild-bild';

  let gewaehlt: Set<number> = new Set();
  let beantwortet = false;

  function zeigeFrage() {
    if (!runde) return;
    const q = runde.fragen[runde.i];
    const kap = kapitelVon(q.kapitel);
    gewaehlt = new Set();
    beantwortet = false;
    $('fort').style.width = `${(100 * runde.i) / runde.fragen.length}%`;
    $('zaehler').textContent = t(`Frage ${runde.i + 1} von ${runde.fragen.length}`, `Question ${runde.i + 1} of ${runde.fragen.length}`);
    $('tag-kap').textContent = t(`Kap. ${kap.nr} · ${kap.titel}`, `Ch. ${kap.nr} · ${kap.titel}`);
    $('tag-stufe').textContent = t(`Stufe ${q.stufe}`, `Level ${q.stufe}`);
    $('tag-entwurf').hidden = q.status === 'geprüft';
    $('frage').innerHTML = q.frage;
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    $('mehrfach').hidden = !mehr;
    $('pruefen').hidden = !mehr;
    knopf('pruefen').disabled = true;
    const fig = $('bild');
    fig.hidden = !q.bild;
    if (q.bild) art(fig).innerHTML = bildSVG(q.bild, q.bildAlt, q.bildOpt);
    const ul = $('antworten');
    ul.className = `antworten${mehr ? ' mehrfach' : ''}${bildAntworten(q) ? ' bilder' : ''}`;
    ul.innerHTML = '';
    q.antworten.forEach((a, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'antwort';
      b.dataset.i = String(i);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = bildAntworten(q)
        ? `<span class="bu">${BU[i]}</span><div class="fig-art">${bildSVG((a as Bildantwort).app, (a as Bildantwort).alt, { ...q.bildOpt, klein: true })}</div>`
        : `<span class="bu">${BU[i]}</span><span>${a}</span>`;
      b.addEventListener('click', () => waehle(i));
      li.append(b);
      ul.append(li);
    });
    $('rueck').hidden = true;
    $('weiter').textContent = runde.i + 1 < runde.fragen.length ? t('Weiter', 'Next') : t('Zur Auswertung', 'To the results');
  }

  function waehle(i: number) {
    if (beantwortet || !runde) return;
    const q = runde.fragen[runde.i];
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    if (!mehr) { gewaehlt = new Set([i]); auswerten(); return; }
    if (gewaehlt.has(i)) gewaehlt.delete(i); else gewaehlt.add(i);
    for (const b of antwortKnoepfe()) b.setAttribute('aria-pressed', String(gewaehlt.has(Number(b.dataset.i))));
    knopf('pruefen').disabled = !gewaehlt.size;
    laufSichern();
  }

  function auswerten() {
    if (!runde) return;
    const q = runde.fragen[runde.i];
    beantwortet = true;
    const ok = pruefen(q, [...gewaehlt]);
    runde.antworten.push({ key: q.key, ok, frage: q });
    vermerken(fortschritt, q.key, ok);
    sichern(fortschritt);
    zeigeRueckmeldung(q, ok);
    laufSichern();
    $('weiter').focus({ preventScroll: true });
    $('rueck').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /**
   * Markierung der Antworten und Rückmeldung (auch beim Wiederherstellen eines laufenden Quiz).
 */
  function zeigeRueckmeldung(q: GestellteFrage, ok: boolean) {
    if (!runde) return;
    for (const b of antwortKnoepfe()) {
      const i = Number(b.dataset.i);
      const r = q.richtig.includes(i);
      b.disabled = true;
      b.setAttribute('aria-pressed', String(gewaehlt.has(i)));
      if (r && gewaehlt.has(i)) b.classList.add('richtig');
      else if (r) b.classList.add('richtig', 'verpasst');
      else if (gewaehlt.has(i)) b.classList.add('falsch');
    }
    $('pruefen').hidden = true;
    const teil = !ok && q.richtig.some((i) => gewaehlt.has(i));
    $('urteil').textContent = ok ? t('Richtig.', 'Right.') : teil ? t('Teilweise richtig.', 'Partly right.') : t('Nicht richtig.', 'Not right.');
    $('rueck').classList.toggle('falsch', !ok);
    // Hinweise zu den gewählten falschen Antworten und zu verpassten richtigen
    const warum = [];
    for (const i of [...gewaehlt].sort()) {
      if (!q.richtig.includes(i) && q.hinweise?.[i]) warum.push(`<p><b>${BU[i]}:</b> ${q.hinweise[i]}</p>`);
    }
    const verpasst = q.richtig.filter((i) => !gewaehlt.has(i));
    if (!ok && verpasst.length) warum.push(t(`<p>Richtig ${verpasst.length === 1 ? 'ist' : 'sind'} ${verpasst.map((i) => BU[i]).join(' und ')}${q.richtig.length > verpasst.length ? ' ebenfalls' : ''}.</p>`, `<p>${verpasst.map((i) => BU[i]).join(' and ')} ${verpasst.length === 1 ? 'is' : 'are'}${q.richtig.length > verpasst.length ? ' also' : ''} correct.</p>`));
    $('warum').innerHTML = warum.join('');
    $('erklaerung').innerHTML = q.erklaerung;
    const kap = kapitelVon(q.kapitel);
    // Lernziel der Frage (wörtlich aus dem Skript), damit sich die Frage einordnen lässt
    $('lernziel').hidden = !q.lernziel;
    $('lernziel').innerHTML = q.lernziel ? t(`<b>Lernziel (Kap. ${kap.nr}):</b> ${q.lernziel}`, `<b>Learning goal (ch. ${kap.nr}):</b> ${q.lernziel}`) : '';
    const links = [t(`<a href="${skript}#${q.skript || kap.anker}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Im Skript nachlesen</a>`, `<a href="${skript}#${q.skript || kap.anker}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Read about it in the notes</a>`)];
    if (q.app) links.push(t(`<a href="${app}${q.app}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">In der App öffnen</a>`, `<a href="${app}${q.app}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Open in the app</a>`));
    $('links').innerHTML = links.join('');
    $('quelle').textContent = t(`Quelle: ${q.quelle}`, `Source: ${q.quelle}`);
    $('rueck').hidden = false;
    $('fort').style.width = `${(100 * (runde.i + 1)) / runde.fragen.length}%`;
  }

  function weiter() {
    if (!runde) return;
    if (runde.i + 1 < runde.fragen.length) { runde.i += 1; zeigeFrage(); ansicht('frage-view'); laufSichern(); return; }
    zeigeEnde();
  }

  function zeigeEnde() {
    if (!runde) return;
    const a = runde.antworten;
    const r = a.filter((x) => x.ok).length;
    $('ergebnis').textContent = t(`${r} von ${a.length} richtig`, `${r} of ${a.length} right`);
    const ul = $('ende-kap');
    ul.innerHTML = '';
    for (const k of KAPITEL) {
      const ak = a.filter((x) => x.frage.kapitel === k.nr);
      if (!ak.length) continue;
      const rk = ak.filter((x) => x.ok).length;
      const li = document.createElement('li');
      li.innerHTML = t(`<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} von ${ak.length}</span>`, `<span>${k.nr} ${k.titel}</span><span class="bar"><i style="width:${(100 * rk) / ak.length}%"></i></span><span class="z">${rk} of ${ak.length}</span>`);
      ul.append(li);
    }
    const falsch = a.filter((x) => !x.ok);
    const ol = $('falschliste');
    ol.innerHTML = '';
    for (const x of falsch) {
      const kap = kapitelVon(x.frage.kapitel);
      const li = document.createElement('li');
      li.innerHTML = t(`${x.frage.frage} <a href="${skript}#${x.frage.skript || kap.anker}" target="_blank" rel="noopener" title="Öffnet in einem neuen Tab; das Quiz bleibt hier offen">Skript →</a>`, `${x.frage.frage} <a href="${skript}#${x.frage.skript || kap.anker}" target="_blank" rel="noopener" title="Opens in a new tab; the quiz stays open here">Notes →</a>`);
      ol.append(li);
    }
    $('falsch-card').hidden = !falsch.length;
    $('wiederholen').hidden = !falsch.length;
    laufLoeschen();
    ansicht('ende');
    zeigeStand();
  }

  /** Ein laufendes Quiz dieses Tabs fortsetzen, an derselben Frage und mit der gegebenen Antwort. */
  function wiederherstellen() {
    const l = laufLaden();
    if (!l) return;
    const r = l.runde;
    runde = r;
    ansicht('frage-view');
    zeigeFrage();
    gewaehlt = new Set(l.gewaehlt);
    const q = r.fragen[r.i];
    const letzte = r.antworten[r.antworten.length - 1];
    if (l.beantwortet && letzte?.key === q.key) {
      beantwortet = true;
      zeigeRueckmeldung(q, letzte.ok);
    } else {
      for (const b of antwortKnoepfe()) b.setAttribute('aria-pressed', String(gewaehlt.has(Number(b.dataset.i))));
      knopf('pruefen').disabled = !gewaehlt.size;
    }
  }

  // ------------------------------------------------------------------ Start
  eingabetasteBegrenzen(); // sonst überspringt eine gehaltene Taste die Rückmeldung: Nach der Antwort steht der Fokus auf „Weiter“
  zeigeEntwurf();
  $('entwurf-schalter').addEventListener('change', (e) => {
    entwurf = (e.target as HTMLInputElement).checked;
    try { localStorage.setItem(ENTWURF, entwurf ? '1' : '0'); } catch { /* ohne Speicher weiter */ }
    zeigeEntwurf();
  });
  $('stufen').addEventListener('change', (e) => { wahl.stufe = (Number((e.target as HTMLInputElement).value) as Stufe); zeigeKapitel(); zeigeStand(); });
  $('kapitel').addEventListener('change', aktualisiereStart);
  $('auswahl').addEventListener('change', (e) => { const t = (e.target as HTMLInputElement); if (t.name === 'anzahl') wahl.n = Number(t.value); });
  $('auswahl').addEventListener('submit', (e) => { e.preventDefault(); fokusNach('frage', () => starten()); });
  $('pruefen').addEventListener('click', auswerten);
  const naechste = () => fokusNach(runde && runde.i + 1 < runde.fragen.length ? 'frage' : 'ergebnis', weiter);
  $('weiter').addEventListener('click', naechste);
  $('abbrechen').addEventListener('click', () => {
    if (runde?.antworten.length) fokusNach('ergebnis', zeigeEnde);
    else fokusNach('start-title', () => { laufLoeschen(); ansicht('start'); zeigeStand(); });
  });
  $('neu').addEventListener('click', () => fokusNach('start-title', () => { ansicht('start'); zeigeStand(); }));
  $('wiederholen').addEventListener('click', () => fokusNach('frage', () => { if (runde) starten(runde.antworten.filter((x) => !x.ok).map((x) => x.key)); }));
  wiederherstellen();
  $('reset').addEventListener('click', () => {
    if (!confirm(t('Den gespeicherten Stand für alle Fragen löschen?', 'Delete the saved progress for all questions?'))) return;
    fortschritt = leererFortschritt();
    sichern(fortschritt);
    zeigeStand();
  });
  // Tastatur: 1–6 bzw. A–F wählt, Enter prüft oder geht weiter
  document.addEventListener('keydown', (e) => {
    if ($('frage-view').hidden || !runde || e.ctrlKey || e.metaKey || e.altKey) return;
    const ziel = (e.target as Element);
    if (ziel.closest('a, input, textarea, select')) return;
    const q = runde.fragen[runde.i];
    let i = '123456'.indexOf(e.key);
    if (i < 0) i = 'abcdef'.indexOf(e.key.toLowerCase());
    if (i >= 0 && i < q.antworten.length && !beantwortet && e.key.length === 1) { e.preventDefault(); waehle(i); return; }
    if (e.key === 'Enter' && !ziel.closest('button')) {
      if (beantwortet) { e.preventDefault(); naechste(); }
      else if (gewaehlt.size && !$('pruefen').hidden) { e.preventDefault(); auswerten(); }
    }
  });
  // Farbschema gewechselt: Bilder der aktuellen Frage mit den neuen Farben neu zeichnen
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if ($('frage-view').hidden || !runde) return;
    const q = runde.fragen[runde.i];
    if (q.bild) art($('bild')).innerHTML = bildSVG(q.bild, q.bildAlt, q.bildOpt);
    if (bildAntworten(q)) {
      const bilder = (q.antworten as Bildantwort[]);
      $('antworten').querySelectorAll('.antwort .fig-art').forEach((el, i) => { el.innerHTML = bildSVG(bilder[i].app, bilder[i].alt, { ...q.bildOpt, klein: true }); });
    }
  });
}
