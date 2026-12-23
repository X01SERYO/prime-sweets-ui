import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import type { RetailDayModel } from '@/modules/counter-sales/domain/models/retailDay';

export class GetTodayRetailDayUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(date?: string): Promise<RetailDayModel> {
    return date ? this.retailDays.getDay(date) : this.retailDays.getToday();
  }
}
