// Ansicht einer Einheit: links die App wie sonst (rechnet mit), darunter Kenndaten, Operationen, Lagen oder
// Basis als Reiter; rechts Lesen (das Skript, auf die Abschnitte der Einheit beschränkt), Ausprobieren (die
// Experimente dazu) und Prüfen (die Fragen dazu, mit demselben Lernstand wie im Quiz).

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { ablaufKarte } from 'kristallographie-gemeinsam/js/ablauf.ts';
import { kandidaten, stellen, pruefen, fortschrittAus, vermerken, shuffle, vorrang } from 'kristallographie-gemeinsam/js/quiz-core.ts';
import { $, element } from 'kristallographie-gemeinsam/js/seite.ts';
import { EINHEITEN, einheitVonAbschnitt, einheitVonExperiment, fragenJeEinheit } from './einheiten.ts';
import { EXPERIMENTE } from './hilfe-daten.ts';
import { KAPITEL, SPEICHER } from './quiz-kapitel.ts';

import type { Zustand } from './zustand.ts';

const QUIZSTAND = `${SPEICHER}-v1`;
const BU = ['A', 'B', 'C', 'D', 'E', 'F'];
const FARBNAMEN = ['paper', 'ink', 'muted', 'line', 'accent', 'accent2', 'upper', 'crystal', 'dir1', 'dir2', 'dir3', 'fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5'];

/** Stil des eingebetteten Skripts: nur der Text, ohne Kopf, Inhaltsverzeichnis und Fuss. */
const EINBETTUNG = `
  body > :not(.page), .toc, article > :not(section) { display: none !important; }
  [hidden] { display: none !important; }
  body { background: transparent; margin: 0; padding: 0; }
  .page { display: block; max-width: none; margin: 0; padding: 0; }
  main, article { max-width: none; margin: 0; padding: 0; background: transparent; border: 0; box-shadow: none; }
  article { padding: 2px 14px 14px; }
  article section { margin: 0 !important; padding-inline: 0 !important; padding-block: 0 !important; border-top: 0 !important; }
  article h2, article h3 { margin-top: 10px !important; }
  .fig-row3, .fig-grid5 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .to-app { display: inline-block; }
`;

export type Kontext = {
  z: Zustand;
  /** Zustand aus einer Link-Adresse, die Einheit bleibt */
  anwenden: (hash: string) => void;
  adresse: () => string;
  aktionen: Record<string, () => void>;
  aktualisieren: () => void;
};

export function einheitEinrichten({ z, anwenden, adresse, aktionen, aktualisieren }: Kontext) {
  let reiter: 'lesen' | 'probieren' | 'pruefen' = 'lesen';
  let datenReiter: 'kenndaten' | 'operationen' | 'lagen' | 'basis' = 'kenndaten';
  let gezeigt = 0; // Einheit, die gerade aufgebaut ist
  let teil = 0; // gezeigter Abschnitt im Lesen

  const rumpf = document.body;
  const inhalt = $('e-inhalt');
  const skriptFeld = $('e-skript');
  let rahmen: HTMLIFrameElement | null = null;
  let skriptBereit = false;

  // ------------------------------------------------------------------ Liste der Einheiten
  const liste = $('e-liste');
  liste.innerHTML = KAPITEL.map((k) => {
    const eigene = EINHEITEN.map((e, i) => ({ e, n: i + 1 })).filter(({ e }) => e.kapitel === k.nr);
    return `<div class="e-kap"><b>${k.nr} ${k.kurz}</b>${eigene.map(({ e, n }) => `<button type="button" data-einheit="${n}" data-tip="${t('Zeichnung und Lesetext dieser Einheit öffnen.', 'Open the drawing and the text of this unit.')}">${n}. ${e.titel}</button>`).join('')}</div>`;
  }).join('') + t('<button type="button" class="knopf e-frei" data-einheit="0" data-tip="Alle Modi und Werkzeuge ohne Einheit.">Freie App (ohne Einheit)</button>', '<button type="button" class="knopf e-frei" data-einheit="0" data-tip="All modes and tools without a unit.">Full app (without a unit)</button>');

  /** Einheit öffnen (0: freie App). Zeigt die erste Abbildung der Einheit, sobald das Skript geladen ist. */
  function oeffnen(n: number) {
    z.einheit = n;
    teil = 0; reiter = 'lesen'; datenReiter = 'kenndaten';
    const menue = element('#m-einheiten', HTMLDetailsElement);
    const verschwindet = menue.contains(document.activeElement) || document.activeElement === $('e-frei');
    menue.open = false;
    startbild = n > 0;
    aktualisieren();
    // der Knopf ist mit dem Menü bzw. der Einheit verschwunden; am Telefon steckt „Einheiten“ hinter „Menü“
    if (verschwindet) [menue.querySelector('summary'), $('menue-knopf')].find((x) => x && x.getClientRects().length > 0)?.focus();
  }
  let startbild = false;

  $('m-einheiten').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-einheit]');
    if (b instanceof HTMLElement) oeffnen(Number(b.dataset.einheit));
  });
  $('e-zurueck').addEventListener('click', () => oeffnen(Math.max(1, z.einheit - 1)));
  $('e-vor').addEventListener('click', () => oeffnen(Math.min(EINHEITEN.length, z.einheit + 1)));
  $('e-frei').addEventListener('click', () => oeffnen(0));

  // ------------------------------------------------------------------ Kenndaten und Basis als Reiter
  // Die Karten der freien App ziehen in das Feld der Einheit um und beim Verlassen zurück (dieselben Elemente,
  // dieselbe Bedienung).
  const UMZUG = ([['kenndaten', '#info'], ['operationen', '#karte-ops'], ['lagen', '#karte-lagen'], ['basis', '.bau']] as const);
  const umgezogen: { el: Element, platz: Comment }[] = [];
  function einziehen() {
    for (const [name, sel] of UMZUG) {
      const el = (document.querySelector(sel) as HTMLElement);
      const platz = document.createComment(sel);
      el.before(platz);
      el.dataset.reiter = name;
      $('e-daten-inhalt').append(el);
      umgezogen.push({ el, platz });
    }
  }
  function ausziehen() {
    for (const { el, platz } of umgezogen.splice(0)) { el.removeAttribute('data-reiter'); platz.replaceWith(el); }
  }
  $('e-daten-reiter').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-daten]');
    if (b instanceof HTMLElement) { datenReiter = (b.dataset.daten as typeof datenReiter); datenZeigen(); }
  });
  function datenZeigen() {
    const namen = z.modus === 'eg' ? ['kenndaten', 'operationen', 'lagen'] : ['kenndaten', 'basis'];
    if (!namen.includes(datenReiter)) datenReiter = 'kenndaten';
    for (const b of $('e-daten-reiter').querySelectorAll('button')) {
      b.hidden = !namen.includes(b.dataset.daten ?? '');
      b.setAttribute('aria-selected', String(b.dataset.daten === datenReiter));
    }
    $('e-daten-inhalt').dataset.zeigt = datenReiter;
  }

  // ------------------------------------------------------------------ Lesen: das Skript
  function skriptLaden() {
    if (rahmen) return;
    rahmen = document.createElement('iframe');
    rahmen.title = t('Skript', 'Notes');
    rahmen.src = t('skript.de.html', 'skript.html');
    rahmen.addEventListener('load', () => {
      const d = rahmen?.contentDocument;
      if (!d) return;
      const stil = d.createElement('style');
      stil.textContent = EINBETTUNG;
      d.head.append(stil);
      for (const a of d.querySelectorAll('.to-app')) a.textContent = t('In der Zeichnung zeigen', 'Show in the drawing');
      d.addEventListener('click', skriptKlick);
      skriptBereit = true;
      abschnittZeigen();
      ersteAbbildung();
    });
    skriptFeld.append(rahmen);
  }

  /** Links im eingebetteten Skript bleiben in der Einheit. */
  function skriptKlick(e: MouseEvent) {
    const a = (e.target as Element).closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('index.html#')) { // Abbildung: in der Zeichnung zeigen
      e.preventDefault();
      anwenden(href.slice('index.html'.length));
      if (window.matchMedia('(max-width: 999px)').matches) $('bild-a').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else if (href.startsWith('quiz.html')) {
      e.preventDefault();
      reiter = 'pruefen'; rechts();
    } else if (href.startsWith('#')) {
      const anker = href.slice(1);
      const d = (rahmen?.contentDocument as Document);
      const ziel = d.getElementById(anker);
      if (ziel?.offsetParent) return; // sichtbar: der Browser springt
      e.preventDefault();
      const n = einheitVonAbschnitt(anker);
      if (n) {
        if (n !== z.einheit) oeffnen(n);
        teil = teile().findIndex((t) => t.id === anker);
        startbild = false;
        reiter = 'lesen'; aktualisieren(); rechts();
      } else window.open(t(`skript.de.html#${anker}`, `skript.html#${anker}`), '_blank', 'noopener');
    }
  }

  /** Teile der Einheit im Skript: gegebenenfalls Einstieg des Kapitels, die Abschnitte, Rückblick. */
  function teile() {
    const e = EINHEITEN[z.einheit - 1];
    const gleiche = EINHEITEN.filter((x) => x.kapitel === e.kapitel);
    const d = rahmen?.contentDocument;
    const aus: { id: string, name: string }[] = e.abschnitte.map((id) => ({ id, name: d?.querySelector(`#${id} > h3`)?.textContent?.replace(/^\s*[\d.]+\s*/, '').trim() || id }));
    if (gleiche[0] === e) aus.unshift({ id: 'einstieg', name: t('Einstieg', 'Introduction') });
    const kap = d?.getElementById(KAPITEL[e.kapitel - 1].anker);
    const letzter = [...(kap?.querySelectorAll(':scope > section') ?? [])].at(-1);
    if (gleiche.at(-1) === e && letzter?.nextElementSibling) aus.push({ id: 'rueckblick', name: t('Rückblick', 'Review') });
    return aus;
  }

  function abschnittZeigen() {
    const d = rahmen?.contentDocument;
    if (!d || !skriptBereit || !z.einheit) return;
    const e = EINHEITEN[z.einheit - 1];
    const liste2 = teile();
    teil = Math.min(Math.max(0, teil), liste2.length - 1);
    const jetzt = liste2[teil].id;
    const anker = KAPITEL[e.kapitel - 1].anker;
    for (const kap of d.querySelectorAll('article > section')) {
      (kap as HTMLElement).hidden = kap.id !== anker;
      if (kap.id !== anker) continue;
      let gesehen = false;
      for (const kind of ([...kap.children] as HTMLElement[])) {
        const abschnitt = kind.tagName === 'SECTION' && !!kind.id;
        if (abschnitt) gesehen = true;
        kind.hidden = abschnitt ? kind.id !== jetzt : jetzt !== (gesehen ? 'rueckblick' : 'einstieg');
      }
    }
    d.documentElement.scrollTop = 0;
    const wahl = $('e-abschnitte');
    wahl.innerHTML = liste2.map((t, i) => `<button type="button" data-teil="${i}" aria-pressed="${i === teil}">${t.name}</button>`).join('');
    $('e-weiter').textContent = teil < liste2.length - 1 ? t(`Weiter: ${liste2[teil + 1].name}`, `Next: ${liste2[teil + 1].name}`) : t(`Weiter: ${mitExperiment() ? 'Ausprobieren' : 'Prüfen'}`, `Next: ${mitExperiment() ? 'Try' : 'Test'}`);
  }

  /** Beim Öffnen einer Einheit die erste Abbildung ihrer Abschnitte in die Zeichnung holen. */
  function ersteAbbildung() {
    const d = rahmen?.contentDocument;
    if (!startbild || !d || !skriptBereit || !z.einheit) return;
    startbild = false;
    for (const id of EINHEITEN[z.einheit - 1].abschnitte) {
      const hash = d.querySelector(`#${id} figure[data-app]`)?.getAttribute('data-app');
      if (hash) { anwenden(hash); return; }
    }
  }

  $('e-abschnitte').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-teil]');
    if (b instanceof HTMLElement) { teil = Number(b.dataset.teil); abschnittZeigen(); }
  });
  $('e-weiter').addEventListener('click', () => {
    if (teil < teile().length - 1) { teil += 1; abschnittZeigen(); return; }
    reiter = mitExperiment() ? 'probieren' : 'pruefen'; rechts();
    element(`#e-reiter [data-r="${reiter}"]`).focus(); // „Weiter“ ist mit dem Lesetext verschwunden
  });

  // ------------------------------------------------------------------ Ausprobieren: Experimente
  const mitExperiment = () => EXPERIMENTE.some((x) => einheitVonExperiment(x) === z.einheit);
  const karten: Map<number, HTMLElement> = new Map();
  function probieren() {
    const eigene = EXPERIMENTE.filter((x) => einheitVonExperiment(x) === z.einheit);
    let karte = karten.get(z.einheit);
    if (!karte) {
      karte = document.createElement('div');
      karten.set(z.einheit, karte);
      // ohne Modus: alle Experimente der Einheit stehen da; ihr erster Schritt stellt den Modus selbst ein
      ablaufKarte(karte, eigene.map((x) => ({ ...x, modus: undefined })), { anwenden, adresse, aktionen, skriptUrl: (a) => `skript.html#${a}`, speicher: 'ebenen-experimente', kapitel: KAPITEL }).modus(z.modus);
    }
    inhalt.replaceChildren(karte);
  }

  // ------------------------------------------------------------------ Prüfen: Fragen
  let quiz: Promise<{ fragen: ReturnType<typeof fragenJeEinheit>, bild: (angabe: string, alt: string | undefined, opt: import('kristallographie-gemeinsam/js/quiz-core.ts').BildOptionen) => string }> | null = null;
  function quizLaden() {
    quiz ??= Promise.all([import('./quiz-bank.ts'), import('./quiz-gen.ts'), import('./quiz-bild.ts')]).then(([bank, gen, bild]) => ({
      fragen: fragenJeEinheit(kandidaten(bank.BANK, gen.GENERATOREN)),
      bild: (angabe, alt, opt) => {
        const st = getComputedStyle(document.documentElement);
        const farben = bild.farbenAus(Object.fromEntries(FARBNAMEN.map((n) => [n, st.getPropertyValue(`--${n}`).trim()])));
        return `<svg viewBox="0 0 520 520" role="img" aria-label="${alt || t('Abbildung', 'Figure')}">${bild.bildInhalt(angabe, farben, opt) ?? ''}</svg>`;
      },
    }));
    return quiz;
  }
  const standLesen = () => { try { return fortschrittAus(localStorage.getItem(QUIZSTAND)); } catch { return fortschrittAus(null); } };
  /** Reihenfolge je Einheit: nie beantwortet, zuletzt falsch, dann der Rest. */
  const runden: Map<number, { i: number, folge: import('kristallographie-gemeinsam/js/quiz-core.ts').Kandidat[] }> = new Map();

  async function frage() {
    const n = z.einheit;
    inhalt.innerHTML = t('<p class="e-leer">Fragen werden geladen …</p>', '<p class="e-leer">Loading questions …</p>');
    const { fragen, bild } = await quizLaden();
    if (z.einheit !== n || reiter !== 'pruefen') return;
    const alle = fragen.get(n) ?? [];
    if (!alle.length) { inhalt.innerHTML = t('<p class="e-leer">Zu dieser Einheit gibt es keine Frage.</p>', '<p class="e-leer">There is no question for this unit.</p>'); return; }
    let runde = runden.get(n);
    if (!runde) {
      const stand = standLesen();
      runde = { i: 0, folge: shuffle(alle, Math.random).sort((a, b) => vorrang(stand, a.key) - vorrang(stand, b.key)) };
      runden.set(n, runde);
    }
    const r = runde;
    const kand = r.folge[r.i];
    const q = stellen(kand);
    const mehr = q.typ === 'mehrfach' || q.richtig.length > 1;
    const bilder = q.typ === 'text-bild' || q.typ === 'bild-bild';
    const box = document.createElement('div');
    box.className = 'e-frage';
    box.innerHTML = t(`<p class="e-zaehler">Frage ${r.i + 1} von ${r.folge.length} · Stufe ${q.stufe}${mehr ? ' · mehrere Antworten möglich' : ''}</p>
      <div class="e-text">${q.frage}</div>
      ${q.bild ? `<div class="e-bild">${bild(q.bild, q.bildAlt, q.bildOpt ?? {})}</div>` : ''}
      <div class="e-antworten${bilder ? ' bilder' : ''}">${q.antworten.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : bild(a.app, a.alt, { ...q.bildOpt, klein: true })}</button>`).join('')}</div>
      <div class="e-knoepfe"><button type="button" class="knopf" data-tun="pruefen"${mehr ? ' disabled' : ' hidden'}>Prüfen</button><button type="button" class="knopf" data-tun="weiter">${r.i + 1 < r.folge.length ? 'Nächste Frage' : 'Von vorn'}</button></div>
      <div class="e-rueck" role="status" hidden></div>`, `<p class="e-zaehler">Question ${r.i + 1} of ${r.folge.length} · level ${q.stufe}${mehr ? ' · several answers possible' : ''}</p>
      <div class="e-text">${q.frage}</div>
      ${q.bild ? `<div class="e-bild">${bild(q.bild, q.bildAlt, q.bildOpt ?? {})}</div>` : ''}
      <div class="e-antworten${bilder ? ' bilder' : ''}">${q.antworten.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${BU[i]}</b> ${typeof a === 'string' ? `<span>${a}</span>` : bild(a.app, a.alt, { ...q.bildOpt, klein: true })}</button>`).join('')}</div>
      <div class="e-knoepfe"><button type="button" class="knopf" data-tun="pruefen"${mehr ? ' disabled' : ' hidden'}>Check</button><button type="button" class="knopf" data-tun="weiter">${r.i + 1 < r.folge.length ? 'Next question' : 'Start over'}</button></div>
      <div class="e-rueck" role="status" hidden></div>`);
    const wahl: Set<number> = new Set();
    let fertig = false;
    const knoepfe = ([...box.querySelectorAll('.e-antworten button')] as HTMLButtonElement[]);
    const auswerten = () => {
      fertig = true;
      const ok = pruefen(q, [...wahl]);
      try { localStorage.setItem(QUIZSTAND, JSON.stringify(vermerken(standLesen(), kand.key, ok))); } catch { /* ohne Speicher weiter */ }
      knoepfe.forEach((b, i) => {
        b.disabled = true;
        if (q.richtig.includes(i)) b.classList.add('richtig');
        else if (wahl.has(i)) b.classList.add('falsch');
      });
      const warum = [...wahl].sort().filter((i) => !q.richtig.includes(i) && q.hinweise?.[i]).map((i) => `<p><b>${BU[i]}:</b> ${q.hinweise?.[i]}</p>`).join('');
      const richtig = ok ? '' : t(`<p>Richtig ${q.richtig.length === 1 ? 'ist' : 'sind'} ${q.richtig.map((i) => BU[i]).join(' und ')}.</p>`, `<p>${q.richtig.length === 1 ? 'The correct answer is' : 'The correct answers are'} ${q.richtig.map((i) => BU[i]).join(' and ')}.</p>`);
      const rueck = (box.querySelector('.e-rueck') as HTMLElement);
      rueck.innerHTML = `<p><b>${ok ? t('Richtig.', 'Correct.') : t('Nicht richtig.', 'Not correct.')}</b></p>${warum}${richtig}<p>${q.erklaerung}</p>
        <p class="e-links">${q.skript && einheitVonAbschnitt(q.skript) ? t(`<button type="button" data-lesen="${q.skript}">Im Skript nachlesen</button>`, `<button type="button" data-lesen="${q.skript}">Read it up in the notes</button>`) : ''}${q.app ? t(`<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">In der Zeichnung zeigen</button>`, `<button type="button" data-app="${q.app.replace(/&/g, '&amp;')}">Show in the drawing</button>`) : ''}</p>
        ${q.quelle ? t(`<p class="e-quelle">Quelle: ${q.quelle}</p>`, `<p class="e-quelle">Source: ${q.quelle}</p>`) : ''}`;
      rueck.hidden = false;
      (box.querySelector('[data-tun="pruefen"]') as HTMLElement).hidden = true;
    };
    box.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      if (b.dataset.i !== undefined && !fertig) {
        const i = Number(b.dataset.i);
        if (!mehr) { wahl.add(i); b.setAttribute('aria-pressed', 'true'); auswerten(); return; }
        if (wahl.has(i)) wahl.delete(i); else wahl.add(i);
        b.setAttribute('aria-pressed', String(wahl.has(i)));
        (box.querySelector('[data-tun="pruefen"]') as HTMLButtonElement).disabled = !wahl.size;
      } else if (b.dataset.tun === 'pruefen') auswerten();
      else if (b.dataset.tun === 'weiter') { r.i = (r.i + 1) % r.folge.length; frage(); }
      else if (b.dataset.app) anwenden(b.dataset.app);
      else if (b.dataset.lesen) {
        const ziel = einheitVonAbschnitt(b.dataset.lesen);
        if (ziel !== z.einheit) oeffnen(ziel);
        startbild = false; reiter = 'lesen';
        teil = teile().findIndex((t) => t.id === b.dataset.lesen);
        aktualisieren(); rechts();
      }
    });
    inhalt.replaceChildren(box);
    inhalt.scrollTop = 0;
  }

  // ------------------------------------------------------------------ Rechte Seite
  $('e-reiter').addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button[data-r]');
    if (b instanceof HTMLElement) { reiter = (b.dataset.r as typeof reiter); rechts(); }
  });
  function rechts() {
    if (reiter === 'probieren' && !mitExperiment()) reiter = 'lesen';
    for (const b of $('e-reiter').querySelectorAll('button')) {
      b.setAttribute('aria-selected', String(b.dataset.r === reiter));
      b.hidden = b.dataset.r === 'probieren' && !mitExperiment();
    }
    skriptFeld.hidden = reiter !== 'lesen';
    inhalt.hidden = reiter === 'lesen';
    if (reiter === 'probieren') probieren();
    else if (reiter === 'pruefen') frage();
    else abschnittZeigen();
  }

  return {
    /** Ansicht an den Zustand angleichen (bei jedem Aktualisieren). */
    abgleichen() {
      const n = z.einheit;
      rumpf.classList.toggle('in-einheit', n > 0);
      if (!n) {
        if (gezeigt) { ausziehen(); gezeigt = 0; }
        return;
      }
      if (!gezeigt) einziehen();
      datenZeigen();
      if (gezeigt !== n) {
        gezeigt = n;
        const e = EINHEITEN[n - 1];
        $('e-titel').textContent = e.titel;
        $('e-meta').textContent = t(`Einheit ${n} von ${EINHEITEN.length} · Kapitel ${e.kapitel}`, `Unit ${n} of ${EINHEITEN.length} · chapter ${e.kapitel}`);
        ($('e-zurueck') as HTMLButtonElement).disabled = n === 1;
        ($('e-vor') as HTMLButtonElement).disabled = n === EINHEITEN.length;
        for (const b of liste.querySelectorAll('button[data-einheit]')) b.setAttribute('aria-current', String(Number((b as HTMLElement).dataset.einheit) === n));
        skriptLaden();
        rechts();
        ersteAbbildung();
      }
    },
  };
}
