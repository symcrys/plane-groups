// The app on a phone: a reduced scope, held upright only. A phone is the device, not a narrow window: touch is the
// primary pointer and the shorter side of the screen is below 600 px (the smallest tablets have 744 px). So a tablet
// held upright and a narrow window on a laptop are no phones. A phone page carries <html data-phone>.
//
// Browsers on the iPhone cannot lock the orientation, so a phone held sideways gets a notice over the whole page.

import { t } from './language.ts';

const LIMIT = 600;

export const isPhone = () => window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < LIMIT;

/** Mark the page on a phone and ask to hold it upright. Returns whether it is a phone. */
export function initPhone(): boolean {
  const sideways = window.matchMedia('(orientation: landscape)');
  let notice: HTMLDialogElement | null = null;
  const reconcile = () => {
    const phone = isPhone();
    document.documentElement.toggleAttribute('data-phone', phone);
    const wanted = phone && sideways.matches;
    if (wanted && !notice) {
      notice = document.createElement('dialog');
      notice.className = 'upright';
      notice.setAttribute('aria-label', t('Bitte hochkant halten', 'Please hold upright'));
      notice.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg><p>${t('Bitte das Handy hochkant halten.', 'Please hold your phone upright.')}</p>`;
      // Escape or the back gesture may close a dialog although it says no: open it again while it is wanted
      const own = notice;
      own.addEventListener('cancel', (e) => e.preventDefault());
      own.addEventListener('close', () => { if (own.isConnected) own.showModal(); });
      document.body.append(own);
      own.showModal();
    } else if (!wanted && notice) {
      notice.remove();
      notice = null;
    }
  };
  sideways.addEventListener('change', reconcile);
  window.addEventListener('resize', reconcile); // a foldable opened or closed
  reconcile();
  return isPhone();
}
