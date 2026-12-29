// The app on a phone: a reduced scope. A phone is the device, not a narrow window: touch is the primary pointer and the
// shorter side of the screen is below 600 px (the smallest tablets have 744 px). So a tablet held upright and a narrow
// window on a laptop are no phones. A phone page carries <html data-phone>, and <html data-sideways> while it is held
// sideways: there is too little height for one column then.

const LIMIT = 600;

export const isPhone = () => window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < LIMIT;

/**
 * Mark the page on a phone and follow how it is held. Returns whether it is a phone. The first mark is set once: a
 * foldable keeps what it was loaded as, so that page and app do not differ.
 */
export function initPhone(): boolean {
  const phone = isPhone();
  const root = document.documentElement;
  root.toggleAttribute('data-phone', phone);
  const wide = window.matchMedia('(orientation: landscape)');
  // the device as well as the window: a window shared with another app may be wider than high on a phone held upright
  const device = window.screen.orientation as ScreenOrientation | undefined;
  const reconcile = () => root.toggleAttribute('data-sideways', phone && isPhone() && wide.matches && (device?.type.startsWith('landscape') ?? true));
  wide.addEventListener('change', reconcile);
  device?.addEventListener('change', reconcile);
  window.addEventListener('resize', reconcile);
  reconcile();
  return phone;
}
