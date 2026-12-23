export function currentMonthRange(today: string): { from: string; to: string } {
  return { from: `${today.slice(0, 8)}01`, to: today };
}

export function isInvertedRange(from: string, to: string): boolean {
  return from > to;
}

export function methodTotal(methods: { code: string; total: number }[], code: string): number {
  return methods.find(method => method.code === code)?.total ?? 0;
}
