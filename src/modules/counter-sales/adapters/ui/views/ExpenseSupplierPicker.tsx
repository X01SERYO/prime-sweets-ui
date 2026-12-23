import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { SupplierListItem } from '@/modules/purchasing/domain/models/supplier';
import { useLocale } from '@/shared/i18n/useLocale';

type PickerOption = { id: string; name: string };

export function ExpenseSupplierPicker({
  suppliers,
  supplierId,
  disabled,
  emptyLabel,
  onSelect
}: {
  suppliers: SupplierListItem[];
  supplierId: string;
  disabled?: boolean;
  emptyLabel?: string;
  onSelect: (supplierId: string, name: string) => void;
}) {
  const { t } = useLocale();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<number | null>(null);
  const selected = suppliers.find(item => item.id === supplierId);
  const idleLabel = selected?.name ?? emptyLabel ?? '';
  const [query, setQuery] = useState(idleLabel);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    setQuery(selected?.name ?? emptyLabel ?? '');
  }, [selected?.name, supplierId, emptyLabel]);

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
      }
    };
  }, []);

  const results = useMemo(() => {
    const browsing = normalize(query).length === 0
      || (selected && normalize(query) === normalize(selected.name))
      || (emptyLabel != null && supplierId === '' && normalize(query) === normalize(emptyLabel));
    const matches = browsing
      ? suppliers
      : suppliers.filter(item => {
          const haystack = normalize(item.name);
          return normalize(query).split(/\s+/).filter(Boolean).every(term => haystack.includes(term));
        });
    const options: PickerOption[] = matches.map(item => ({ id: item.id, name: item.name }));
    if (emptyLabel && (browsing || normalize(emptyLabel).includes(normalize(query)))) {
      return [{ id: '', name: emptyLabel }, ...options];
    }
    return options;
  }, [emptyLabel, query, selected, supplierId, suppliers]);

  function cancelClose() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function showList() {
    cancelClose();
    setOpen(true);
  }

  function choose(item: PickerOption) {
    cancelClose();
    onSelect(item.id, item.name);
    setQuery(item.id === '' ? (emptyLabel ?? '') : item.name);
    setOpen(false);
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      showList();
      setActive(index => (results.length === 0 ? 0 : (index + 1) % results.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      showList();
      setActive(index => (results.length === 0 ? 0 : (index - 1 + results.length) % results.length));
    } else if (event.key === 'Enter' && open && results[active]) {
      event.preventDefault();
      choose(results[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className={emptyLabel ? 'expense-supplier-picker is-filter' : 'expense-supplier-picker'} ref={rootRef}>
      <input
        ref={inputRef}
        className="expense-supplier-input"
        value={query}
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label={t('expenseSupplier')}
        autoComplete="off"
        placeholder={emptyLabel ?? t('expenseSupplierChoose')}
        onFocus={showList}
        onClick={showList}
        onChange={event => {
          const next = event.target.value;
          setQuery(next);
          showList();
          setActive(0);
          if (emptyLabel) {
            return;
          }
          const exact = suppliers.find(item => normalize(item.name) === normalize(next));
          onSelect(exact?.id ?? '', exact?.name ?? '');
        }}
        onBlur={() => {
          cancelClose();
          closeTimer.current = window.setTimeout(() => {
            const activeElement = document.activeElement;
            if (rootRef.current?.contains(activeElement) || inputRef.current === activeElement) {
              return;
            }
            setOpen(false);
            setQuery(selected?.name ?? emptyLabel ?? '');
          }, 120);
        }}
        onKeyDown={onKey}
      />
      <ChevronDown className="expense-supplier-caret" aria-hidden="true" strokeWidth={2} />
      {open ? (
        <ul id={listId} className="expense-supplier-results" role="listbox">
          {results.length === 0 ? <li>{t('expenseSupplierNoMatch')}</li> : null}
          {results.map((item, index) => (
            <li key={item.id || 'all'} role="option" aria-selected={index === active}>
              <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}>
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
