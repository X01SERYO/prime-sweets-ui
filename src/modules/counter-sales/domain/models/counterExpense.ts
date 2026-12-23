export type CounterExpense = {
  id: string;
  date: string;
  amount: number;
  invoiceName: string;
  supplierId: string;
  supplier: string;
  reportedToDian: boolean;
  countsInTill: boolean;
  editable: boolean;
};

export type CounterExpenseDraft = {
  date: string;
  amount: number;
  invoiceName: string;
  supplierId: string;
  reportedToDian: boolean;
  countsInTill: boolean;
};

export type CounterExpenseFilter = {
  invoiceName?: string;
  supplierId?: string;
  reportedToDian?: boolean;
  countsInTill?: boolean;
};

export type CounterExpenseList = {
  items: CounterExpense[];
  total: number;
};
