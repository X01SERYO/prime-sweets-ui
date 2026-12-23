export type MethodTotal = {
  code: string;
  name: string;
  total: number;
};

export type RouteAccountingDay = {
  date: string;
  sold: number;
  profit: number;
};

export type RouteAccounting = {
  from: string;
  to: string;
  totals: { sold: number; profit: number };
  days: RouteAccountingDay[];
};

export type CashStatus = 'NOT_TRACKED' | 'BLOCKED' | 'PENDING' | 'RECORDED';

export type ClosingCash = {
  openingBalance: number;
  countedCash: number;
  savedCash: number;
  difference: number;
  balance: number;
};

export type AccountingExpense = {
  id: string;
  date: string;
  amount: number;
  invoiceName: string;
  supplier: string;
  reportedToDian: boolean;
  countsInTill: boolean;
};

export type AccountingClosingDay = {
  date: string;
  sold: number;
  profit: number;
  byMethod: MethodTotal[];
  expensesTotal: number;
};

export type AccountingClosing = {
  id: string;
  firstDate: string;
  lastDate: string;
  closedAt: string;
  closedByName: string | null;
  sold: number;
  profit: number;
  byMethod: MethodTotal[];
  days: AccountingClosingDay[];
  expenses: AccountingExpense[];
  expensesTotal: number;
  cashStatus: CashStatus;
  cashEditable: boolean;
  suggestedOpening: number | null;
  tillBalance: number | null;
  cash: ClosingCash | null;
};

export type CounterAccounting = {
  from: string;
  to: string;
  totals: { sold: number; profit: number; expenses: number; byMethod: MethodTotal[] };
  closings: AccountingClosing[];
  cashToRecord: AccountingClosing | null;
};

export type CashDraft = {
  openingBalance: number;
  countedCash: number;
  savedCash: number;
  tillBalance?: number;
};

export type TillDraft = {
  tillBalance: number;
};
