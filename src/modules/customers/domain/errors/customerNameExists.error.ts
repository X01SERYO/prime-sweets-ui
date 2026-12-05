export class CustomerNameExistsError extends Error {
  readonly code = 'CUSTOMER_NAME_EXISTS';

  constructor() {
    super('CUSTOMER_NAME_EXISTS');
    this.name = 'CustomerNameExistsError';
  }
}
