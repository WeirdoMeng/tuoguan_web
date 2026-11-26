import './searchable-select.css';

let nextId = 0;

export function enhanceSearchableSelect(select, { searchLabel = '搜索选项', onSearch, pages }) {
  const id = 'searchable-select-' + ++nextId;
  const label = select.labels?.[0];
  const anchor = label?.contains(select) ? label : select;
  const dialog = select.closest('dialog');
  const outsideScope = dialog || select.form;
  const field = document.createElement('div');
  field.className = anchor.classList.contains('field') ? 'field searchable-select' : 'searchable-select';
  anchor.before(field);
  field.append(anchor);
  select.classList.add('searchable-select__native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'searchable-select__trigger';
  trigger.setAttribute('data-searchable-select-trigger', '');
  trigger.setAttribute('aria-controls', id + '-panel');
  trigger.setAttribute('aria-expanded', 'false');
  const value = document.createElement('span');
  value.id = id + '-value';
  trigger.append(value);
  const labelId = select.getAttribute('aria-labelledby') || (label && (label.id ||= id + '-label'));
  if (labelId) trigger.setAttribute('aria-labelledby', labelId + ' ' + value.id);

  const panel = document.createElement('div');
  panel.className = 'searchable-select__panel';
  panel.id = id + '-panel';
  panel.hidden = true;
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'searchable-select__search';
  search.autocomplete = 'off';
  search.maxLength = 120;
  search.placeholder = searchLabel;
  search.setAttribute('aria-label', searchLabel);
  search.setAttribute('aria-controls', id + '-options');
  const list = document.createElement('div');
  list.className = 'searchable-select__options';
  list.id = id + '-options';
  list.setAttribute('role', 'listbox');
  if (labelId) list.setAttribute('aria-labelledby', labelId);
  else list.setAttribute('aria-label', select.getAttribute('aria-label') || searchLabel);
  const empty = document.createElement('p');
  empty.className = 'searchable-select__empty';
  empty.setAttribute('role', 'status');
  empty.textContent = '暂无可选项';
  const error = document.createElement('p');
  error.id = id + '-error';
  error.className = 'searchable-select__error';
  error.setAttribute('role', 'alert');
  error.hidden = true;
  panel.append(search, list, empty);
  if (pages) {
    pages.classList.add('searchable-select__pages');
    panel.append(pages);
  }
  field.append(trigger, panel, error);

  function close() {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    outsideScope?.removeEventListener('pointerdown', closeOnOutsidePointer);
    dialog?.removeEventListener('close', close);
  }

  function closeOnOutsidePointer(event) {
    if (!field.contains(event.target)) close();
  }

  function refresh() {
    trigger.disabled = select.matches(':disabled');
    const selected = select.selectedOptions[0];
    value.textContent = selected?.label || '请选择';
    if (!labelId) {
      trigger.setAttribute('aria-label', (select.getAttribute('aria-label') || searchLabel) + ' ' + value.textContent);
    }
    if (trigger.disabled) close();
    if (select.validity.valid) {
      trigger.removeAttribute('aria-invalid');
      trigger.removeAttribute('aria-describedby');
      error.hidden = true;
    }
    const focusedOption = list.contains(document.activeElement) ? document.activeElement : null;
    // A required select's first empty option is a prompt. Optional selects can have a meaningful empty value.
    const options = [...select.options].filter(option => !option.hidden
      && !option.closest('optgroup[hidden]')
      && !(select.required && !option.value && option === select.options[0] && option.parentElement === select));
    const buttons = options.map(option => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'searchable-select__option';
      button.tabIndex = -1;
      button.disabled = option.disabled || Boolean(option.closest('optgroup[disabled]'));
      button.dataset.value = option.value;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(option.selected));
      button.textContent = option.label;
      return button;
    });
    list.replaceChildren(...buttons);
    empty.hidden = buttons.some(button => !button.disabled) || Boolean(pages?.querySelector('[role="status"]'));
    if (focusedOption && !panel.hidden) {
      (buttons.find(button => button.dataset.value === focusedOption.dataset.value && !button.disabled) || search)
        .focus({ preventScroll: true });
    }
  }

  function open() {
    if (trigger.disabled) return;
    refresh();
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    outsideScope?.addEventListener('pointerdown', closeOnOutsidePointer);
    dialog?.addEventListener('close', close, { once: true });
    search.focus();
  }

  trigger.addEventListener('click', () => {
    if (panel.hidden) open();
    else close();
  });
  if (label) label.addEventListener('click', event => {
    if (event.target === select || trigger.disabled) return;
    event.preventDefault();
    trigger.focus();
  });
  search.addEventListener('input', () => onSearch(search.value));
  list.addEventListener('click', event => {
    const option = event.target.closest('button:not(:disabled)');
    if (!option || trigger.disabled) return;
    select.value = option.dataset.value;
    close();
    trigger.focus();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  field.addEventListener('focusout', event => {
    if (event.relatedTarget && !field.contains(event.relatedTarget)) close();
  });
  field.addEventListener('keydown', event => {
    if (panel.hidden) {
      if (event.target === trigger && event.key === 'ArrowDown') {
        event.preventDefault();
        open();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      trigger.focus();
      return;
    }
    const isSearch = event.target === search;
    const isOption = list.contains(event.target);
    if (!isSearch && !isOption) return;
    const down = event.key === 'ArrowDown';
    if (!down && event.key !== 'ArrowUp' && !(isSearch && event.key === 'Enter' && !event.isComposing)) return;
    event.preventDefault();
    const enabled = [...list.querySelectorAll('button:not(:disabled)')];
    const index = enabled.indexOf(event.target);
    const next = isSearch
      ? enabled[down || event.key === 'Enter' ? 0 : enabled.length - 1]
      : enabled[down ? index + 1 : index - 1] || (down ? enabled[index] : search);
    next?.focus();
  });
  select.addEventListener('change', refresh);
  select.addEventListener('invalid', event => {
    event.preventDefault();
    trigger.setAttribute('aria-invalid', 'true');
    trigger.setAttribute('aria-describedby', error.id);
    error.textContent = select.validationMessage || '请选择一项。';
    error.hidden = false;
    trigger.focus();
  });
  select.addEventListener('focus', () => trigger.focus());
  refresh();

  return { refresh, close };
}
