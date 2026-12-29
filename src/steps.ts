// “Step by step”: text in the key data (without DOM, tests in Node). Viewing direction “generate” (concept §1b, §3.1):
// the object is mapped with every operation of the ITA list, then with the lattice translations. On a special position
// images coincide; what remains is the multiplicity of the Wyckoff position.

import { t } from 'crystallography-shared/js/language.ts';
import { opName } from './derivation-text.ts';
import { coordHTML, coordText } from './text.ts';
import { opNumber } from './drawing.ts';

import type { Vec2 } from 'crystallography-shared/js/types.ts';
import type { Group, Position } from './symmetry.ts';
import type { stepData } from './drawing.ts';

/** Place as in the position display of the key data: “(0.120, 0.310)”, fractions exact. */
const spot = (p: Vec2) => coordText(p);

/**
 * HTML of the box. g: group(); d: stepData(); l: position() of the object.
 */
export function stepHTML(g: Group, d: ReturnType<typeof stepData>, l: Position, form: string = 'flag') {
  const overlaps = form === 'comma'
    ? t('der Kreis steht für ein Objekt ohne eigene Symmetrie und liegt dort auf seinem Bild', 'the circle stands for an object without symmetry of its own and lies on its image there')
    : t('ein Fähnchen überlagert sich dort mit seinem Bild', 'a flag overlaps there with its image');
  const N = d.N;
  const order = g.order;
  // Stepping through is done by the bar below panel A (#162), not here. The number of different places stands only
  // there where it says something: when an image coincides, and in the last step (Thomas, 13.11.2026; in general
  // position it would only be the step number)
  const soFar = d.different === 1
    ? t(`Bisher liegen alle ${d.k} Bilder an <strong>einer</strong> Stelle (bis auf Gittertranslationen).`, `So far all ${d.k} images lie at <strong>one</strong> site (up to lattice translations).`)
    : t(`Bisher <strong>${d.different}</strong> verschiedene Stellen (bis auf Gittertranslationen) aus ${d.k} Bildern.`, `So far <strong>${d.different}</strong> different sites (up to lattice translations) from ${d.k} images.`);
  if (d.translations) {
    const special = !l.general;
    return t(`<h3>Schritt ${N + 1} von ${N + 1}: die Gittertranslationen</h3>
      <p>Die Gittertranslationen verschieben jedes Bild in die Elementarzelle (Pfeile) und von dort in alle weiteren Zellen. Damit ist das ganze Muster erzeugt.</p>
      <p>Je Elementarzelle liegen <strong>${d.different}</strong> Bilder an verschiedenen Stellen: ${special
    ? `die Zähligkeit der speziellen Lage ${l.multiplicity}<span class="wy">${l.letter}</span>. Von den ${order} Operationen je Zelle bilden je ${order / l.multiplicity} das Objekt auf dieselbe Stelle ab.`
    : `so viele, wie die Gruppe Operationen je Zelle hat (${order}). Das ist die Zähligkeit der allgemeinen Lage.`}</p>
`, `<h3>Step ${N + 1} of ${N + 1}: the lattice translations</h3>
      <p>The lattice translations move every image into the unit cell (arrows) and from there into all other cells. This generates the whole pattern.</p>
      <p>In each unit cell there are <strong>${d.different}</strong> images at different sites: ${special
    ? `the multiplicity of the special position ${l.multiplicity}<span class="wy">${l.letter}</span>. Of the ${order} operations per cell, ${order / l.multiplicity} at a time map the object to the same site.`
    : `as many as the group has operations per cell (${order}). This is the multiplicity of the general position.`}</p>
`);
  }
  const b = d.images[d.images.length - 1];
  const coord = coordHTML(g.wyckoff[0].coord[b.no - 1]) + (b.centr ? ' + (½, ½)' : '');
  const effect = `${coordHTML('x,y')} → ${coord}`;
  const name = opName(b.op).replace(/^./, (c) => c.toUpperCase()); // it opens the sentence
  let case_ = '';
  if (b.equal !== null) {
    const j = d.images[b.equal];
    case_ = b.lattice
      ? t(`<p>Das Bild liegt bis auf eine Gittertranslation an derselben Stelle wie Bild (${opNumber(j)}): Es kommt keine neue Stelle hinzu. Das Objekt liegt auf einer speziellen Lage. ${soFar}</p>`, `<p>Up to a lattice translation the image lies at the same site as image (${opNumber(j)}): no new site is added. The object is at a special position. ${soFar}</p>`)
      : b.equal !== 0
        ? t(`<p>Das Bild fällt genau auf Bild (${opNumber(j)}): Die Operationen (${opNumber(j)}) und (${opNumber(b)}) bringen das Objekt an dieselbe Stelle, es kommt keine neue hinzu. Das Objekt liegt auf einer speziellen Lage; ${overlaps}. ${soFar}</p>`, `<p>The image falls exactly on image (${opNumber(j)}): operations (${opNumber(j)}) and (${opNumber(b)}) take the object to the same site, so no new site is added. The object is at a special position; ${overlaps}. ${soFar}</p>`)
        : t(`<p>Das Bild fällt genau auf Bild (${opNumber(j)}): Die Operation hält das Objekt an seiner Stelle fest. Das Objekt liegt auf einer speziellen Lage; ${overlaps}. ${soFar}</p>`, `<p>The image falls exactly on image (${opNumber(j)}): the operation leaves the object in place. The object is at a special position; ${overlaps}. ${soFar}</p>`);
  }
  const header_ = d.k === 1
    ? t(`<h3>Schritt 1 von ${N + 1}: die Identität</h3><p>Operation (1): ${effect}. Das Objekt bleibt, wo es ist ${spot(b.point)}. Jeder weitere Schritt wendet die nächste Operation aus der Liste der Symmetrieoperationen an.${g.centr.length > 1 ? ' Die Operationen mit Strich (z. B. 2′) sind dieselben, zusätzlich um (½, ½) verschoben (Zentrierung).' : ''}</p>`, `<h3>Step 1 of ${N + 1}: the identity</h3><p>Operation (1): ${effect}. The object stays where it is ${spot(b.point)}. Each further step applies the next operation from the list of symmetry operations.${g.centr.length > 1 ? ' The primed operations (e.g. 2′) are the same ones, additionally shifted by (½, ½) (centring).' : ''}</p>`)
    : t(`<h3>Schritt ${d.k} von ${N + 1}: Operation (${opNumber(b)})</h3><p>${name}: ${effect}. Sie bringt das Objekt nach ${spot(b.point)}${b.point.some((v) => v < -1e-9 || v > 1 + 1e-9) ? ', ausserhalb der Zelle; erst die Gittertranslationen im letzten Schritt verschieben es hinein' : ''}.</p>`, `<h3>Step ${d.k} of ${N + 1}: operation (${opNumber(b)})</h3><p>${name}: ${effect}. It takes the object to ${spot(b.point)}${b.point.some((v) => v < -1e-9 || v > 1 + 1e-9) ? ', outside the cell; only the lattice translations in the last step move it inside' : ''}.</p>`);
  return `${header_}${case_}`;
}
