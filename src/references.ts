// References to other apps of the family: the point group of a plane group in the stereo app (“Stereographic
// Projection”, manganite/stereography, from v1.12.0; link scheme in js/scene.js).
//
// The 10 point groups of the plane correspond to the 10 polar point groups (plane perpendicular to the polar direction:
// n-fold axis → rotation point, mirror plane through the axis → mirror line). Linked is the pedion, the only form that
// exists exactly in the polar groups, with face pattern and view perpendicular to the face (blick=1, 2 or 3): the
// pattern then has exactly the point group of the plane. For 1 and m no viewing direction is perpendicular to the
// pedion; there the mode “point groups” with view along c. p3m1 belongs to 3m1 (mirror planes ⊥ ⟨100⟩), p31m to 31m (⊥
// ⟨210⟩), as for the plane groups in ITA; the axes lie the same in both apps (a to the lower left, b to the right).
// Deviation for m: the stereo app only has the mirror plane ⊥ b (or ⊥ c), the plane groups pm, pg, cm according to ITA
// have mirror lines ⊥ a (tooltip).

import { t } from 'crystallography-shared/js/language.ts';
import type { PlaneGroup } from './plane-groups.ts';

export const STEREO = 'https://manganite.github.io/stereography/index.html';

/** Tidied view: without circumsphere, poles, equatorial plane, rays; with crystal axes. */
const WITHOUT = 'kugel=0&ns=0&ebene=0&strahlen=0';
/** For the pedion: pattern on (otherwise the app shows another form), without normals and poles. */
const PEDION_SUFFIX = `muster=1&${WITHOUT}&normalen=0&pole=0&achsen=1`;

/** Point group of the plane → hash in the stereo app (without the fixed additions). */
export const STEREO_HASH: Record<string, string> = {
  1: 'm=pg&g=1&blick=3',
  2: 'm=form&sys=monoklin&f=2b:a1&blick=2',
  m: 'm=pg&g=mb&blick=3',
  '2mm': 'm=form&sys=orthorhombisch&f=mm2:a1&blick=3',
  4: 'm=form&sys=tetragonal&f=4:a1&blick=1',
  '4mm': 'm=form&sys=tetragonal&f=4mm:a1&blick=1',
  3: 'm=form&sys=trigonal&f=3:a1&blick=1',
  '3m1': 'm=form&sys=trigonal&f=3m1:a1&blick=1',
  '31m': 'm=form&sys=trigonal&f=31m:a1&blick=1',
  6: 'm=form&sys=hexagonal&f=6:a1&blick=1',
  '6mm': 'm=form&sys=hexagonal&f=6mm:a1&blick=1',
};

/** Key in STEREO_HASH: the point group, for 3m by the setting of the plane group. */
function key_(data: PlaneGroup) {
  if (data.pointGroup === '3m') return data.symbol === 'p31m' ? '31m' : '3m1';
  return String(data.pointGroup);
}

/** Link into the stereo app for the point group of a plane group. */
export function stereoLink(data: PlaneGroup) {
  const h = STEREO_HASH[key_(data)];
  const suffix = h.startsWith('m=form') ? PEDION_SUFFIX : `${WITHOUT}&achsen=1`;
  return `${STEREO}#${h}&${suffix}`;
}

/** Note on the link (tooltip). */
export function stereoNote(data: PlaneGroup) {
  const app = t('in der App „Stereographische Projektion“ öffnen', 'open in the app “Stereographic Projection”');
  const k = key_(data);
  if (k === '1' || k === 'm') {
    return t(`Punktgruppe ${k} ${app}: Symmetriegerüst und Objekt, Blick entlang c${k === 'm' ? '. Die Spiegelebene steht dort ⊥ b und erscheint als Linie entlang a; hier liegen die Spiegellinien nach ITA ⊥ a, also um 90° gedreht' : ''}.`, `Point group ${k} ${app}: symmetry diagram and object, viewed along c${k === 'm' ? '. The mirror plane stands there ⊥ b and appears as a line along a; here the mirror lines following ITA are ⊥ a, i.e. rotated by 90°' : ''}.`);
  }
  const name = k === '2mm' ? 'mm2' : k;
  return t(`Punktgruppe ${name} ${app}: Pedion mit Flächenmuster, Blick senkrecht auf die Fläche. Das Muster hat genau die Punktgruppe der Ebene; der Umriss stammt von einer Ergänzungsform und kann symmetrischer aussehen.`, `Point group ${name} ${app}: pedion with a surface pattern, viewed perpendicular to the face. The pattern has exactly the point group of the plane; the outline comes from a complementary form and may look more symmetric.`);
}
