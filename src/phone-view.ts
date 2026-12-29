// The line of controls on a phone (GUIDE.md, “Phone”): the switches and their options are one menu “View”, and the menu of
// the modes stands in the same line. The nodes are moved once at load, as a device does not change; they keep their
// listeners.

import { $, button, element, section } from 'crystallography-shared/js/page.ts';

export function setUpPhoneView() {
  const list = $('view-list');
  const chips = element('.modes .right .chips', HTMLElement);
  // dragging is left in “Plane groups” only
  const snap = button('tool-snap');
  snap.classList.add('only-group');
  chips.append(snap);
  list.append(chips);
  // the options, closed; those of a single mode say so themselves (their menus did before)
  for (const [id, only] of [['sec-elements', ''], ['sec-object', 'only-group'], ['sec-au', ''], ['sec-lattice', 'only-group']]) {
    const s = section(id as string);
    if (only) s.classList.add(only);
    s.open = false;
    list.append(s);
  }
  besideTheSwitch(section('m-explanation'), element('#v-wallpaper', HTMLElement).closest('label') as HTMLElement);
  section('m-view').hidden = false;
  element('.bars > .line.modes', HTMLElement).prepend($('mode-slot'));
}

/**
 * Held sideways, the drawing has a column of its own and no line for its menus: “Explanation” and “Wallpaper” stand
 * beside the switch of the drawings, and go back into the heads of the drawings when the phone is upright again.
 */
function besideTheSwitch(...nodes: HTMLElement[]) {
  const homes = nodes.map((node) => ({ node, parent: node.parentElement as HTMLElement, next: node.nextSibling }));
  const figswitch = element('.figswitch', HTMLElement);
  const root = document.documentElement;
  const place = () => {
    if (root.hasAttribute('data-sideways')) figswitch.after(...nodes);
    else for (const { node, parent, next } of homes) parent.insertBefore(node, next);
  };
  new MutationObserver(place).observe(root, { attributeFilter: ['data-sideways'] });
  place();
}
