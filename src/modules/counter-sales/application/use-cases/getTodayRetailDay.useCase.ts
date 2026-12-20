import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import type { RetailDayModel } from '@/modules/counter-sales/domain/models/retailDay';

export class GetTodayRetailDayUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(): Promise<RetailDayModel> {
    return this.retailDays.getToday();
  }
}
