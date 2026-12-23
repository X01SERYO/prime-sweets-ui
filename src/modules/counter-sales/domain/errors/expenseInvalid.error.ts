export class ExpenseInvalidError extends Error {
  readonly code: string;

  constructor(code = 'EXPENSE_INVALID') {
    super(code);
    this.name = 'ExpenseInvalidError';
    this.code = code;
  }
}
