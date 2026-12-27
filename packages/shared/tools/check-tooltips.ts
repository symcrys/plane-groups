// Check tooltips in the browser (shared guide §5.3, #114): every visible control has a tooltip, also elements without
// `id` (e.g. segment buttons) and those that the app creates in code (`setTip`). Complements `checkTooltips` from
// js/help.ts, which without a browser only sees elements with `id` in index.html.
//
// For the browser runs of the apps (in the app: packages/shared/tools/check-tooltips.ts), with a page of Playwright:
//
//   const missing = await missingTooltips(page, { without: ['#my-button'] });
//
// Exceptions according to the shared guide §5.3 (EXCEPTIONS): links (their text says where they lead), heads of
// collapsible sections, close “×” (button with aria-label “Close …”), export menu, buttons of the experiments and first
// steps (list and running walkthrough; their text says what they do). An element counts as explained if it itself or an
// element around it carries `data-tip` (this is how help.ts finds the tooltip, for inputs e.g. the row `.check`).
// `without` names further exceptions of the app as CSS selectors (unlike checkTooltips, which takes IDs).

/** Selectors of the exceptions; an element inside such an element is excepted too. */
export const EXCEPTIONS = ['a[href]', 'summary', '.intro-x', 'button[aria-label$="schliessen"]', 'button[aria-label^="Close"]', '.export-button', '.export-menu', '.walkthrough-content'];

/**
 * Visible controls without a tooltip, as a short description (“button#id “text””). expand: open all sections
 * (details), so that their content is checked too (default yes).
 */
export async function missingTooltips(page: import('playwright').Page, { without: without = [], expand = true }: { without?: string[], expand?: boolean } = {}): Promise<string[]> {
  return page.evaluate(({ exceptions, expand }) => {
    if (expand) for (const d of document.querySelectorAll('details')) (d as HTMLDetailsElement).open = true;
    const visible = (e: Element) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
    };
    const from_ = exceptions.join(', ');
    return [...document.querySelectorAll('button, input:not([type="hidden"]), select, textarea')]
      .filter((e) => visible(e) && !e.closest('[data-tip]') && !e.closest(from_))
      .map((e) => {
        const name = (e.getAttribute('aria-label') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
        const place_ = e.id ? `#${e.id}` : e.closest('[id]') ? ` in #${e.closest('[id]')?.id}` : '';
        return `${e.tagName.toLowerCase()}${place_} „${name}“`;
      });
  }, { exceptions: [...EXCEPTIONS, ...without], expand });
}
