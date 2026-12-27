// Export der Quizfragen als Moodle-XML (Fragentyp „Multiple Choice“), zum Import in die Fragensammlung eines
// Moodle-Kurses. Bilder werden als SVG-Dateien in die Fragen eingebettet. Gemeinsam für alle Apps der Familie;
// die App liefert Fragen, Kapitel, Kursname und die Bildfunktion (tools/moodle-export.ts der App).
//
// Ohne entwurf nur geprüfte Fragen (status 'geprüft'); erzeugte Fragen einmal je Parameter.
// Kategorien: <Kurs> / Kap. n … / Stufe s.

import { t } from '../js/language.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Question, QuestionContent, Generator, Chapter, ImageOptions, ImageAnswer } from '../js/quiz-core.ts';
export type ChapterName = Pick<Chapter, 'nr' | 'titel'>;
/** Bild als eigenständige SVG-Datei (Text) zu einer Bildangabe. */
export type ImageSVG = (spec: string, opt?: ImageOptions) => string;

/**
 * Farben des hellen Modus aus base.css ({ Name ohne --: Wert }), für Bilder ohne Browser.
 */
export function lightPalette(cssPath: string): Record<string, string> {
  const css = readFileSync(cssPath, 'utf8');
  const start = css.indexOf(':root, .theme-light {');
  const block = css.slice(start, css.indexOf('}', start));
  const v: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) v[m[1]] = m[2].trim();
  return v;
}

// Eigene Maskierung für XML (nicht esc aus js/format.ts): In Textknoten genügen & < >, in Attributen
// kommt " dazu; so bleibt der Export bytegleich.
export const xmlEsc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Wert eines Attributs in doppelten Anführungszeichen (z. B. alt="…"): zusätzlich " maskiert. */
export const attrEsc = (s: unknown) => xmlEsc(s).replace(/"/g, '&quot;');
/** HTML der App für Moodle: Querstrich als kombinierender Überstrich (Moodle kennt die CSS-Klasse nicht). */
export const html = (s: unknown) => String(s).replace(/<span class="ov">([^<]*)<\/span>/g, (m, t) => [...t].map((c) => c + '̅').join(''));
const cdata = (s: unknown) => `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

// Querstriche über negativen Indizes setzen die Apps nach den Laufweiten von IBM Plex Sans. Ohne diese Schrift
// (Moodle) stünden sie neben den Ziffern; deshalb wird die Schrift in Bilder mit Beschriftung eingebettet
// (SIL Open Font License, siehe fonts/LICENSE-ibm-plex-sans.txt).
const fonts: Map<string, string> = new Map();
/**
 * SVG mit eingebetteter Schrift, wenn es Text enthält.
 * @param fontsDir Ordner der Schriften (fonts/)
 */
export function withFont(svg: string, fontsDir: string) {
  if (!svg.includes('<text')) return svg;
  if (!fonts.has(fontsDir)) {
    const face = (file: string, style: string) => `@font-face{font-family:'IBM Plex Sans';font-style:${style};font-weight:400;src:url(data:font/woff2;base64,${
      readFileSync(join(fontsDir, file)).toString('base64')}) format('woff2')}`;
    fonts.set(fontsDir, `<defs><style>${face('ibm-plex-sans-latin-400-normal.woff2', 'normal')}${face('ibm-plex-sans-latin-400-italic.woff2', 'italic')}</style></defs>`);
  }
  return svg.replace(/(<svg[^>]*>)/, `$1${fonts.get(fontsDir)}`);
}

const file = (name: string, svg: string) => `<file name="${name}" path="/" encoding="base64">${Buffer.from(svg).toString('base64')}</file>`;

/** Bruchteile nach Moodle: richtige Antworten teilen sich 100 %, falsche bei Mehrfachauswahl −100 %. */
function share(n: number) {
  const x = 100 / n;
  return Number.isInteger(x) ? String(x) : x.toFixed(5);
}

/**
 * Eine Frage (Aufbau wie in quiz-core.ts) als <question type="multichoice">.
 * kapitel: [{ nr, titel }]; bildSVG(angabe, opt): eigenständige SVG-Datei (Text) zu einer Bildangabe.
 */
export function questionXML(q: QuestionContent & { id: string, kapitel: number }, { kapitel: chapter, imageSVG }: { kapitel: readonly ChapterName[], imageSVG: ImageSVG }) {
  const simple = q.richtig.length === 1;
  const files: string[] = [];
  let text = html(q.frage);
  if (q.bild) {
    text += `<p><img src="@@PLUGINFILE@@/bild.svg" alt="${attrEsc(q.imageAlt || 'Stereogramm')}" width="320" height="320"></p>`;
    files.push(file('bild.svg', imageSVG(q.bild, q.imageOpt)));
  }
  if (q.typ === 'mehrfach') text += '<p><i>Mehrere Antworten können richtig sein.</i></p>';
  const nWrong = q.antworten.length - q.richtig.length;
  const answers = q.antworten.map((a, i) => {
    const ok = q.richtig.includes(i);
    const frac = ok ? share(q.richtig.length) : simple ? '0' : `-${share(nWrong)}`;
    const fb = q.notes_?.[i] ? `<feedback format="html"><text>${cdata(html(q.notes_[i]))}</text></feedback>` : '';
    if (q.typ === 'text-bild' || q.typ === 'bild-bild') {
      const b = (a as ImageAnswer);
      const name = `antwort${i + 1}.svg`;
      return `<answer fraction="${frac}" format="html"><text>${cdata(`<img src="@@PLUGINFILE@@/${name}" alt="${attrEsc(b.alt)}" width="200" height="200">`)}</text>${file(name, imageSVG(b.app, { ...q.imageOpt, small: true }))}${fb}</answer>`;
    }
    return `<answer fraction="${frac}" format="html"><text>${cdata(html(a))}</text>${fb}</answer>`;
  });
  const ch = (chapter.find((k) => k.nr === q.kapitel) as ChapterName);
  const target_ = q.lernziel ? `<p><small>${t('Lernziel (Kap.', 'Learning goal (ch.')} ${ch.nr}): ${html(q.lernziel)}</small></p>` : '';
  const general = `<p>${html(q.erklaerung)}</p>${target_}<p><small>${t('Skript: Kap.', 'Notes: ch.')} ${ch.nr} ${xmlEsc(ch.titel)} · ${t('Quelle', 'Source')}: ${xmlEsc(q.quelle)}</small></p>`;
  return `<question type="multichoice">
<name><text>${xmlEsc(q.id)}</text></name>
<questiontext format="html"><text>${cdata(text)}</text>${files.join('')}</questiontext>
<generalfeedback format="html"><text>${cdata(general)}</text></generalfeedback>
<defaultgrade>1</defaultgrade>
<single>${simple ? 'true' : 'false'}</single>
<shuffleanswers>1</shuffleanswers>
<answernumbering>ABCD</answernumbering>
${answers.join('\n')}
</question>`;
}

/**
 * Alle (geprüften) Fragen, nach Kapitel und Stufe in Kategorien unter dem Kursnamen.
 */
export function moodleXML({ bank, generatorList = [], kapitel: chapter, course, imageSVG, entwurf: design = false }: { bank: readonly Question[], generatorList?: readonly Generator[], kapitel: readonly ChapterName[], course: string, imageSVG: ImageSVG, entwurf?: boolean }) {
  const ok = (s: Question['status']) => s === 'geprüft' || design;
  const questions = bank.filter((q) => ok(q.status));
  for (const g of generatorList) {
    if (!ok(g.status)) continue;
    for (const s of g.stufen) for (const p of g.params(s)) questions.push({ ...g.make(p, s), id: `${g.id}:${p}`, stufe: s, kapitel: g.kapitel, status: g.status });
  }
  questions.sort((a, b) => a.kapitel - b.kapitel || a.stufe - b.stufe);
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<quiz>'];
  let cat = null;
  for (const q of questions) {
    const ch = (chapter.find((k) => k.nr === q.kapitel) as ChapterName);
    const k = `$course$/top/${course}/${t('Kap.', 'Ch.')} ${ch.nr} ${ch.titel}/${t('Stufe', 'Level')} ${q.stufe}`;
    if (k !== cat) {
      out.push(`<question type="category"><category><text>${xmlEsc(k)}</text></category></question>`);
      cat = k;
    }
    out.push(questionXML(q, { kapitel: chapter, imageSVG }));
  }
  out.push('</quiz>');
  return { xml: out.join('\n'), anzahl: questions.length };
}
