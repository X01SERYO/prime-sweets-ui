export function cashError(opening: number, cashSold: number, expenses: number, saved: number, counted: number): number {
  return opening + cashSold - expenses - saved - counted;
}

export function cashComplete(counted: number | null, saved: number | null, till: number | null): boolean {
  return counted !== null && saved !== null && till !== null && counted >= 0 && saved >= 0 && till >= 0;
}

export function showsCashStatus(lastDate: string): boolean {
  return lastDate >= '2026-12-21';
}
