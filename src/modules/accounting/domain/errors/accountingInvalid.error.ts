export class AccountingInvalidError extends Error {
  readonly code: string;

  constructor(code = 'ACCOUNTING_INVALID') {
    super(code);
    this.name = 'AccountingInvalidError';
    this.code = code;
  }
}
