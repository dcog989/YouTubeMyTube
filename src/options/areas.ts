import { AREA_DEFINITIONS } from '../shared/areas';
import type { AreaKey } from '../shared/types';
import { byId, h } from '../shared/ui';
import { AREA_COPY } from './copy';
import { updateCounts } from './counts';
import { getDraft, setDirty } from './state';

const areaInputs = new Map<AreaKey, HTMLInputElement>();

export function buildAreas(): void {
  const host = byId('areas');
  const rows = AREA_DEFINITIONS.map(({ key }) => ({ key, ...AREA_COPY[key] })).sort((a, b) =>
    a.title.localeCompare(b.title),
  );
  for (const { key, title, sub } of rows) {
    // The title and sub sit outside the switch label, so the input needs its
    // own name for assistive tech.
    const input = h('input', { type: 'checkbox', id: `area-${key}`, 'aria-label': title });
    input.addEventListener('change', () => {
      getDraft().areas[key] = input.checked;
      setDirty(true);
      updateCounts();
    });

    host.appendChild(
      h(
        'div',
        { className: 'row row-between' },
        h(
          'div',
          {},
          h('div', { className: 'row-title', text: title }),
          h('div', { className: 'row-sub', text: sub }),
        ),
        h('label', { className: 'switch' }, input, h('span', { className: 'slider' })),
      ),
    );
    areaInputs.set(key, input);
  }
}

export function syncAreas(): void {
  const draft = getDraft();
  for (const [key, input] of areaInputs) {
    input.checked = draft.areas[key];
  }
}
