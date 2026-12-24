export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(amount);
}

export function formatSignedCurrency(amount: number): string {
  const body = formatCurrency(Math.abs(amount));
  if (amount > 0) return `+${body}`;
  if (amount < 0) return `-${body}`;
  return body;
}

export function formatPesosAmount(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '';
  }
  const negative = amount < 0;
  const [whole, fraction = '00'] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cents = fraction === '00' ? '' : `,${fraction.replace(/0$/, '')}`;
  return `${negative ? '-' : ''}$ ${grouped}${cents}`;
}

export function formatPesosInput(raw: string): string {
  const cleaned = raw.replace(/[^\d,]/g, '');
  if (cleaned === '') {
    return '';
  }
  const comma = cleaned.indexOf(',');
  const wholeRaw = (comma === -1 ? cleaned : cleaned.slice(0, comma)).replace(/^0+(?=\d)/, '');
  const cents = comma === -1 ? null : cleaned.slice(comma + 1).replace(/\D/g, '').slice(0, 2);
  const grouped = (wholeRaw || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return cents === null ? `$ ${grouped}` : `$ ${grouped},${cents}`;
}

export function parsePesosInput(raw: string): number | null {
  const text = raw.replace(/\$/g, '').replace(/\s/g, '');
  if (text === '' || text === ',') {
    return null;
  }
  const normalized = text.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
