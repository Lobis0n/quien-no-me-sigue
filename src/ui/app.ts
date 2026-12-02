import {
  AppError,
  compareRelationships,
  loadRelationships,
  queryAccounts,
  toCsv,
  type Account,
  type Comparison,
  type ListKey,
  type SortOrder,
} from '../core';
import { copyText, downloadText } from './clipboard';
import { $, h } from './dom';
import { formatDate, formatNumber, plural, profileUrl } from './format';
import { ReviewedStore } from './reviewed-store';

const PAGE_SIZE = 300;

const LISTS: Record<ListKey, { label: string; dateLabel: string; fileName: string }> = {
  notFollowingBack: {
    label: 'No te siguen',
    dateLabel: 'Lo seguís desde',
    fileName: 'no_te_siguen',
  },
  fans: { label: 'No los seguís', dateLabel: 'Te sigue desde', fileName: 'no_los_seguis' },
  mutual: { label: 'Se siguen mutuamente', dateLabel: 'Lo seguís desde', fileName: 'mutuos' },
};

interface State {
  comparison: Comparison | null;
  list: ListKey;
  visible: number;
}

export function startApp(): void {
  const state: State = { comparison: null, list: 'notFollowingBack', visible: PAGE_SIZE };
  const reviewed = new ReviewedStore();

  const el = {
    loadView: $('#load-view'),
    resultView: $('#result-view'),
    dropZone: $('#drop-zone'),
    loadMessage: $('#load-message'),
    stats: $('#stats'),
    search: $<HTMLInputElement>('#search'),
    sort: $<HTMLSelectElement>('#sort'),
    hideReviewed: $<HTMLInputElement>('#hide-reviewed'),
    countLine: $('#count-line'),
    reviewedLine: $('#reviewed-line'),
    list: $('#list'),
    showMore: $<HTMLButtonElement>('#show-more'),
    deletedMessage: $('#deleted-message'),
    toast: $('#toast'),
  };

  /* ---------- Carga de archivos ---------- */

  async function load(files: FileList | File[]): Promise<void> {
    const list = [...files];
    if (!list.length) return;
    showMessage('Analizando…', 'info');
    try {
      state.comparison = compareRelationships(await loadRelationships(list));
      state.list = 'notFollowingBack';
      state.visible = PAGE_SIZE;
      el.search.value = '';
      el.loadMessage.hidden = true;
      el.loadView.hidden = true;
      el.resultView.hidden = false;
      renderDeletedNotice();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (!(error instanceof AppError)) console.error(error);
      showMessage(
        error instanceof AppError ? error.message : 'No se pudo leer el archivo.',
        'error',
      );
    }
  }

  function showMessage(text: string, kind: 'info' | 'error'): void {
    el.loadMessage.textContent = text;
    el.loadMessage.className = `msg ${kind === 'error' ? 'err' : 'warn'}`;
    el.loadMessage.hidden = false;
  }

  for (const kind of ['zip', 'files', 'folder'] as const) {
    const input = $<HTMLInputElement>(`#input-${kind}`);
    $(`[data-pick="${kind}"]`).addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      if (input.files) void load(input.files);
      input.value = '';
    });
  }

  for (const type of ['dragenter', 'dragover'] as const) {
    el.dropZone.addEventListener(type, (e) => {
      e.preventDefault();
      el.dropZone.classList.add('over');
    });
  }
  for (const type of ['dragleave', 'drop'] as const) {
    el.dropZone.addEventListener(type, (e) => {
      e.preventDefault();
      el.dropZone.classList.remove('over');
    });
  }
  el.dropZone.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files) void load(e.dataTransfer.files);
  });
  // Evita que el navegador abra el archivo si se suelta fuera de la zona.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  /* ---------- Render ---------- */

  function currentRows(): Account[] {
    if (!state.comparison) return [];
    return queryAccounts(state.comparison[state.list], {
      search: el.search.value,
      sort: el.sort.value as SortOrder,
      exclude: el.hideReviewed.checked ? reviewed.all : undefined,
    });
  }

  function render(): void {
    renderStats();
    renderList();
  }

  function renderStats(): void {
    const c = state.comparison;
    if (!c) return;
    const card = (n: number, label: string) =>
      h(
        'div',
        { className: 'stat' },
        h('div', { className: 'n' }, formatNumber(n)),
        h('div', { className: 'l' }, label),
      );
    const tab = (key: ListKey) => {
      const button = h(
        'button',
        { type: 'button', className: `stat${key === state.list ? ' active' : ''}` },
        h('span', { className: 'n' }, formatNumber(c[key].length)),
        h('span', { className: 'l' }, LISTS[key].label),
      );
      button.setAttribute('aria-pressed', String(key === state.list));
      button.addEventListener('click', () => {
        state.list = key;
        state.visible = PAGE_SIZE;
        render();
      });
      return button;
    };
    el.stats.replaceChildren(
      card(c.followersCount, 'Te siguen'),
      card(c.followingCount, 'Seguís'),
      tab('notFollowingBack'),
      tab('fans'),
      tab('mutual'),
    );
  }

  function renderReviewedLine(): void {
    if (!state.comparison) return;
    const all = state.comparison[state.list];
    const done = all.filter((a) => reviewed.has(a.username)).length;
    el.reviewedLine.textContent = `Revisadas: ${formatNumber(done)} de ${formatNumber(all.length)}`;
  }

  function renderList(): void {
    if (!state.comparison) return;
    const rows = currentRows();
    const meta = LISTS[state.list];
    el.countLine.textContent = `${meta.label}: ${formatNumber(rows.length)} ${plural(rows.length, 'cuenta', 'cuentas')}`;
    renderReviewedLine();

    if (!rows.length) {
      const empty = state.comparison[state.list].length
        ? 'No hay cuentas que coincidan.'
        : '¡No hay ninguna cuenta en esta lista!';
      el.list.replaceChildren(h('li', { className: 'empty' }, empty));
    } else {
      el.list.replaceChildren(
        ...rows.slice(0, state.visible).map((a) => renderRow(a, meta.dateLabel)),
      );
    }

    const remaining = rows.length - state.visible;
    el.showMore.hidden = remaining <= 0;
    el.showMore.textContent = `Mostrar más (${formatNumber(Math.max(0, remaining))} restantes)`;
  }

  function renderRow(account: Account, dateLabel: string): HTMLLIElement {
    const { username, timestamp } = account;
    const row = h('li', { className: `row${reviewed.has(username) ? ' done' : ''}` });
    const checkbox = h('input', { type: 'checkbox', checked: reviewed.has(username) });
    checkbox.setAttribute('aria-label', `Marcar @${username} como revisado`);
    const setReviewed = (value: boolean) => {
      checkbox.checked = value;
      reviewed.set(username, value);
      row.classList.toggle('done', value);
      renderReviewedLine();
    };
    checkbox.addEventListener('change', () => setReviewed(checkbox.checked));

    const who = h('div', { className: 'who' }, h('div', { className: 'user' }, `@${username}`));
    if (timestamp)
      who.append(h('div', { className: 'date' }, `${dateLabel} ${formatDate(timestamp)}`));

    const link = h(
      'a',
      {
        className: 'btn',
        href: profileUrl(username),
        target: '_blank',
        rel: 'noopener noreferrer',
        title: 'Abrir el perfil en Instagram',
      },
      '↗ ',
      h('span', {}, 'Ver perfil'),
    );
    link.addEventListener('click', () => setReviewed(true));

    row.append(checkbox, who, link);
    return row;
  }

  function renderDeletedNotice(): void {
    const n = state.comparison?.deletedCount ?? 0;
    el.deletedMessage.hidden = n === 0;
    el.deletedMessage.textContent = `Además seguís a ${formatNumber(n)} ${plural(
      n,
      'cuenta que ya no existe',
      'cuentas que ya no existen',
    )} (eliminadas o desactivadas). No aparecen en las listas.`;
  }

  function toast(message: string): void {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    window.setTimeout(() => el.toast.classList.remove('show'), 2200);
  }

  /* ---------- Controles ---------- */

  const resetAndRender = () => {
    state.visible = PAGE_SIZE;
    renderList();
  };
  el.search.addEventListener('input', resetAndRender);
  el.sort.addEventListener('change', resetAndRender);
  el.hideReviewed.addEventListener('change', resetAndRender);
  el.showMore.addEventListener('click', () => {
    state.visible += PAGE_SIZE;
    renderList();
  });

  $('#reset').addEventListener('click', () => {
    state.comparison = null;
    el.resultView.hidden = true;
    el.loadView.hidden = false;
  });

  $('#export-csv').addEventListener('click', () => {
    const meta = LISTS[state.list];
    const rows = currentRows().map((a) => [
      a.username,
      profileUrl(a.username),
      formatDate(a.timestamp),
      reviewed.has(a.username) ? 'sí' : 'no',
    ]);
    const csv = toCsv([['usuario', 'perfil', meta.dateLabel.toLowerCase(), 'revisado'], ...rows]);
    downloadText(`${meta.fileName}.csv`, csv, 'text/csv;charset=utf-8');
  });

  $('#copy-list').addEventListener('click', async () => {
    await copyText(
      currentRows()
        .map((a) => `@${a.username}`)
        .join('\n'),
    );
    toast('Lista copiada');
  });
}
