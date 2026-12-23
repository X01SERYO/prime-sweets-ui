import { Boxes, Calculator, ChevronDown, ClipboardCheck, ClipboardList, Package, Plus, Receipt, Route, ShoppingBag, ShoppingCart, Store, Truck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  COUNTER_ACCOUNTING_PATH,
  COUNTER_CLOSE_PATH,
  COUNTER_EXPENSES_PATH,
  COUNTER_ROOT_PATH,
  ROUTE_ACCOUNTING_PATH,
  counterGroupOfPath,
  counterTodayPath
} from '@/modules/counter-sales/adapters/ui/counterPaths';
import { businessToday } from '@/modules/sales/domain/deliveryDays';
import { useLocale } from '@/shared/i18n/useLocale';

type Section = 'wholesale' | 'retail' | 'load' | 'purchasing' | 'products';

const SIDE_NAV_QUERY = '(min-width: 48rem)';


const sectionIcons: Record<Section, LucideIcon> = {
  wholesale: Route,
  retail: Store,
  load: Package,
  purchasing: ShoppingCart,
  products: Boxes
};

export function AppShellNav() {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const current = sectionOf(pathname);
  const today = businessToday();
  const counterGroup = counterGroupOfPath(pathname);
  const [expanded, setExpanded] = useState<Partial<Record<Section, boolean>>>({});
  const isOpen = (section: Section) => expanded[section] ?? current === section;
  const toggle = (section: Section) => setExpanded(state => ({ ...state, [section]: !isOpen(section) }));
  const expand = (section: Section) => {
    if (typeof window.matchMedia === 'function' && !window.matchMedia(SIDE_NAV_QUERY).matches) {
      return;
    }
    setExpanded(state => ({ ...state, [section]: true }));
  };
  return (
    <nav className="app-nav" aria-label={t('home')}>
      <div className="app-nav-group">
        <SectionLink
          to="/"
          section="wholesale"
          current={current}
          label={t('wholesaleSection')}
          expanded={isOpen('wholesale')}
          expandLabel={`${t('navExpand')} ${t('wholesaleSection')}`}
          collapseLabel={`${t('navCollapse')} ${t('wholesaleSection')}`}
          onNavigate={() => expand('wholesale')}
          onToggle={() => toggle('wholesale')}
        />
        {isOpen('wholesale') ? (
          <div className="app-nav-sub">
            <Link to="/sales" aria-current={pathname.startsWith('/sales') ? 'page' : undefined}>
              <Plus aria-hidden="true" strokeWidth={1.8} />
              {t('newSale')}
            </Link>
            <Link to={`/delivery-sales?deliveryDate=${today}`} aria-current={pathname.startsWith('/delivery-sales') ? 'page' : undefined}>
              <Truck aria-hidden="true" strokeWidth={1.8} />
              {t('salesOfDay')}
            </Link>
            <Link to={`/load-sheets?deliveryDate=${today}`} aria-current={pathname.startsWith('/load-sheets') ? 'page' : undefined}>
              <ClipboardList aria-hidden="true" strokeWidth={1.8} />
              {t('loadSheet')}
            </Link>
            <Link to={ROUTE_ACCOUNTING_PATH} aria-current={pathname.startsWith(ROUTE_ACCOUNTING_PATH) ? 'page' : undefined}>
              <Calculator aria-hidden="true" strokeWidth={1.8} />
              {t('accountingSection')}
            </Link>
          </div>
        ) : null}
      </div>
      <div className="app-nav-group">
        <SectionLink
          to={counterTodayPath('RETAIL')}
          section="retail"
          current={current}
          label={t('retailSection')}
          expanded={isOpen('retail')}
          expandLabel={`${t('navExpand')} ${t('retailSection')}`}
          collapseLabel={`${t('navCollapse')} ${t('retailSection')}`}
          onNavigate={() => expand('retail')}
          onToggle={() => toggle('retail')}
        />
        {isOpen('retail') ? (
          <div className="app-nav-sub">
            <Link to={counterTodayPath('RETAIL')} aria-current={counterGroup === 'RETAIL' ? 'page' : undefined}>
              <ShoppingBag aria-hidden="true" strokeWidth={1.8} />
              {t('counterRetail')}
            </Link>
            <Link to={counterTodayPath('WHOLESALE')} aria-current={counterGroup === 'WHOLESALE' ? 'page' : undefined}>
              <Package aria-hidden="true" strokeWidth={1.8} />
              {t('counterWholesale')}
            </Link>
            <Link to={COUNTER_EXPENSES_PATH} aria-current={pathname.startsWith(COUNTER_EXPENSES_PATH) ? 'page' : undefined}>
              <Receipt aria-hidden="true" strokeWidth={1.8} />
              {t('expensesSection')}
            </Link>
            <Link to={COUNTER_CLOSE_PATH} aria-current={pathname.startsWith(COUNTER_CLOSE_PATH) ? 'page' : undefined}>
              <ClipboardCheck aria-hidden="true" strokeWidth={1.8} />
              {t('retailHistory')}
            </Link>
            <Link to={COUNTER_ACCOUNTING_PATH} aria-current={pathname.startsWith(COUNTER_ACCOUNTING_PATH) ? 'page' : undefined}>
              <Calculator aria-hidden="true" strokeWidth={1.8} />
              {t('accountingSection')}
            </Link>
          </div>
        ) : null}
      </div>
      <SectionLink to="/purchasing" section="purchasing" current={current} label={t('purchaseSection')} />
      <SectionLink to="/products" section="products" current={current} label={t('products')} />
    </nav>
  );
}

function SectionLink({
  to,
  section,
  current,
  label,
  expanded,
  expandLabel,
  collapseLabel,
  onNavigate,
  onToggle
}: {
  to: string;
  section: Section;
  current: Section;
  label: string;
  expanded?: boolean;
  expandLabel?: string;
  collapseLabel?: string;
  onNavigate?: () => void;
  onToggle?: () => void;
}) {
  const Icon = sectionIcons[section];
  const link = (
    <Link
      to={to}
      data-section={section}
      aria-current={current === section ? 'page' : undefined}
      onClick={onNavigate}
    >
      <Icon aria-hidden="true" strokeWidth={1.8} />
      {label}
    </Link>
  );
  if (expanded === undefined) {
    return link;
  }
  return (
    <div className="app-nav-section" data-section={section} data-current={current === section ? 'page' : undefined}>
      {link}
      <button
        className="app-nav-chevron-btn"
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? collapseLabel : expandLabel}
        onClick={onToggle}
      >
        <ChevronDown className="app-nav-chevron" aria-hidden="true" strokeWidth={2} />
      </button>
    </div>
  );
}

function sectionOf(pathname: string): Section {
  if (pathname.startsWith(COUNTER_ROOT_PATH)) return 'retail';
  if (pathname.startsWith('/purchasing')) return 'purchasing';
  if (pathname.startsWith('/products')) return 'products';
  return 'wholesale';
}
