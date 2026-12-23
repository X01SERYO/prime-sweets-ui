export const EXPENSE_INVOICE_NAMES = [
  'LUZ OMAIRA ARIAS GOMEZ',
  'WILBER ORLANDO SILVA ORTIZ',
  'CONSUMIDOR FINAL'
] as const;

export type ExpenseInvoiceName = (typeof EXPENSE_INVOICE_NAMES)[number];

export function isExpenseInvoiceName(value: string): value is ExpenseInvoiceName {
  return (EXPENSE_INVOICE_NAMES as readonly string[]).includes(value);
}
