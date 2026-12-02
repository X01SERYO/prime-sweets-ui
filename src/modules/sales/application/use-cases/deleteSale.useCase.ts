import type { SaleCommandPort } from '@/modules/sales/application/ports/saleCommand.port';
import { SaleInvalidError } from '@/modules/sales/domain/errors/saleInvalid.error';

export class DeleteSaleUseCase {
  private readonly command: SaleCommandPort;

  constructor(command: SaleCommandPort) {
    this.command = command;
  }

  async execute(saleId: string): Promise<void> {
    const id = saleId.trim();
    if (!id) {
      throw new SaleInvalidError();
    }
    await this.command.remove(id);
  }
}
