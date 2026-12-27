// Export of the quiz questions as Moodle XML (question type “Multiple Choice”), for import into the question bank of a
// Moodle course. Images are embedded into the questions as SVG files. Shared by all apps of the family; the app
// provides questions, chapters, course name and the image function (tools/moodle-export.ts of the app).
//
// Without drafts only reviewed questions (status 'reviewed'); generated questions once per parameter. Categories:
// <course> / ch. n … / level s.

import { t } from '../js/language.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Question, QuestionContent, Generator, Chapter, ImageOptions, ImageAnswer } from '../js/quiz-core.ts';
export type ChapterName = Pick<Chapter, 'no' | 'title'>;
/** Image as a standalone SVG file (text) for an image spec. */
export type ImageSVG = (spec: string, opt?: ImageOptions) => string;

/**
 * Colours of light mode from base.css ({ name without --: value }), for images without a browser.
 */
export function lightPalette(cssPath: string): Record<string, string> {
  const css = readFileSync(cssPath, 'utf8');
  const start = css.indexOf(':root, .theme-light {');
  const block = css.slice(start, css.indexOf('}', start));
  const v: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) v[m[1]] = m[2].trim();
  return v;
}

// Own escaping for XML (not esc from js/format.ts): in text nodes & < > are enough, in attributes " is added; this way
// the export stays byte-identical.
export const xmlEsc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Value of an attribute in double quotes (e.g. alt="…"): " escaped in addition. */
export const attrEsc = (s: unknown) => xmlEsc(s).replace(/"/g, '&quot;');
/** HTML of the app for Moodle: overbar as a combining overline (Moodle does not know the CSS class). */
export const html = (s: unknown) => String(s).replace(/<span class="ov">([^<]*)<\/span>/g, (m, t) => [...t].map((c) => c + '̅').join(''));
const cdata = (s: unknown) => `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

// The apps place overbars above negative indices according to the advance widths of IBM Plex Sans. Without this font
// (Moodle) they would sit next to the digits; therefore the font is embedded into images with labels (SIL Open Font
// License, see fonts/LICENSE-ibm-plex-sans.txt).
const fonts: Map<string, string> = new Map();
/**
 * SVG with embedded font if it contains text.
 * @param fontsDir folder of the fonts (fonts/)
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

/** Fractions for Moodle: correct answers share 100 %, wrong ones with multiple selection −100 %. */
function share(n: number) {
  const x = 100 / n;
  return Number.isInteger(x) ? String(x) : x.toFixed(5);
}

/**
 * A question (structure as in quiz-core.ts) as <question type="multichoice">. chapter: [{ no, title }]; imageSVG(spec,
 * opt): standalone SVG file (text) for an image spec.
 */
export function questionXML(q: QuestionContent & { id: string, chapter: number }, { chapter: chapter, imageSVG }: { chapter: readonly ChapterName[], imageSVG: ImageSVG }) {
  const simple = q.correct.length === 1;
  const files: string[] = [];
  let text = html(q.question);
  if (q.image) {
    text += `<p><img src="@@PLUGINFILE@@/bild.svg" alt="${attrEsc(q.imageAlt || 'Stereogramm')}" width="320" height="320"></p>`;
    files.push(file('bild.svg', imageSVG(q.image, q.imageOpt)));
  }
  if (q.type === 'multiple') text += '<p><i>Mehrere Antworten können richtig sein.</i></p>';
  const nWrong = q.answers.length - q.correct.length;
  const answers = q.answers.map((a, i) => {
    const ok = q.correct.includes(i);
    const frac = ok ? share(q.correct.length) : simple ? '0' : `-${share(nWrong)}`;
    const fb = q.answerNotes?.[i] ? `<feedback format="html"><text>${cdata(html(q.answerNotes[i]))}</text></feedback>` : '';
    if (q.type === 'text-image' || q.type === 'image-image') {
      const b = (a as ImageAnswer);
      const name = `answer${i + 1}.svg`;
      return `<answer fraction="${frac}" format="html"><text>${cdata(`<img src="@@PLUGINFILE@@/${name}" alt="${attrEsc(b.alt)}" width="200" height="200">`)}</text>${file(name, imageSVG(b.app, { ...q.imageOpt, small: true }))}${fb}</answer>`;
    }
    return `<answer fraction="${frac}" format="html"><text>${cdata(html(a))}</text>${fb}</answer>`;
  });
  const ch = (chapter.find((k) => k.no === q.chapter) as ChapterName);
  const target_ = q.learningGoal ? `<p><small>${t('Lernziel (Kap.', 'Learning goal (ch.')} ${ch.no}): ${html(q.learningGoal)}</small></p>` : '';
  const general = `<p>${html(q.explanation)}</p>${target_}<p><small>${t('Skript: Kap.', 'Notes: ch.')} ${ch.no} ${xmlEsc(ch.title)} · ${t('Quelle', 'Source')}: ${xmlEsc(q.source)}</small></p>`;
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
 * All (reviewed) questions, in categories by chapter and level below the course name.
 */
export function moodleXML({ bank, generatorList = [], chapter: chapter, course, imageSVG, drafts = false }: { bank: readonly Question[], generatorList?: readonly Generator[], chapter: readonly ChapterName[], course: string, imageSVG: ImageSVG, drafts?: boolean }) {
  const ok = (s: Question['status']) => s === 'reviewed' || drafts;
  const questions = bank.filter((q) => ok(q.status));
  for (const g of generatorList) {
    if (!ok(g.status)) continue;
    for (const s of g.levels) for (const p of g.params(s)) questions.push({ ...g.make(p, s), id: `${g.id}:${p}`, level: s, chapter: g.chapter, status: g.status });
  }
  questions.sort((a, b) => a.chapter - b.chapter || a.level - b.level);
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<quiz>'];
  let cat = null;
  for (const q of questions) {
    const ch = (chapter.find((k) => k.no === q.chapter) as ChapterName);
    const k = `$course$/top/${course}/${t('Kap.', 'Ch.')} ${ch.no} ${ch.title}/${t('Stufe', 'Level')} ${q.level}`;
    if (k !== cat) {
      out.push(`<question type="category"><category><text>${xmlEsc(k)}</text></category></question>`);
      cat = k;
    }
    out.push(questionXML(q, { chapter: chapter, imageSVG }));
  }
  out.push('</quiz>');
  return { xml: out.join('\n'), count: questions.length };
}
