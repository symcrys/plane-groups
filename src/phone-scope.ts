// What a phone does not offer (GUIDE.md, “Phone”): the units and the experiments. A link to one of them leads to the
// reading text of the unit in the notes. Without DOM; tested in tests/phone.test.ts.

import { t } from 'crystallography-shared/js/language.ts';
import { EXPERIMENT_PARAM } from 'crystallography-shared/js/help-page.ts';
import { UNITS, unitOfExperiment } from './units.ts';
import { EXPERIMENTS } from './help-data.ts';

/**
 * Page of the notes that stands in for the unit or experiment of a link (`hash`, `search` of the app), or null if the
 * link names neither.
 */
export function phoneRedirect(hash: string, search: string): string | null {
  const id = new URLSearchParams(search).get(EXPERIMENT_PARAM);
  const experiment = id === null ? undefined : EXPERIMENTS.find((x) => x.id === id);
  const link = new URLSearchParams(hash.replace(/^#/, ''));
  const n = experiment ? unitOfExperiment(experiment) : link.has('m') ? Number(link.get('u')) : 0;
  const unit = UNITS[n - 1];
  return unit ? `${t('notes.de.html', 'notes.html')}#${unit.sections[0]}` : null;
}
