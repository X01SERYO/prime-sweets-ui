import { Plus, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CustomerFormDialog } from '@/modules/customers/adapters/ui/views/CustomerFormDialog';
import type { CreateCustomerUseCase } from '@/modules/customers/application/use-cases/createCustomer.useCase';
import { useCustomerSearch } from '@/modules/customers/adapters/ui/hooks/useCustomerSearch';
import type { SearchCustomersUseCase } from '@/modules/customers/application/use-cases/searchCustomers.useCase';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';

interface SaleCustomerChoiceProps {
  searchCustomers: SearchCustomersUseCase;
  createCustomer: CreateCustomerUseCase;
  changing?: boolean;
  onCancelChange?: () => void;
  onSelect: (customerId: string) => void;
}

export function SaleCustomerChoice({ searchCustomers, createCustomer, changing, onCancelChange, onSelect }: SaleCustomerChoiceProps) {
  const { t } = useLocale();
  const search = useCustomerSearch(searchCustomers);
  const [creating, setCreating] = useState(false);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    void search.submit();
  }

  return (
    <section className="stack customer-choice">
      <form className="card" onSubmit={onSearch}>
          <label className="step-label" htmlFor="customer-query">
            <span className="step-num">1</span>
            {t('findCustomer')}
          </label>
          <div className="search-row">
            <input
              className="search-field"
              id="customer-query"
              value={search.query}
              placeholder={t('customerSearch')}
              onChange={event => search.setQuery(event.target.value)}
              autoComplete="off"
            />
            <button
              className="btn search-submit"
              type="submit"
              aria-label={search.loading ? t('searching') : t('search')}
              disabled={!search.query.trim() || search.loading}
            >
              <Search aria-hidden="true" strokeWidth={1.8} />
            </button>
          </div>
          <div className="row customer-choice-actions">
            <button className="btn btn-secondary" type="button" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" strokeWidth={1.8} />
              {t('customerMissing')}
            </button>
            {changing && onCancelChange ? (
              <button className="btn btn-secondary" type="button" onClick={onCancelChange}>{t('customerCancelChange')}</button>
            ) : null}
          </div>
      </form>
      {creating ? (
        <CustomerFormDialog
          createCustomer={createCustomer}
          onClose={() => setCreating(false)}
          onSaved={saved => {
            setCreating(false);
            onSelect(saved.id);
          }}
        />
      ) : null}
      {search.error && !search.searched ? <ScreenToast tone="error" title={t('toastError')} message={t(search.error)} onDone={() => undefined} /> : null}
      {search.searched ? (
        <CustomerResults
          title={t('searchResults')}
          closeLabel={t('closeSearch')}
          onClose={search.closeResults}
          search={
            <form className="modal-search search-row" onSubmit={event => { event.preventDefault(); void search.submit(search.query); }}>
              <input
                className="search-field"
                id="customer-query-modal"
                value={search.query}
                placeholder={t('customerSearch')}
                onChange={event => search.refine(event.target.value)}
                autoComplete="off"
                autoFocus
              />
              <button
                className="btn search-submit"
                type="submit"
                aria-label={search.loading ? t('searching') : t('search')}
                disabled={!search.query.trim() || search.loading}
              >
                <Search aria-hidden="true" strokeWidth={1.8} />
              </button>
            </form>
          }
        >
          {search.error ? <ScreenToast tone="error" title={t('toastError')} message={t(search.error)} onDone={() => undefined} /> : null}
          {!search.loading && !search.error && search.customers.length === 0 ? (
            <StatusMessage tone="info">
              {t('customerNoResults')}{' '}
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => {
                  search.closeResults();
                  setCreating(true);
                }}
              >
                {t('customerCreate')}
              </button>
            </StatusMessage>
          ) : null}
          {search.customers.length > 0 ? (
            <>
              <p className="result-count">{t('customerResultCount').replace('{count}', String(search.customers.length))}</p>
              <ul className="list customer-hits">
                {search.customers.map(customer => (
                  <li key={customer.id}>
                    <button
                      className="customer-hit"
                      type="button"
                      onClick={() => {
                        onSelect(customer.id);
                        search.closeResults();
                      }}
                    >
                      <span className="customer-hit-text">
                        <b>{highlightMatch(customer.name, search.query)}</b>
                        <span className="m">
                          {highlightMatch(`${customer.documentType} ${customer.documentNumber}`, search.query)}
                        </span>
                      </span>
                      <span className="customer-hit-action">{t('chooseCustomer')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </CustomerResults>
      ) : null}
    </section>
  );
}

function CustomerResults({
  title,
  closeLabel,
  onClose,
  search,
  children
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  search: ReactNode;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    dialog.showModal();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal customer-search-modal"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-toolbar">
        <h2>{title}</h2>
        <button className="modal-x" type="button" aria-label={closeLabel} onClick={onClose}>
          <X aria-hidden="true" strokeWidth={1.8} />
        </button>
      </div>
      {search}
      <div className="modal-scroll">{children}</div>
    </dialog>
  );
}

function highlightMatch(text: string, query: string): ReactNode {
  const needle = query.trim();
  if (!needle) {
    return text;
  }
  const index = text.toLocaleLowerCase().indexOf(needle.toLocaleLowerCase());
  if (index < 0) {
    return text;
  }
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + needle.length)}</mark>
      {text.slice(index + needle.length)}
    </>
  );
}

