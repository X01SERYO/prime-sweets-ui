export function formatQuantity(value: number, decimals = 2): string {
  const factor = 10 ** decimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return rounded.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
}
