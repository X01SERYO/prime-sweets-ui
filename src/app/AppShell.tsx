import { Boxes, Calculator, ChevronDown, ClipboardCheck, ClipboardList, Package, Plus, Route, ShoppingBag, ShoppingCart, Store, Truck, type LucideIcon } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { COUNTER_CLOSE_PATH, COUNTER_ROOT_PATH, counterGroupOfPath, counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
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
  const onSectionClick = (section: Section) => (event: MouseEvent) => {
    if (!window.matchMedia(SIDE_NAV_QUERY).matches) {
      return;
    }
    if (isOpen(section)) {
      event.preventDefault();
    }
    toggle(section);
  };
  return (
    <nav className="app-nav" aria-label={t('home')}>
      <div className="app-nav-group">
        <SectionLink to="/" section="wholesale" current={current} label={t('wholesaleSection')} expanded={isOpen('wholesale')} onClick={onSectionClick('wholesale')} />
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
          </div>
        ) : null}
      </div>
      <div className="app-nav-group">
        <SectionLink to={counterTodayPath('RETAIL')} section="retail" current={current} label={t('retailSection')} expanded={isOpen('retail')} onClick={onSectionClick('retail')} />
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
            <Link to={COUNTER_CLOSE_PATH} aria-current={pathname.startsWith(COUNTER_CLOSE_PATH) ? 'page' : undefined}>
              <ClipboardCheck aria-hidden="true" strokeWidth={1.8} />
              {t('retailHistory')}
            </Link>
          </div>
        ) : null}
      </div>
      <SectionLink to="/purchasing" section="purchasing" current={current} label={t('purchaseSection')} />
      <SectionLink to="/products" section="products" current={current} label={t('products')} />
      <span className="app-nav-disabled" aria-disabled="true" title={t('accountingUnavailable')}>
        <Calculator aria-hidden="true" strokeWidth={1.8} />
        {t('accountingSection')}
      </span>
    </nav>
  );
}

function SectionLink({
  to,
  section,
  current,
  label,
  expanded,
  onClick
}: {
  to: string;
  section: Section;
  current: Section;
  label: string;
  expanded?: boolean;
  onClick?: (event: MouseEvent) => void;
}) {
  const Icon = sectionIcons[section];
  return (
    <Link
      to={to}
      data-section={section}
      aria-current={current === section ? 'page' : undefined}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <Icon aria-hidden="true" strokeWidth={1.8} />
      {label}
      {expanded === undefined ? null : <ChevronDown className="app-nav-chevron" aria-hidden="true" strokeWidth={2} />}
    </Link>
  );
}

function sectionOf(pathname: string): Section {
  if (pathname.startsWith(COUNTER_ROOT_PATH)) return 'retail';
  if (pathname.startsWith('/purchasing')) return 'purchasing';
  if (pathname.startsWith('/products')) return 'products';
  return 'wholesale';
}
