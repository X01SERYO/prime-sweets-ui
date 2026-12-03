import { Check, Pencil, Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type {
  CreateSupplierUseCase,
  GetPurchaseOrderUseCase,
  ListSuppliersUseCase,
  RenameSupplierUseCase
} from '@/modules/purchasing/application/use-cases/purchasing.useCases';
import { PurchaseInvalidError } from '@/modules/purchasing/domain/errors/purchaseInvalid.error';
import type { PurchaseOrder } from '@/modules/purchasing/domain/models/purchaseOrder';
import type { SupplierListItem } from '@/modules/purchasing/domain/models/supplier';
import { useLocale } from '@/shared/i18n/useLocale';
import { AppToast } from '@/shared/ui/AppToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import './purchaseSheet.css';

interface SupplierListViewProps {
  listSuppliers: ListSuppliersUseCase;
  createSupplier: CreateSupplierUseCase;
  renameSupplier: RenameSupplierUseCase;
  getPurchaseOrder: GetPurchaseOrderUseCase;
}

export function SupplierListView({ listSuppliers, createSupplier, renameSupplier, getPurchaseOrder }: SupplierListViewProps) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [items, setItems] = useState<SupplierListItem[]>([]);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [textSupplier, setTextSupplier] = useState<SupplierListItem | null>(null);

  useEffect(() => {
    void listSuppliers.execute().then(setItems).catch(caught => setError(messageOf(caught, t('purchaseFailed'))));
  }, [listSuppliers, t]);

  const visible = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return items.filter(item => {
      const haystack = normalize(item.name);
      return terms.every(term => haystack.includes(term));
    });
  }, [items, query]);

  async function onCreate(event: SubmitEvent) {
    event.preventDefault();
    setError(null);
    try {
      const created = await createSupplier.execute(name);
      navigate(`/purchasing/${created.id}`);
    } catch (caught) {
      setError(messageOf(caught, t('purchaseFailed')));
    }
  }

  async function onRename(item: SupplierListItem) {
    const next = draft.trim().toLocaleUpperCase('es-CO');
    if (!next || next === item.name) {
      setEditingId(null);
      return;
    }
    setError(null);
    try {
      await renameSupplier.execute(item.id, next);
      setItems(current => current.map(row => (row.id === item.id ? { ...row, name: next } : row)));
      setEditingId(null);
    } catch (caught) {
      setError(messageOf(caught, t('purchaseFailed')));
    }
  }

  const countLabel = visible.length === 1 ? t('supplierCountOne') : t('supplierCount').replace('{count}', String(visible.length));

  return (
    <section className="stack supplier-screen">
      <header className="supplier-heading">
        <div>
          <p className="supplier-eyebrow">{t('purchasesEyebrow')}</p>
          <h1>{t('suppliersTitle')}</h1>
          <p className="supplier-subtitle">{t('suppliersSubtitle')}</p>
        </div>
        <button className="btn supplier-new" type="button" onClick={() => setCreating(open => !open)}>
          <Plus aria-hidden="true" strokeWidth={2.4} />
          {t('newSupplier')}
        </button>
      </header>
      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
      {creating ? (
        <form className="supplier-create-panel" onSubmit={event => void onCreate(event)}>
          <div className="supplier-create">
            <label className="supplier-field" htmlFor="supplier-name">
              {t('supplierName')}
              <input
                id="supplier-name"
                value={name}
                placeholder={t('supplierNamePlaceholder')}
                maxLength={70}
                autoFocus
                onChange={event => setName(event.target.value.toLocaleUpperCase('es-CO'))}
                required
              />
            </label>
            <div className="supplier-form-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => {
                  setCreating(false);
                  setName('');
                }}
              >
                {t('cancelAction')}
              </button>
              <button className="btn" type="submit">
                <Plus aria-hidden="true" strokeWidth={2.4} />
                {t('createSupplier')}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div className="supplier-toolbar">
        <label className="supplier-search">
          <Search aria-hidden="true" strokeWidth={2.2} />
          <input
            type="search"
            value={query}
            placeholder={t('searchSuppliers')}
            aria-label={t('searchSuppliers')}
            autoComplete="off"
            onChange={event => setQuery(event.target.value)}
          />
        </label>
        <span className="supplier-count">{countLabel}</span>
      </div>

      <div className="supplier-section-head">
        <h2>{t('allSuppliers')}</h2>
        <small>{t('supplierActionHint')}</small>
      </div>

      {items.length === 0 ? <StatusMessage tone="info">{t('noSuppliers')}</StatusMessage> : null}
      {items.length > 0 && visible.length === 0 ? <p className="supplier-empty">{t('suppliersNoMatch')}</p> : null}
      <ul className="supplier-list">
        {visible.map(item => {
          const editing = editingId === item.id;
          return (
            <li key={item.id} className="supplier-row">
              <span className="supplier-main">
                <span className="supplier-avatar" aria-hidden="true">
                  {initials(item.name)}
                </span>
                <span className="supplier-identity">
                  <span className="supplier-name-line">
                    {editing ? (
                      <input
                        className="supplier-row-input"
                        aria-label={t('supplierName')}
                        value={draft}
                        autoFocus
                        onChange={event => setDraft(event.target.value.toLocaleUpperCase('es-CO'))}
                        onKeyDown={event => {
                          if (event.key === 'Escape') setEditingId(null);
                          if (event.key === 'Enter') void onRename(item);
                        }}
                      />
                    ) : (
                      <span className="supplier-row-name">{item.name}</span>
                    )}
                    <button
                      className="supplier-rename"
                      type="button"
                      aria-label={editing ? t('saveSupplier') : t('renameSupplier')}
                      onClick={() => {
                        if (editing) {
                          void onRename(item);
                          return;
                        }
                        setDraft(item.name);
                        setEditingId(item.id);
                      }}
                    >
                      {editing ? <Check aria-hidden="true" strokeWidth={1.8} /> : <Pencil aria-hidden="true" strokeWidth={1.8} />}
                    </button>
                  </span>
                  <span className="supplier-meta">{t('supplierRegistered')}</span>
                </span>
              </span>
              <span className="supplier-row-actions">
                <button className="btn btn-secondary" type="button" onClick={() => setTextSupplier(item)}>
                  {t('copyOrderText')}
                </button>
                {item.latestOrderId ? (
                  <Link className="btn btn-secondary" to={`/purchasing/${item.id}?order=${item.latestOrderId}`}>
                    {t('editLastOrder')}
                  </Link>
                ) : (
                  <button className="btn btn-secondary" type="button" disabled>
                    {t('editLastOrder')}
                  </button>
                )}
                <Link className="btn" to={`/purchasing/${item.id}`}>
                  <Plus aria-hidden="true" strokeWidth={2.4} />
                  {t('newPurchaseOrder')}
                </Link>
              </span>
            </li>
          );
        })}
      </ul>
      {textSupplier ? (
        <OrderTextDialog supplier={textSupplier} getPurchaseOrder={getPurchaseOrder} onClose={() => setTextSupplier(null)} />
      ) : null}
    </section>
  );
}

function OrderTextDialog({
  supplier,
  getPurchaseOrder,
  onClose
}: {
  supplier: SupplierListItem;
  getPurchaseOrder: GetPurchaseOrderUseCase;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [lines, setLines] = useState<{ quantity: string; name: string }[]>([]);
  const [orderDate, setOrderDate] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!supplier.latestOrderId) return;
    void getPurchaseOrder.execute(supplier.latestOrderId).then(order => {
      setLines(order.hasLines ? orderLines(order) : []);
      setOrderDate(order.createdAt);
    });
  }, [getPurchaseOrder, supplier.latestOrderId]);

  const empty = lines.length === 0;
  const lineCount = lines.length;
  const unitTotal = lines.reduce((sum, line) => sum + Number(line.quantity.replace(',', '.')), 0);
  const unitLabel = Number.isInteger(unitTotal) ? String(unitTotal) : String(unitTotal).replace('.', ',');
  const orderDay = orderDate ? formatOrderDay(orderDate, locale) : '';
  const orderHeading = t('orderTitle').replace('{supplier}', supplier.name).replace('{date}', orderDay).replace(/\s+$/, '');

  return (
    <dialog
      ref={dialogRef}
      className="modal order-text-modal"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-toolbar">
          <h2>{t('orderTitle').replace('{supplier}', supplier.name).replace('{date}', '').replace(/\s+$/, '')}</h2>
          <div className="order-text-side">
            {orderDay ? <p className="order-text-date">{orderDay}</p> : null}
            <button className="modal-x" type="button" aria-label={t('close')} onClick={onClose}>
              <X aria-hidden="true" strokeWidth={2.2} />
            </button>
          </div>
        </div>
        <div className={empty ? 'order-text-sheet is-empty' : 'order-text-sheet'} aria-readonly="true">
          {empty ? (
            <p>{t('noOrderRegistered')}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t('orderTextColumns').split(' - ')[0]}</th>
                  <th>{t('orderTextColumns').split(' - ')[1]}</th>
                </tr>
              </thead>
              <tbody>
                {lines.map(line => (
                  <tr key={`${line.quantity}-${line.name}`}>
                    <td>{line.quantity}</td>
                    <td>{line.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {lineCount > 0 ? (
          <p className="order-text-count">
            {unitTotal === 1 ? t('orderUnitCountOne') : t('orderUnitCount').replace('{count}', unitLabel)}
            {' · '}
            {lineCount === 1 ? t('orderProductCountOne') : t('orderProductCount').replace('{count}', String(lineCount))}
          </p>
        ) : null}
        <div className="modal-actions modal-actions-end">
          <button
            className="btn"
            type="button"
            disabled={empty}
            onClick={() => {
              void navigator.clipboard
                .writeText(`${orderHeading}\n\n${lines.map(line => `${line.quantity}  -  ${line.name}`).join('\n')}`)
                .then(() => setCopied(true));
            }}
          >
            {t('copyOrderText')}
          </button>
        </div>
      </div>
      {copied ? <CopyNotice message={t('orderTextCopied')} onDone={() => setCopied(false)} /> : null}
    </dialog>
  );
}

function CopyNotice({ message, onDone }: { message: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    node?.showPopover();
    return () => {
      if (node?.matches(':popover-open')) node.hidePopover();
    };
  }, []);

  return (
    <div ref={ref} popover="manual" className="order-copy-popover">
      <AppToast tone="success" message={message} durationMs={2800} onDone={onDone} />
    </div>
  );
}

function formatOrderDay(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Bogota'
  }).format(date);
}

function orderLines(order: PurchaseOrder): { quantity: string; name: string }[] {
  return order.lines.map(line => ({
    quantity: Number.isInteger(line.quantity) ? String(line.quantity) : String(line.quantity).replace('.', ','),
    name: line.itemName
  }));
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0))
    .join('')
    .toLocaleUpperCase('es-CO');
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof PurchaseInvalidError ? error.code : fallback;
}
