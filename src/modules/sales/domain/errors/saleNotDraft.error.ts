export class SaleNotDraftError extends Error {
  readonly code = 'SALE_NOT_DRAFT';

  constructor() {
    super('SALE_NOT_DRAFT');
    this.name = 'SaleNotDraftError';
  }
}
