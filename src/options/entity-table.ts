import { t } from '../shared/i18n';
import { byId, h } from '../shared/ui';
import { updateCounts } from './counts';
import { isDirty, setDirty } from './state';

export interface EntityTableOptions<T> {
  bodyId: string;
  items: T[];
  idOf: (item: T) => string;
  setId: (item: T, value: string) => void;
  idLabel: string;
  columns: Array<(item: T) => string>;
  removeLabel: (item: T) => string;
  onRemove: (item: T, index: number) => void;
}

export interface EntityPanelOptions<T> {
  bodyId: string;
  addId: string;
  idLabel: string;
  fields: (item: T) => string[];
  items: () => T[];
  idOf: (item: T) => string;
  editId: (item: T, value: string) => boolean;
  columns: Array<(item: T) => string>;
  removeLabel: (item: T) => string;
  remove: (item: T) => void;
  sort: (items: T[]) => T[];
}

export interface EntityPanel {
  render(force?: boolean): void;
  setFilter(value: string): void;
}

export function removeLabelFor(name: string): string {
  return name ? `${t('remove')}: ${name}` : t('remove');
}

// Keeps keyboard focus on the same row after a remove re-renders the table.
export function focusRemove(bodyId: string, index: number, fallbackId: string): void {
  const buttons = byId(bodyId).querySelectorAll<HTMLButtonElement>('button');
  const target =
    index >= 0 && buttons.length > 0 ? buttons.item(Math.min(index, buttons.length - 1)) : null;
  (target ?? byId<HTMLButtonElement>(fallbackId)).focus();
}

export function renderEntityTable<T>(options: EntityTableOptions<T>): void {
  const body = byId(options.bodyId);
  const rows = document.createDocumentFragment();
  options.items.forEach((item, index) => {
    const idInput = h('input', {
      className: 'input entity-input',
      value: options.idOf(item),
      // The column header names the cell; the placeholder only repeats it once
      // the value is cleared.
      placeholder: options.idLabel,
      'aria-label': options.idLabel,
      autocomplete: 'off',
    });
    idInput.addEventListener('input', () => options.setId(item, idInput.value.trim()));
    idInput.addEventListener('blur', () => {
      idInput.value = options.idOf(item);
    });

    const remove = h('button', {
      type: 'button',
      className: 'btn btn-danger',
      text: t('remove'),
    });
    remove.setAttribute('aria-label', options.removeLabel(item));
    remove.addEventListener('click', () => options.onRemove(item, index));

    rows.appendChild(
      h(
        'tr',
        {},
        h('td', {}, idInput),
        ...options.columns.map((column) =>
          h('td', { className: 'entity-readonly', text: column(item) }),
        ),
        h('td', { className: 'col-action' }, remove),
      ),
    );
  });
  body.replaceChildren(rows);
}

// The channels and videos panels differ only in their rows and add flow; the
// filter, the focused-row guard and the remove/refocus step stay here.
export function createEntityPanel<T>(panel: EntityPanelOptions<T>): EntityPanel {
  let filter = '';
  let refreshOnLeave = false;
  let focusoutWired = false;

  function render(force = false): void {
    const body = byId(panel.bodyId);
    if (!focusoutWired) {
      focusoutWired = true;
      body.addEventListener('focusout', (event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && body.contains(next)) return;
        if (refreshOnLeave) render(true);
      });
    }
    // Re-rendering while the user types in a row replaces the input and drops
    // the caret, so a dirty focused table waits for focus to leave.
    if (!force && isDirty() && body.contains(document.activeElement)) {
      refreshOnLeave = true;
      updateCounts();
      return;
    }
    refreshOnLeave = false;
    const term = filter;
    const items = panel
      .items()
      .filter(
        (item) => !term || panel.fields(item).some((field) => field.toLowerCase().includes(term)),
      );
    renderEntityTable({
      bodyId: panel.bodyId,
      items: panel.sort(items),
      idOf: panel.idOf,
      setId: (item, value) => {
        if (panel.editId(item, value)) {
          setDirty(true);
          refreshOnLeave = true;
        }
      },
      idLabel: panel.idLabel,
      columns: panel.columns,
      removeLabel: panel.removeLabel,
      onRemove: (item, index) => {
        panel.remove(item);
        render(true);
        setDirty(true);
        focusRemove(panel.bodyId, index, panel.addId);
      },
    });
    updateCounts();
  }

  return {
    render,
    setFilter(value) {
      filter = value.trim().toLowerCase();
      render(true);
    },
  };
}
