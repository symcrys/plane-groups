import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phoneRedirect, phoneHelp } from '../src/phone-scope.ts';
import { HELP } from '../src/help-data.ts';
import { helpHTML } from 'crystallography-shared/js/help-page.ts';
import { UNITS, unitOfExperiment } from '../src/units.ts';
import { EXPERIMENTS } from '../src/help-data.ts';
import { startState, hashOf } from '../src/state.ts';
import { isPhone } from 'crystallography-shared/js/phone.ts';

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
