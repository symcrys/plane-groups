import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phoneRedirect, phoneHelp, phoneSections, phoneSteps } from '../src/phone-scope.ts';
import { FIRST_STEPS, SECTIONS } from '../src/help-texts.ts';
import { HELP } from '../src/help-data.ts';
import { helpHTML } from '@symcrys/app-kit/js/help-page.js';
import { UNITS, unitOfExperiment } from '../src/units.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { startState, hashOf } from '../src/state.ts';
import { isPhone } from '@symcrys/app-kit/js/phone.js';

// the tests run in German (tests/german.ts)
test('phone: a link to a unit leads to its first section in the notes', () => {
  UNITS.forEach((u, i) => {
    const z = startState();
    z.unit = i + 1;
    assert.equal(phoneRedirect(hashOf(z), ''), `notes.de.html#${u.sections[0]}`);
  });
});

test('phone: an experiment link from the help page leads to the text of its unit', () => {
  for (const x of EXPERIMENTS) {
    assert.equal(phoneRedirect('#m=group', `?experiment=${x.id}`), `notes.de.html#${UNITS[unitOfExperiment(x) - 1].sections[0]}`, x.id);
  }
});

test('phone: “#learn=1” leads to the notes', () => {
  assert.equal(phoneRedirect('#learn=1', ''), 'notes.de.html');
});

test('phone: every other link stays in the app', () => {
  for (const [hash, search] of [['', ''], ['#m=group&g=p4gm', ''], ['#m=group&learn=1', ''], ['#m=group&u=0', ''], ['#m=group&u=19', ''], ['#m=group&u=2.5', ''], ['#u=3', ''], ['#m=group', '?experiment=nothing']]) {
    assert.equal(phoneRedirect(hash, search), null, `${search}${hash}`);
  }
});

test('phone: the device decides, not the width of the window', () => {
  const g = globalThis as { window?: unknown };
  const before = g.window;
  const device = (coarse: boolean, width: number, height: number) => {
    g.window = { matchMedia: (q: string) => ({ matches: q === '(pointer: coarse)' && coarse }), screen: { width, height } };
    return isPhone();
  };
  try {
    assert.equal(device(true, 390, 844), true, 'phone upright');
    assert.equal(device(true, 956, 440), true, 'phone lying, screen turned with it');
    assert.equal(device(true, 744, 1133), false, 'smallest tablet, upright');
    assert.equal(device(false, 390, 844), false, 'narrow screen with a mouse');
  } finally { g.window = before; }
});

test('phone: the help offers neither “Learn” nor experiments', () => {
  const desktop = helpHTML(HELP);
  const html = helpHTML(phoneHelp(HELP));
  for (const gone of ['class="help-experiments"', '„Lernen“ öffnen', 'Erkunden und Lernen', '18 Einheiten', 'Das Experiment „']) {
    assert.ok(desktop.includes(gone), `still in the whole help: ${gone}`);
    assert.ok(!html.includes(gone), gone);
  }
  assert.ok(html.includes('concept-firstSteps-phone'), 'the card of the first steps is still explained');
});

test('phone: the first steps and the ⓘ explanations name no tool and no design', () => {
  const steps = phoneSteps(FIRST_STEPS);
  assert.deepEqual(steps.map((a) => a.mode), ['group', 'structure']);
  assert.ok(steps.every((a) => a.steps.length && a.steps.every((s) => s.action?.act === undefined)));
  const sections = phoneSections(SECTIONS);
  assert.ok(sections.every((s) => !s.ids.some((id) => id.startsWith('s-tool') || id === 'undo' || id.endsWith('remove'))));
  const text = sections.map((s) => [s.intro].flat().join(' ')).join(' ');
  assert.ok(!text.includes('Die Werkzeuge stehen') && !text.includes('weiterbearbeiten') && !text.includes('setzt Motive'), text);
});

test('phone: no text of the help speaks of experiments or of being in a unit', () => {
  // the one sentence that says what a phone does not have
  const html = helpHTML(phoneHelp(HELP)).replace('Es gibt keine Einheiten und keine Experimente', '');
  for (const gone of [/Experiment/, /in einer Einheit/]) {
    assert.match(helpHTML(HELP), gone);
    assert.doesNotMatch(html, gone);
  }
});

test('phone: the help says what is missing', () => {
  const html = helpHTML(phoneHelp(HELP));
  for (const gone of ['Radieren', 'Eine Struktur aufbauen und ihre Gruppe bestimmen lassen', 'Ein Muster in einer Gruppe zeichnen', 'Warum ist im Entwurf eine Gruppe gesperrt?']) {
    assert.ok(helpHTML(HELP).includes(gone), `still in the whole help: ${gone}`);
    assert.ok(!html.includes(gone), gone);
  }
  assert.ok(html.includes('Am Handy nicht vorhanden.'));
  for (const gone of ['▾ neben jedem', '▾ neben „Elemente“ und', 'selbst gebauten Struktur', 'ist das Gitter frei', 'mit den drei Modi', 'Zu jedem Modus', 'in einem Menü in der Kopfzeile']) assert.ok(!html.includes(gone), gone);
  // of the learning area a phone has the notes and the quiz
  assert.deepEqual(phoneHelp(HELP).parts?.map((p) => p.areas.map((a) => a.id)), [['notes', 'quiz']]);
  // the pictures carry numbered markers: a list keeps every entry that has one
  const marks = (d: typeof HELP) => (d.areas ?? []).filter((a) => a.id !== 'tools' && a.id !== 'construction').map((a) => a.entryList.filter((e) => e.showIt).length);
  assert.deepEqual(marks(phoneHelp(HELP)), marks(HELP));
});
