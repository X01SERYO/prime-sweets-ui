/** This file works in cents: 1 peso = 100 cents. */
const CENTS_PER_PESO = 100;
/** 100 pesos = 10_000 cents. A decimal line rounds up to this step. */
const HUNDRED_PESOS = 100 * CENTS_PER_PESO;
/** 50 pesos = 5_000 cents. A value that ends in 50 pesos is left as it is. */
const FIFTY_PESOS = 50 * CENTS_PER_PESO;

function toThousandths(quantity: number): number {
  return Math.round(quantity * 1000);
}

function exactLineCents(unitPrice: number, quantity: number): number {
  return Math.round((Math.round(unitPrice * CENTS_PER_PESO) * toThousandths(quantity)) / 1000);
}

/** Same rule as the API: a decimal quantity goes up to the next hundred pesos unless it ends in 00 or 50. */
export function lineTotal(unitPrice: number, quantity: number): number {
  const exact = exactLineCents(unitPrice, quantity);
  if (toThousandths(quantity) % 1000 === 0 || exact % FIFTY_PESOS === 0) {
    return exact / CENTS_PER_PESO;
  }
  return (Math.ceil(exact / HUNDRED_PESOS) * HUNDRED_PESOS) / CENTS_PER_PESO;
}
