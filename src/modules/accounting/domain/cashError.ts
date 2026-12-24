export function cashError(opening: number, cashSold: number, expenses: number, saved: number, counted: number): number {
  return counted - (opening + cashSold - expenses - saved);
}

export function derivedTill(counted: number, error: number): number {
  return counted - error;
}

export function cashAvailable(opening: number, counted: number): number {
  return opening + counted;
}

export function cashComplete(counted: number | null, saved: number | null, opening = 0): boolean {
  return (
    counted !== null &&
    saved !== null &&
    counted >= 0 &&
    saved >= 0 &&
    saved <= cashAvailable(opening, counted)
  );
}

export function showsCashStatus(lastDate: string): boolean {
  return lastDate >= '2026-12-21';
}
