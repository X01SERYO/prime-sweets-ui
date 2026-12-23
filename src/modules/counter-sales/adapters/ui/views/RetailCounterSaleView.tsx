import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import type { SearchRetailProductsUseCase } from '@/modules/counter-sales/application/use-cases/searchRetailProducts.useCase';
import type { SellRetailSetUseCase } from '@/modules/counter-sales/application/use-cases/sellRetailSet.useCase';
import { retailInvoiceDocumentHtml } from '@/modules/fulfillment-output/adapters/infrastructure/invoiceSheet';
import { RetailPayDialog, RetailPrintDialog } from '@/modules/counter-sales/adapters/ui/views/RetailPayDialog';
import { CounterTitleIcon } from '@/modules/counter-sales/adapters/ui/views/CounterTitleIcon';
import { RetailProductPicker } from '@/modules/counter-sales/adapters/ui/views/RetailProductPicker';
import { counterPrice, type CounterSaleResult, type CounterSaleType, type RetailProductOption } from '@/modules/counter-sales/domain/models/retailDay';
import { counterDateOfSearch, counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
import { isCounterQuantity, parseCounterQuantity, sanitizeCounterQuantityInput } from '@/modules/counter-sales/domain/quantity';
import { retailErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/retailErrorKey';
import { replaceFractionInput } from '@/shared/domain/fraction';
import { lineTotal } from '@/shared/domain/lineTotal';
import { formatCurrency } from '@/shared/domain/money';
import { formatQuantity } from '@/shared/domain/quantity';
import type { MessageKey } from '@/shared/i18n/messages';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenTitle } from '@/shared/ui/BackButton';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import './retail.css';

type Line = { product: RetailProductOption; quantity: number };
type Payment = { paymentMethodId: string; amount: number; name: string };

export function RetailCounterSaleView({
  searchProducts,
  listPaymentMethods,
  sellSet,
  saleType
}: {
  searchProducts: SearchRetailProductsUseCase;
  listPaymentMethods: ListPaymentMethodsUseCase;
  sellSet: SellRetailSetUseCase;
  saleType: CounterSaleType;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const businessDate = counterDateOfSearch(params.toString());
  const [lines, setLines] = useState<Line[]>([]);
  const [paying, setPaying] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const total = lines.reduce((sum, line) => sum + lineTotal(counterPrice(line.product, saleType) ?? 0, line.quantity), 0);

  async function record(printInvoice: boolean, chosen: Payment[]) {
    setBusy(true);
    setError(null);
    try {
      const sold = await sellSet.execute({
        priceList: saleType,
        printInvoice,
        items: lines.map(line => ({ productId: line.product.id, quantity: line.quantity })),
        payments: chosen.map(payment => ({ paymentMethodId: payment.paymentMethodId, amount: payment.amount })),
        ...(businessDate ? { businessDate } : {})
      });
      if (printInvoice && sold.invoice) {
        printRetailInvoice(sold, chosen, saleType === 'WHOLESALE' ? 'Factura por mayor' : undefined);
      }
      navigate(counterTodayPath(saleType, businessDate));
    } catch (caught: unknown) {
      setError(retailErrorKey(caught));
      setBusy(false);
      setPrinting(false);
    }
  }

  async function saveWithPayments(chosen: Payment[]) {
    setPayments(chosen);
    setPaying(false);
    if (window.matchMedia('(max-width: 40rem)').matches) {
      await record(false, chosen);
      return;
    }
    setPrinting(true);
  }

  return (
    <section className="stack retail-sale-page">
      <ScreenTitle>
        <span className="counter-title">
          <CounterTitleIcon saleType={saleType} />
          {t(saleType === 'WHOLESALE' ? 'counterWholesaleSale' : 'retailSellSet')}
        </span>
      </ScreenTitle>
      <RetailProductPicker
        searchProducts={searchProducts}
        saleType={saleType}
        items={lines.map(line => ({ productId: line.product.id, quantity: line.quantity }))}
        onAdd={async () => false}
        onChoose={async option => {
          setLines(current => {
            const found = current.find(line => line.product.id === option.id);
            if (found) {
              return current.map(line => (line.product.id === option.id ? { ...line, quantity: line.quantity + 1 } : line));
            }
            return [...current, { product: option, quantity: 1 }];
          });
          return true;
        }}
      />
      {lines.length === 0 ? null : (
        <div className="retail-lines">
          <div className="retail-line retail-line-head">
            <span>{t('retailCode')}</span>
            <span>{t('retailProduct')}</span>
            <span className="retail-center">{t('retailQuantity')}</span>
            <span className="num">{t('retailUnitShort')}</span>
            <span className="num">{t('retailLineTotal')}</span>
            <span />
          </div>
          {lines.map(line => (
            <CounterRow
              key={line.product.id}
              line={line}
              price={counterPrice(line.product, saleType) ?? 0}
              saleType={saleType}
              onQuantity={quantity =>
                setLines(current => current.map(item => (item.product.id === line.product.id ? { ...item, quantity } : item)))
              }
              onDelete={() => setLines(current => current.filter(item => item.product.id !== line.product.id))}
            />
          ))}
        </div>
      )}
      <div className="sale-dock">
        {error ? <ScreenToast tone="error" title={t('toastError')} message={t(error)} onDone={() => setError(null)} /> : null}
        <div className="sale-close">
          <div className="sale-totals">
            <p className="sale-total">
              {t('saleTotal')} {formatCurrency(total)}
            </p>
            <p className="sale-summary">
              {t('saleSummary')
                .replace('{products}', String(lines.length))
                .replace('{units}', formatQuantity(lines.reduce((sum, line) => sum + line.quantity, 0)))}
            </p>
          </div>
          <button className="btn" type="button" disabled={busy || lines.length === 0} onClick={() => setPaying(true)}>
            {t('retailSellSetConfirm')}
          </button>
        </div>
      </div>
      {paying ? (
        <RetailPayDialog
          listPaymentMethods={listPaymentMethods}
          total={total}
          busy={busy}
          onClose={() => {
            if (!busy) {
              setPaying(false);
            }
          }}
          onConfirm={chosen => void saveWithPayments(chosen)}
        />
      ) : null}
      {printing ? (
        <RetailPrintDialog busy={busy} onPrint={() => void record(true, payments)} onSkip={() => void record(false, payments)} />
      ) : null}
    </section>
  );
}

function CounterRow({
  line,
  price,
  saleType,
  onQuantity,
  onDelete
}: {
  line: Line;
  price: number;
  saleType: CounterSaleType;
  onQuantity: (quantity: number) => void;
  onDelete: () => void;
}) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(String(line.quantity));

  useEffect(() => {
    setDraft(current => {
      const parsed = parseCounterQuantity(current, saleType);
      return parsed === line.quantity ? current : String(line.quantity);
    });
  }, [line.quantity, saleType]);

  function step(delta: number) {
    const next = Math.round((line.quantity + delta) * 1000) / 1000;
    if (next > 0 && isCounterQuantity(next, saleType)) {
      setDraft(String(next));
      onQuantity(next);
    }
  }

  return (
    <div className="retail-line">
      <span className="retail-code">{line.product.code}</span>
      <span className="retail-name">{line.product.name || line.product.code}</span>
      <div className="retail-stepper">
        <button className="btn btn-secondary" type="button" aria-label={t('decreaseQuantity')} disabled={line.quantity - 1 <= 0} onClick={() => step(-1)}>
          −
        </button>
        <input
          value={draft}
          inputMode={saleType === 'WHOLESALE' ? 'text' : 'numeric'}
          aria-label={t('retailQuantity')}
          onChange={event => {
            const next = sanitizeCounterQuantityInput(event.target.value, saleType);
            setDraft(next);
            if (next.includes('/')) {
              return;
            }
            const parsed = parseCounterQuantity(next, saleType);
            if (parsed !== null) {
              onQuantity(parsed);
            }
          }}
          onBlur={() => {
            const shown = saleType === 'WHOLESALE' ? replaceFractionInput(draft, quantity => String(quantity)) : draft;
            const parsed = parseCounterQuantity(shown, saleType);
            if (parsed !== null) {
              onQuantity(parsed);
            }
            setDraft(String(parsed ?? line.quantity));
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
        <button className="btn btn-secondary" type="button" aria-label={t('increaseQuantity')} onClick={() => step(1)}>
          +
        </button>
      </div>
      <span className="num retail-unit">{formatCurrency(price)}</span>
      <span className="num retail-tot">
        <b>{formatCurrency(lineTotal(price, line.quantity))}</b>
      </span>
      <button type="button" className="retail-delete" aria-label={t('retailDelete')} onClick={onDelete}>
        <Trash2 aria-hidden="true" strokeWidth={1.8} />
      </button>
    </div>
  );
}

function printRetailInvoice(sold: CounterSaleResult, payments: Payment[], heading?: string): void {
  if (!sold.invoice) {
    return;
  }
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.left = '-10000px';
  frame.style.width = '70mm';
  frame.style.height = '200mm';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(
    retailInvoiceDocumentHtml(
      sold.invoice,
      payments.map(payment => ({ name: payment.name, amount: payment.amount })),
      heading
    )
  );
  doc.close();
  void Promise.all([...doc.images].map(image => (image.complete ? Promise.resolve() : new Promise<void>(resolve => {
    image.onload = () => resolve();
    image.onerror = () => resolve();
  })))).then(() => {
    win.focus();
    win.print();
  });
  win.addEventListener('afterprint', () => frame.remove());
}
