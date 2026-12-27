// Hilfeseite einer App (Leitfaden Abschn. 5.3, #24, #114): eine Anleitung zur Bedienung. Aufbau (Entscheidung Thomas,
// 15.11.2026): Überblick (Zweck, Teile, Modi, Aufbau der Werkbank), Bedienkonzepte, je Modus Nachschlagen (Seitenleiste,
// Tafeln, Kenndaten), Anleitungen und Experimente, dann typische Fragen und zuletzt Link, Speicher, offline, Export,
// Geräte und Tastatur. Gemeinsame Texte in js/hilfe-gemeinsam.ts, die der App in ihrer js/hilfe-daten.ts (Typ HilfeDaten),
// die Seite selbst in hilfe.html.
//
// Bilder: tools/hilfe-bilder.ts erzeugt sie im hellen Modus unter hilfe/: je Schritt einer Anleitung mit `zeige` einen
// Ausschnitt mit umrahmtem Bedienelement (<Ablauf>-<Nr>.png), je Bereich zum Nachschlagen einen Ausschnitt mit
// nummerierten Marken (<Modus>-<Bereich>.png, im Überblick <Bereich>.png). pruefeHilfe() ist für die Tests der App.

import { t } from './language.ts';
import { erzeugt, ohneHTML, nachKapitel, kapitelTitel } from './ablauf.ts';
import { UEBERBLICK, KONZEPTE, TECHNIK } from './hilfe-gemeinsam.ts';

import type { Ablauf, BildHandlung, Experiment, Schritt } from './ablauf.ts';
import type { Kapitel } from './quiz-core.ts';

/**
 * Modus der App: Kennung wie in `Ablauf.modus`, Name wie auf dem Tab, Link-Adresse, die ihn wählt (z. B. `#m=form`),
 * zweck: wozu er dient (HTML ohne Blockelemente, ein bis zwei Sätze; die Seite setzt ihn in ein `<p>` bzw. `<li>`).
 */
export type HilfeModus = { id: string, name: string, hash: string, zweck?: string };
/** Abschnitt mit Text (HTML): Bedienkonzept oder gemeinsamer Text. */
export type HilfeText = { id: string, titel: string, text: string };
/**
 * Eintrag eines Bereichs: Name und Erklärung (HTML). zeige: Selektor des Elements, das im Bild eine nummerierte Marke
 * bekommt (möglichst mit `#id` am Anfang, dann prüft pruefeHilfe die ID; sonst z. B. `header.top`); Einträge ohne `zeige` stehen ohne Nummer darunter. id: Anker des Eintrags (auf der Seite
 * `<Modus>-<id>`), z. B. Ziel eines ⓘ.
 */
export type HilfeEintrag = { id?: string, zeige?: string, name: string, text: string };
/**
 * Bereich zum Nachschlagen (Seitenleiste, Tafel, Kenndaten) in einem Modus; ohne `modus` in jedem Modus, je mit eigenem
 * Bild. text: Einleitung (HTML mit Absätzen `<p>`); Name und Text eines Eintrags ohne Blockelemente. Anker auf der Seite `<Modus>-<id>`. Das Bild zeigt den Ausschnitt `ausschnitt` (Selektor; ohne: der Baustein um
 * die Marken, z. B. Karte oder Tafel) im Zustand `adresse` (ohne: die Adresse des Modus), die Einträge mit `zeige`
 * nummeriert in ihrer Reihenfolge.
 */
export type HilfeBereich = { id: string, modus?: string, titel: string, text?: string, ausschnitt?: string, adresse?: string,
  eintraege: HilfeEintrag[] };
/**
 * Typische Frage: Antwort (HTML), app: Link-Adresse, die es in der App zeigt, skript: Anker im Skript.
 */
export type HilfeFrage = { id: string, frage: string, antwort: string, app?: string, skript?: string };
/**
 * Daten der Hilfeseite. modi: Modi der App; zweck: Zweck der App (HTML mit Absätzen `<p>`); ueberblick: Bereich „Aufbau der App“ (Bild der
 * ganzen App, Anker `aufbau`); konzepte: Bedienkonzepte der App (nach den gemeinsamen); bereiche: zum Nachschlagen je
 * Modus; ersteSchritte und anleitungen: Anleitungen je Modus (gleicher Typ, die Erste Schritte auch als Karte in der
 * App, die anleitungen nur hier); experimente: wie in der App; fragen: typische Fragen. ergaenzungen: HTML, das an einen
 * gemeinsamen Text (js/hilfe-gemeinsam.ts, nach Kennung) angehängt wird; ohne: gemeinsame Texte, die für die App nicht
 * gelten. repo: GitHub-Repository (`owner/name`) für Rückmeldungen. app: Seite der App (Standard index.html), skript:
 * Seite des Skripts (Standard skript.html), bilder: Ordner der Bilder (Standard hilfe/), kapitel: Kapitel des Skripts wie
 * im Quiz (#107).
 */
export type HilfeDaten = { modi: HilfeModus[], ersteSchritte: Ablauf[], experimente: Experiment[], zweck?: string,
  ueberblick?: HilfeBereich, konzepte?: HilfeText[], bereiche?: HilfeBereich[], anleitungen?: Ablauf[],
  fragen?: HilfeFrage[], ergaenzungen?: Record<string, string>, ohne?: string[], repo?: string, app?: string,
  skript?: string, bilder?: string, kapitel?: readonly Kapitel[] };
/**
 * Ein Bild der Hilfeseite: Dateiname (ohne Ordner), Link-Adresse des Zustands, Bedienhandlungen davor (`vorher` des
 * Schritts: Klick auf einen Selektor oder Ziehen über Punkte in Bruchteilen seiner Breite und Höhe), Selektoren der
 * markierten Elemente (nummeriert, wenn `nummern`, sonst umrahmt), Ausschnitt (Selektor) und Herkunft für Meldungen.
 */
export type HilfeBild = { datei: string, adresse: string, vorher?: BildHandlung[], zeige: string[], nummern: boolean, ausschnitt?: string,
  quelle: string };

/** Name des Parameters, mit dem die Hilfeseite ein Experiment in der App startet (`index.html?experiment=<id>#…`). */
export const EXPERIMENT_PARAM = 'experiment';

/** Attributwert maskieren. */
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const modusVon = (d: HilfeDaten, id: string | undefined) => d.modi.find((m) => m.id === id) ?? d.modi[0];
/** Anleitungen eines Modus (ohne Modus: der erste). */
const anleitungenIn = (d: HilfeDaten, m: HilfeModus) => [...d.ersteSchritte, ...(d.anleitungen ?? [])].filter((a) => (a.modus ?? d.modi[0].id) === m.id);
/** Bereiche eines Modus (ohne Modus: jeder). */
const bereicheIn = (d: HilfeDaten, m: HilfeModus) => (d.bereiche ?? []).filter((b) => b.modus === undefined || b.modus === m.id);
/** Experimente eines Modus (ohne Modus: jeder, wie in der App). */
const experimenteIn = (d: HilfeDaten, m: HilfeModus) => d.experimente.filter((e) => e.modus === undefined || e.modus === m.id);
/** Gemeinsame Texte einer Gruppe ohne die ausgelassenen. */
const gemeinsam = (d: HilfeDaten, liste: readonly HilfeText[]) => liste.filter((t) => !(d.ohne ?? []).includes(t.id));

/** Anker eines Bereichs bzw. Eintrags in einem Modus. */
const imModus = (m: HilfeModus, id: string) => `${m.id}-${id}`;
/** Dateiname des Bildes eines Bereichs (ohne Modus: der Überblick). */
const bereichDatei = (b: HilfeBereich, m?: HilfeModus) => `${m ? imModus(m, b.id) : b.id}.png`;

/**
 * Die Bilder der Hilfeseite. Anleitungen: je Schritt mit `zeige` eines; Zustand `bild` des Schritts, sonst die Adresse
 * des letzten Schritts davor, der eine hat (`handlung.hash` oder `bild`), sonst die des Modus. Aktionen der App
 * (`handlung.aktion`) wirken nicht auf die Bilder; ein Schritt nach einer Aktion braucht deshalb `bild`, wenn sein
 * Bild deren Wirkung zeigen soll, und `vorher` für Zustand, der nicht in der Adresse steht (gilt nur für sein Bild). Bereiche: je Bereich und Modus eines, wenn er Einträge mit `zeige` hat.
 */
export function hilfeBilder(d: HilfeDaten): HilfeBild[] {
  const bilder: HilfeBild[] = [];
  const bereich = (b: HilfeBereich, m: HilfeModus, imm?: HilfeModus) => {
    const zeige = b.eintraege.flatMap((e) => (e.zeige ? [e.zeige] : []));
    if (zeige.length) bilder.push({ datei: bereichDatei(b, imm), adresse: b.adresse ?? m.hash, zeige, nummern: true, ...(b.ausschnitt ? { ausschnitt: b.ausschnitt } : {}), quelle: imm ? imModus(imm, b.id) : b.id });
  };
  if (d.ueberblick) bereich(d.ueberblick, d.modi[0]);
  for (const m of d.modi) for (const b of bereicheIn(d, m)) bereich(b, m, m);
  for (const a of [...d.ersteSchritte, ...(d.anleitungen ?? [])]) {
    let adresse = modusVon(d, a.modus)?.hash ?? '';
    a.schritte.forEach((s, i) => {
      if (s.bild) adresse = s.bild;
      if (s.zeige) bilder.push({ datei: `${a.id}-${i + 1}.png`, adresse, ...(s.vorher ? { vorher: s.vorher } : {}), zeige: [s.zeige], nummern: false, quelle: t(`${a.id}, Schritt ${i + 1}`, `${a.id}, step ${i + 1}`) });
      if (s.handlung?.hash) adresse = s.handlung.hash;
    });
  }
  return bilder;
}

/** Erster Schritt eines Experiments (bei einem erzeugten der zum ersten Parameter, als Beispiel). */
const ersterSchritt = (e: Experiment): Schritt | undefined => {
  if (!erzeugt(e)) return e.schritte[0];
  const p = e.params();
  return p.length ? e.make(p[0])[0] : undefined;
};

/** Bild als HTML. */
const bildHTML = (src: string, alt: string) => `<figure class="hilfe-bild"><img src="${attr(src)}" alt="${attr(alt)}"></figure>`;

/**
 * Gemeinsamer Text mit Ergänzung der App, als Abschnitt mit Überschrift (h3) und Anker `<praefix><id>`.
 */
const textHTML = (d: HilfeDaten, t: HilfeText, praefix: string) => `<section class="hilfe-text" id="${attr(praefix + t.id)}">
<h3>${t.titel}</h3>
${t.text}${d.ergaenzungen?.[t.id] ?? ''}
</section>`;

/**
 * Bereich zum Nachschlagen: Text, Bild mit nummerierten Marken, nummerierte Liste (Einträge mit `zeige`), weitere
 * Einträge ohne Nummer. m: Modus (ohne: Überblick).
 */
function bereichHTML(d: HilfeDaten, b: HilfeBereich, m?: HilfeModus) {
  const anker = m ? imModus(m, b.id) : b.id;
  const li = (e: HilfeEintrag) => `<li${e.id ? ` id="${attr(m ? imModus(m, e.id) : e.id)}"` : ''}><b>${e.name}</b>: ${e.text}</li>`;
  const nummeriert = b.eintraege.filter((e) => e.zeige), weitere = b.eintraege.filter((e) => !e.zeige);
  const bild = nummeriert.length ? bildHTML((d.bilder ?? 'hilfe/') + bereichDatei(b, m), t(`Ausschnitt der App: ${ohneHTML(b.titel)}, die Bedienelemente nummeriert wie in der Liste darunter`, `Part of the app: ${ohneHTML(b.titel)}, with the controls numbered as in the list below`)) : '';
  return `<section class="hilfe-bereich" id="${attr(anker)}">
<h3>${b.titel}</h3>
${b.text ?? ''}
${bild}
${nummeriert.length ? `<ol class="hilfe-marken">\n${nummeriert.map(li).join('\n')}\n</ol>` : ''}
${weitere.length ? `<ul class="hilfe-weitere">\n${weitere.map(li).join('\n')}\n</ul>` : ''}
</section>`;
}

/**
 * Anleitung (Erste Schritte oder weitere): je Schritt Text, Bild und, bei einer Link-Adresse, „In der App zeigen“.
 */
function anleitungHTML(d: HilfeDaten, a: Ablauf, m: HilfeModus, bilder: Map<string, HilfeBild>) {
  const app = d.app ?? 'index.html', ordner = d.bilder ?? 'hilfe/';
  const schritte = a.schritte.map((s, i) => {
    const bild = bilder.get(`${a.id}-${i + 1}.png`);
    const h = s.handlung;
    const alt = t(`Ausschnitt der App${h ? `: ${ohneHTML(h.text)}` : ''}, das Bedienelement ist markiert`, `Part of the app${h ? `: ${ohneHTML(h.text)}` : ''}, with the control marked`);
    return `<li class="hilfe-schritt">
  <p>${s.frage}</p>
  ${bild ? bildHTML(ordner + bild.datei, alt) : ''}
  ${h?.hash ? t(`<p><a class="to-app" href="${attr(app + h.hash)}">In der App zeigen</a></p>`, `<p><a class="to-app" href="${attr(app + h.hash)}">Show in the app</a></p>`) : ''}
</li>`;
  }).join('\n');
  return t(`<section class="hilfe-anleitung" id="${attr(a.id)}">
<h3>${a.titel}</h3>
<p><a class="to-app" href="${attr(app + m.hash)}">App im Modus „${m.name}“ öffnen</a></p>
<ol class="hilfe-schritte">
${schritte}
</ol>
</section>`, `<section class="hilfe-anleitung" id="${attr(a.id)}">
<h3>${a.titel}</h3>
<p><a class="to-app" href="${attr(app + m.hash)}">Open the app in the mode “${m.name}”</a></p>
<ol class="hilfe-schritte">
${schritte}
</ol>
</section>`);
}

/**
 * Experimente eines Modus als Liste, nach Kapiteln wie in der App (nachKapitel in ablauf.ts, #107); ein Experiment ohne
 * Modus erscheint wie in der App (ablaufKarte) in jedem Modus. Leer, wenn es keine gibt.
 */
function experimenteHTML(d: HilfeDaten, m: HilfeModus) {
  const app = d.app ?? 'index.html';
  const punkt = (e: Experiment) => {
    const s = ersterSchritt(e);
    const href = `${app}?${EXPERIMENT_PARAM}=${encodeURIComponent(e.id)}${m.hash}`;
    const neu = erzeugt(e) ? t(' <span class="hilfe-erzeugt" aria-hidden="true">↻</span><span class="sr"> (immer neue Aufgaben)</span>', ' <span class="hilfe-erzeugt" aria-hidden="true">↻</span><span class="sr"> (new tasks each time)</span>') : '';
    return t(`<li><b>${e.titel}</b>${neu}${s ? `<br>${s.frage}` : ''}
  <br><a class="to-app" href="${attr(href)}">In der App ausprobieren</a></li>`, `<li><b>${e.titel}</b>${neu}${s ? `<br>${s.frage}` : ''}
  <br><a class="to-app" href="${attr(href)}">Try it in the app</a></li>`);
  };
  const gruppen = nachKapitel(experimenteIn(d, m), d.kapitel);
  if (!gruppen.some((g) => g.eintraege.length)) return '';
  const liste = gruppen.map((g) => `${gruppen.length > 1 || g.kapitel ? `<h4>${kapitelTitel(g.kapitel)}</h4>\n` : ''}<ul class="hilfe-liste">
${g.eintraege.map(punkt).join('\n')}
</ul>`).join('\n');
  return t(`<section class="hilfe-experimente" id="experimente-${attr(m.id)}">
<h3>Experimente</h3>
<p>Erst vermuten, dann in der App ausprobieren. Die Auflösung zeigt die App.</p>
${liste}
</section>`, `<section class="hilfe-experimente" id="experimente-${attr(m.id)}">
<h3>Experiments</h3>
<p>Guess first, then try it in the app. The app shows the answer.</p>
${liste}
</section>`);
}

/**
 * Inhalt der Hilfeseite als HTML (Aufbau oben). Texte stammen aus den Daten der App und aus js/hilfe-gemeinsam.ts
 * (HTML erlaubt, Leitfaden Abschn. 9).
 */
export function hilfeHTML(d: HilfeDaten) {
  const app = d.app ?? 'index.html', skript = d.skript ?? 'skript.html';
  const bilder = new Map(hilfeBilder(d).map((b) => [b.datei, b]));
  const teile = [];

  // Überblick: Zweck, Teile, Modi, Aufbau der Werkbank, Familie, Rückmeldung
  const [teileText, ...uebrige] = gemeinsam(d, UEBERBLICK);
  const modi = d.modi.some((m) => m.zweck) ? t(`<section class="hilfe-text" id="modi">
<h3>Die Modi</h3>
<ul class="hilfe-modi">
${d.modi.map((m) => `<li><a href="#modus-${attr(m.id)}"><b>${m.name}</b></a>${m.zweck ? `: ${m.zweck}` : ''}</li>`).join('\n')}
</ul>
</section>`, `<section class="hilfe-text" id="modi">
<h3>The modes</h3>
<ul class="hilfe-modi">
${d.modi.map((m) => `<li><a href="#modus-${attr(m.id)}"><b>${m.name}</b></a>${m.zweck ? `: ${m.zweck}` : ''}</li>`).join('\n')}
</ul>
</section>`) : '';
  const rueckmeldung = d.repo ? t(`<section class="hilfe-text" id="rueckmeldung">
<h3>Rückmeldung</h3>
<p>Einen Fehler gefunden, einen fachlichen Hinweis oder einen Vorschlag? Über
<a href="https://github.com/${attr(d.repo)}/issues/new/choose">GitHub</a> gibt es dafür je eine Vorlage.</p>
</section>`, `<section class="hilfe-text" id="rueckmeldung">
<h3>Feedback</h3>
<p>Found a mistake, have a comment on the content or a suggestion? There is a template for each on
<a href="https://github.com/${attr(d.repo)}/issues/new/choose">GitHub</a>.</p>
</section>`) : '';
  teile.push(t(`<section class="hilfe-teil" id="ueberblick">
<h2>Überblick</h2>
${d.zweck ?? ''}
${teileText ? textHTML(d, teileText, '') : ''}
${modi}
${d.ueberblick ? bereichHTML(d, d.ueberblick) : ''}
${uebrige.map((t) => textHTML(d, t, '')).join('\n')}
${rueckmeldung}
</section>`, `<section class="hilfe-teil" id="ueberblick">
<h2>Overview</h2>
${d.zweck ?? ''}
${teileText ? textHTML(d, teileText, '') : ''}
${modi}
${d.ueberblick ? bereichHTML(d, d.ueberblick) : ''}
${uebrige.map((t) => textHTML(d, t, '')).join('\n')}
${rueckmeldung}
</section>`));

  // Bedienkonzepte: gemeinsame, dann die der App
  const konzepte = [...gemeinsam(d, KONZEPTE), ...(d.konzepte ?? [])];
  if (konzepte.length) teile.push(t(`<section class="hilfe-teil" id="konzepte">
<h2>Bedienkonzepte</h2>
${konzepte.map((t) => textHTML(d, t, 'konzept-')).join('\n')}
</section>`, `<section class="hilfe-teil" id="konzepte">
<h2>How the controls work</h2>
${konzepte.map((t) => textHTML(d, t, 'konzept-')).join('\n')}
</section>`));

  // je Modus: Zweck, Nachschlagen, Anleitungen, Experimente
  for (const m of d.modi) {
    const inhalt = [
      ...bereicheIn(d, m).map((b) => bereichHTML(d, b, m)),
      ...anleitungenIn(d, m).map((a) => anleitungHTML(d, a, m, bilder)),
      experimenteHTML(d, m),
    ].filter(Boolean);
    if (!inhalt.length) continue;
    teile.push(`<section class="hilfe-modus" id="modus-${attr(m.id)}">
<h2>${m.name}</h2>
${m.zweck ? `<p>${m.zweck}</p>` : ''}
${inhalt.join('\n')}
</section>`);
  }

  // typische Fragen
  if (d.fragen?.length) teile.push(t(`<section class="hilfe-teil" id="fragen">
<h2>Typische Fragen</h2>
${d.fragen.map((f) => {
    const links = [
      ...(f.app ? [`<a class="to-app" href="${attr(app + f.app)}">In der App zeigen</a>`] : []),
      ...(f.skript ? [`<a href="${attr(`${skript}#${f.skript}`)}">Im Skript nachlesen</a>`] : []),
    ];
    return `<section class="hilfe-frage" id="frage-${attr(f.id)}">
<h3>${f.frage}</h3>
${f.antwort}
${links.length ? `<p class="hilfe-links">${links.join(' · ')}</p>` : ''}
</section>`;
  }).join('\n')}
</section>`, `<section class="hilfe-teil" id="fragen">
<h2>Common questions</h2>
${d.fragen.map((f) => {
    const links = [
      ...(f.app ? [`<a class="to-app" href="${attr(app + f.app)}">Show in the app</a>`] : []),
      ...(f.skript ? [`<a href="${attr(`${skript}#${f.skript}`)}">Read about it in the notes</a>`] : []),
    ];
    return `<section class="hilfe-frage" id="frage-${attr(f.id)}">
<h3>${f.frage}</h3>
${f.antwort}
${links.length ? `<p class="hilfe-links">${links.join(' · ')}</p>` : ''}
</section>`;
  }).join('\n')}
</section>`));

  // Link, Speicher, offline, Export, Geräte, Tastatur
  const technik = gemeinsam(d, TECHNIK);
  if (technik.length) teile.push(t(`<section class="hilfe-teil" id="technik">
<h2>Link, Speicher, offline und Geräte</h2>
${technik.map((t) => textHTML(d, t, 'technik-')).join('\n')}
</section>`, `<section class="hilfe-teil" id="technik">
<h2>Link, storage, offline and devices</h2>
${technik.map((t) => textHTML(d, t, 'technik-')).join('\n')}
</section>`));
  return teile.join('\n');
}

/**
 * Inhaltsverzeichnis der Hilfeseite als HTML-Liste: die Teile, darunter ihre Abschnitte.
 */
export function hilfeInhalt(d: HilfeDaten) {
  const a = (anker: string, titel: string) => `<a href="#${attr(anker)}">${titel}</a>`;
  const punkt = (anker: string, titel: string, unter: string[]) => `<li>${a(anker, titel)}${unter.length ? `<ol>${unter.map((u) => `<li>${u}</li>`).join('')}</ol>` : ''}</li>`;
  const [teileText, ...uebrige] = gemeinsam(d, UEBERBLICK);
  const punkte = [punkt('ueberblick', t('Überblick', 'Overview'), [
    ...(teileText ? [a(teileText.id, teileText.titel)] : []),
    ...(d.modi.some((m) => m.zweck) ? [a('modi', t('Die Modi', 'The modes'))] : []),
    ...(d.ueberblick ? [a(d.ueberblick.id, d.ueberblick.titel)] : []),
    ...uebrige.map((t) => a(t.id, t.titel)),
    ...(d.repo ? [a('rueckmeldung', t('Rückmeldung', 'Feedback'))] : []),
  ])];
  const konzepte = [...gemeinsam(d, KONZEPTE), ...(d.konzepte ?? [])];
  if (konzepte.length) punkte.push(punkt('konzepte', t('Bedienkonzepte', 'How the controls work'), konzepte.map((t) => a(`konzept-${t.id}`, t.titel))));
  for (const m of d.modi) {
    const unter = [
      ...bereicheIn(d, m).map((b) => a(imModus(m, b.id), b.titel)),
      ...anleitungenIn(d, m).map((x) => a(x.id, x.titel)),
      ...(experimenteIn(d, m).length ? [a(`experimente-${m.id}`, t('Experimente', 'Experiments'))] : []),
    ];
    if (unter.length) punkte.push(punkt(`modus-${m.id}`, m.name, unter));
  }
  if (d.fragen?.length) punkte.push(punkt('fragen', t('Typische Fragen', 'Common questions'), []));
  const technik = gemeinsam(d, TECHNIK);
  if (technik.length) punkte.push(punkt('technik', t('Link, Speicher, offline und Geräte', 'Link, storage, offline and devices'), technik.map((t) => a(`technik-${t.id}`, t.titel))));
  return `<ol>${punkte.join('')}</ol>`;
}

/**
 * Alle Anker der Hilfeseite (Teile, Abschnitte, Bereiche, Einträge mit id, Anleitungen, Experimente, Fragen), z. B. für
 * die Verweise aus dem ⓘ (`Abschnitt.hilfe` in help.ts), in der Reihenfolge der Seite; doppelte bleiben doppelt.
 */
export function hilfeAnker(d: HilfeDaten): string[] {
  return [...hilfeHTML(d).matchAll(/\sid="([^"]+)"/g)].map((x) => x[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}

/**
 * Hilfeseite füllen: Inhalt in `ziel`, Inhaltsverzeichnis in `inhalt` (falls angegeben).
 */
export function hilfeSeite(ziel: HTMLElement, d: HilfeDaten, inhalt?: HTMLElement) {
  ziel.insertAdjacentHTML('beforeend', hilfeHTML(d));
  if (inhalt) inhalt.innerHTML = hilfeInhalt(d);
  // Bilder mit doppelter Auflösung (deviceScaleFactor 2) in ihrer Grösse in der App zeigen
  for (const img of ziel.querySelectorAll('.hilfe-bild img')) {
    if (!(img instanceof HTMLImageElement)) continue;
    const setzen = () => { if (img.naturalWidth) img.style.width = `${img.naturalWidth / 2}px`; };
    if (img.complete) setzen(); else img.addEventListener('load', setzen, { once: true });
  }
  // Sprung an einen Anker, nachdem der Inhalt steht (ein fehlerhafter Anker wird übergangen). Die Bilder haben ihre Höhe
  // erst nach dem Laden; der Sprung wird deshalb wiederholt, bis alle geladen sind, solange man nicht selbst scrollt (die
  // Verweise aus dem ⓘ führen tief in die Seite; Safari hält die Lage beim Nachladen nicht)
  let anker = location.hash.slice(1);
  try { anker = decodeURIComponent(anker); } catch { /* wie geschrieben */ }
  const sprung = anker ? document.getElementById(anker) : null;
  if (sprung) {
    sprung.scrollIntoView();
    let selbst = false;
    const stopp = () => { selbst = true; };
    for (const ev of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(ev, stopp, { once: true, passive: true });
    const offen = [...ziel.querySelectorAll('.hilfe-bild img')].filter((i) => i instanceof HTMLImageElement && !i.complete);
    for (const img of offen) img.addEventListener('load', () => { if (!selbst) sprung.scrollIntoView(); }, { once: true });
  }
}

/**
 * In der App: Experiment aus der Adresse starten (`?experiment=<id>`, von der Hilfeseite). Entfernt den Parameter aus
 * der Adresse und gibt die gestartete Kennung zurück (sonst null). experimente: die Experimente der App (Kennung und
 * Modus). o.modusWaehlen: wechselt in den Modus des Experiments, bevor es startet (sonst beendete der Abgleich der Karte
 * ein Experiment aus einem anderen Modus gleich wieder; #114); o.einstiegSchliessen: schliesst die Karte „Erste Schritte“,
 * die ohne Zustand in der Adresse sonst zugleich erschiene; o.oeffnen: macht die Karte der Experimente sichtbar
 * (Abschnitt aufklappen), vor dem Start, damit der Fokus auf der Frage landet.
 */
export function experimentAusAdresse(karte: { starte: (id: string) => void }, experimente: readonly { id: string, modus?: string }[], o: { modusWaehlen?: (modus: string) => void, einstiegSchliessen?: () => void, oeffnen?: () => void } = {}): string | null {
  const url = new URL(location.href);
  const id = url.searchParams.get(EXPERIMENT_PARAM);
  if (id === null) return null;
  url.searchParams.delete(EXPERIMENT_PARAM);
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  const e = experimente.find((x) => x.id === id);
  if (!e) return null;
  if (e.modus !== undefined) o.modusWaehlen?.(e.modus);
  o.einstiegSchliessen?.();
  o.oeffnen?.();
  karte.starte(id);
  return id;
}

/**
 * Prüft die Daten der Hilfeseite, für die Tests der App: Modi der Abläufe und Bereiche bekannt, Adressen der Modi, jedes
 * `zeige` einer Anleitung beginnt mit `#id` (eines Bereichs: wenn es eine ID hat) und diese ID steht im HTML der App (der Rest des Selektors und Elemente, die erst das
 * Programm erzeugt, prüft erst tools/hilfe-bilder.ts), zu jedem Bild eine Datei, keine überzähligen Bilder, kein Anker
 * doppelt, Ergänzungen und Auslassungen nur zu gemeinsamen Texten, Adressen der Fragen, erzeugte Experimente mit
 * Parametern, jeder Anker aus `verweise` (z. B. die Ziele der ⓘ, `Abschnitt.hilfe`; mit `{modus}` in mindestens einem
 * Modus) auf der Seite. Rückgabe: Liste der Fehler. html:
 * Inhalt von index.html; dateien: Namen der Dateien im Ordner der Bilder.
 */
export function pruefeHilfe(d: HilfeDaten, { html, dateien, verweise = [] }: { html: string, dateien: string[], verweise?: string[] }) {
  const fehler: string[] = [];
  const modi = new Set(d.modi.map((m) => m.id));
  for (const a of [...d.ersteSchritte, ...(d.anleitungen ?? []), ...d.experimente, ...(d.bereiche ?? [])]) {
    if (a.modus !== undefined && !modi.has(a.modus)) fehler.push(`${a.id}: unbekannter Modus ${a.modus}`);
  }
  for (const m of d.modi) if (!m.hash.startsWith('#')) fehler.push(`Modus ${m.id}: Adresse muss mit # beginnen`);
  for (const f of d.fragen ?? []) if (f.app !== undefined && !f.app.startsWith('#')) fehler.push(`Frage ${f.id}: Adresse muss mit # beginnen`);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  // Anleitungen: Selektor beginnt mit #id (Leitfaden 5.3); Bereiche dürfen auch Bausteine ohne ID markieren (z. B.
  // header.top), geprüft wird dann nur die ID am Anfang, wo es eine gibt
  const element = (sel: string, wo: string, streng: boolean) => {
    const id = sel.match(/^#([\w-]+)/)?.[1];
    if (!id) { if (streng) fehler.push(`${wo}: Selektor muss mit #id beginnen (${sel})`); }
    else if (!ids.has(id)) fehler.push(`${wo}: Element #${id} fehlt in der App`);
  };
  const bilder = hilfeBilder(d);
  for (const b of bilder) {
    b.zeige.forEach((z) => element(z, b.quelle, !b.nummern));
    if (b.ausschnitt) element(b.ausschnitt, b.quelle, false);
    if (!dateien.includes(b.datei)) fehler.push(`${b.quelle}: Bild ${b.datei} fehlt (node pakete/gemeinsam/tools/hilfe-bilder.ts)`);
    for (const h of b.vorher ?? []) {
      if ('klick' in h) { element(h.klick, `${b.quelle}, vorher`, true); continue; }
      element(h.ziehen, `${b.quelle}, vorher`, true);
      if (h.punkte.length < 2) fehler.push(`${b.quelle}, vorher: Ziehen braucht mindestens zwei Punkte`);
      if (h.punkte.some(([x, y]) => !(x >= 0 && x <= 1 && y >= 0 && y <= 1))) fehler.push(`${b.quelle}, vorher: Punkte zwischen 0 und 1 (Bruchteile des Elements)`);
    }
  }
  // vorher wirkt nur auf das Bild seines Schritts; ohne zeige gibt es keines
  for (const a of [...d.ersteSchritte, ...(d.anleitungen ?? [])]) {
    a.schritte.forEach((s, i) => { if (s.vorher && !s.zeige) fehler.push(`${a.id}, Schritt ${i + 1}: vorher ohne zeige bleibt ohne Wirkung`); });
  }
  for (const e of d.experimente) {
    if (!erzeugt(e) && e.schritte.some((s) => s.vorher)) fehler.push(`${e.id}: vorher gilt nur in Anleitungen (Bilder der Hilfeseite)`);
  }
  const namen = bilder.map((b) => b.datei);
  for (const n of new Set(namen.filter((n, i) => namen.indexOf(n) !== i))) fehler.push(`Bild ${n} doppelt`);
  for (const e of d.experimente) if (erzeugt(e) && !e.params().length) fehler.push(`${e.id}: keine Parameter`);
  const erwartet = new Set(namen);
  for (const f of dateien) if (f.endsWith('.png') && !erwartet.has(f)) fehler.push(`überzähliges Bild ${f}`);
  const anker = hilfeAnker(d);
  for (const a of new Set(anker.filter((a, i) => anker.indexOf(a) !== i))) fehler.push(`Anker ${a} doppelt`);
  const gemeinsameIds = new Set([...UEBERBLICK, ...KONZEPTE, ...TECHNIK].map((t) => t.id));
  for (const id of [...Object.keys(d.ergaenzungen ?? {}), ...(d.ohne ?? [])]) {
    if (!gemeinsameIds.has(id)) fehler.push(`kein gemeinsamer Text ${id} (ergaenzungen, ohne)`);
  }
  for (const id of Object.keys(d.ergaenzungen ?? {})) if ((d.ohne ?? []).includes(id)) fehler.push(`${id}: ergänzt und ausgelassen`);
  // Verweise mit {modus}: in mindestens einem Modus vorhanden (welche Modi einen Abschnitt zeigen, weiss nur die App)
  const vorhanden = new Set(anker);
  for (const v of verweise) {
    const ziele = v.includes('{modus}') ? d.modi.map((m) => v.replace('{modus}', m.id)) : [v];
    if (!ziele.some((z) => vorhanden.has(z))) fehler.push(`Verweis auf #${v}: kein solcher Anker auf der Hilfeseite`);
  }
  return fehler;
}
