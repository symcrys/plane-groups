// „Schritt für Schritt“: Text in den Kenndaten (ohne DOM, Tests in Node). Blickrichtung „Erzeugen“
// (Konzept §1b, §3.1): Das Objekt wird mit jeder Operation der ITA-Liste abgebildet, dann mit den
// Gittertranslationen. Auf einer speziellen Lage fallen Bilder zusammen; übrig bleibt die
// Zähligkeit der Wyckoff-Lage.

import { t } from 'kristallographie-gemeinsam/js/language.ts';
import { opName } from './herkunft-text.ts';
import { koordHTML, koordText } from './text.ts';
import { opNummer } from './zeichnung.ts';

import type { Vec2 } from 'kristallographie-gemeinsam/js/typen.ts';
import type { Gruppe, Lage } from './symmetrie.ts';
import type { schrittDaten } from './zeichnung.ts';

/** Stelle wie in der Lage-Anzeige der Kenndaten: „(0.120, 0.310)“, Brüche exakt. */
const stelle = (p: Vec2) => koordText(p);

/**
 * HTML des Kastens. g: gruppe(); d: schrittDaten(); l: lage() des Objekts.
 */
export function schrittHTML(g: Gruppe, d: ReturnType<typeof schrittDaten>, l: Lage) {
  const N = d.N;
  const ordnung = g.ordnung;
  // Durchschalten über die Leiste unter Tafel A (#162), nicht hier. Die Zahl der verschiedenen Stellen steht nur dort, wo
  // sie etwas sagt: wenn ein Bild zusammenfällt, und im letzten Schritt (Thomas, 13.11.2026; in allgemeiner Lage wäre sie
  // nur die Schrittnummer)
  const bisher = d.verschieden === 1
    ? t(`Bisher liegen alle ${d.k} Bilder an <strong>einer</strong> Stelle (bis auf Gittertranslationen).`, `So far all ${d.k} images lie at <strong>one</strong> site (up to lattice translations).`)
    : t(`Bisher <strong>${d.verschieden}</strong> verschiedene Stellen (bis auf Gittertranslationen) aus ${d.k} Bildern.`, `So far <strong>${d.verschieden}</strong> different sites (up to lattice translations) from ${d.k} images.`);
  if (d.translationen) {
    const speziell = !l.allgemein;
    return t(`<h3>Schritt ${N + 1} von ${N + 1}: die Gittertranslationen</h3>
      <p>Die Gittertranslationen verschieben jedes Bild in die Elementarzelle (Pfeile) und von dort in alle weiteren Zellen. Damit ist das ganze Muster erzeugt.</p>
      <p>Je Elementarzelle liegen <strong>${d.verschieden}</strong> Bilder an verschiedenen Stellen: ${speziell
    ? `die Zähligkeit der speziellen Lage ${l.zaehligkeit}<span class="wy">${l.buchstabe}</span>. Von den ${ordnung} Operationen je Zelle bilden je ${ordnung / l.zaehligkeit} das Objekt auf dieselbe Stelle ab.`
    : `so viele, wie die Gruppe Operationen je Zelle hat (${ordnung}). Das ist die Zähligkeit der allgemeinen Lage.`}</p>
`, `<h3>Step ${N + 1} of ${N + 1}: the lattice translations</h3>
      <p>The lattice translations move every image into the unit cell (arrows) and from there into all other cells. This generates the whole pattern.</p>
      <p>In each unit cell there are <strong>${d.verschieden}</strong> images at different sites: ${speziell
    ? `the multiplicity of the special position ${l.zaehligkeit}<span class="wy">${l.buchstabe}</span>. Of the ${ordnung} operations per cell, ${ordnung / l.zaehligkeit} at a time map the object to the same site.`
    : `as many as the group has operations per cell (${ordnung}). This is the multiplicity of the general position.`}</p>
`);
  }
  const b = d.bilder[d.bilder.length - 1];
  const koord = koordHTML(g.wyckoff[0].koord[b.nr - 1]) + (b.zentr ? ' + (½, ½)' : '');
  let fall = '';
  if (b.gleich !== null) {
    const j = d.bilder[b.gleich];
    fall = b.gitter
      ? t(`<p>Das Bild liegt bis auf eine Gittertranslation an derselben Stelle wie Bild (${opNummer(j)}): Es kommt keine neue Stelle hinzu. Das Objekt liegt auf einer speziellen Lage. ${bisher}</p>`, `<p>Up to a lattice translation the image lies at the same site as image (${opNummer(j)}): no new site is added. The object is at a special position. ${bisher}</p>`)
      : t(`<p>Das Bild fällt genau auf Bild (${opNummer(j)}): Die Operation hält das Objekt an seiner Stelle fest. Das Objekt liegt auf einer speziellen Lage; ein Fähnchen überlagert sich dort mit seinem Bild. ${bisher}</p>`, `<p>The image falls exactly on image (${opNummer(j)}): the operation leaves the object in place. The object is at a special position; a flag overlaps there with its image. ${bisher}</p>`);
  }
  const kopf = d.k === 1
    ? t(`<h3>Schritt 1 von ${N + 1}: die Identität</h3><p>Operation (1) ${koord}: Das Objekt bleibt, wo es ist ${stelle(b.punkt)}. Jeder weitere Schritt wendet die nächste Operation aus der Liste der Symmetrieoperationen an.${g.zentr.length > 1 ? ' Die Operationen mit Strich (z. B. 2′) sind dieselben, zusätzlich um (½, ½) verschoben (Zentrierung).' : ''}</p>`, `<h3>Step 1 of ${N + 1}: the identity</h3><p>Operation (1) ${koord}: the object stays where it is ${stelle(b.punkt)}. Each further step applies the next operation from the list of symmetry operations.${g.zentr.length > 1 ? ' The primed operations (e.g. 2′) are the same ones, additionally shifted by (½, ½) (centring).' : ''}</p>`)
    : t(`<h3>Schritt ${d.k} von ${N + 1}: Operation (${opNummer(b)})</h3><p>${koord}: ${opName(b.op)}. Sie bringt das Objekt nach ${stelle(b.punkt)}${b.punkt.some((v) => v < -1e-9 || v > 1 + 1e-9) ? ', ausserhalb der Zelle; erst die Gittertranslationen im letzten Schritt verschieben es hinein' : ''}.</p>`, `<h3>Step ${d.k} of ${N + 1}: operation (${opNummer(b)})</h3><p>${koord}: ${opName(b.op)}. It takes the object to ${stelle(b.punkt)}${b.punkt.some((v) => v < -1e-9 || v > 1 + 1e-9) ? ', outside the cell; only the lattice translations in the last step move it inside' : ''}.</p>`);
  return `${kopf}${fall}`;
}
