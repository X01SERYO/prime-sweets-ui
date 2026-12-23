/** `a/b` or `n a/b` → a number with up to 3 decimals. Null when the text is not a valid fraction or the value is 0. */
export function fractionToDecimal(text: string): number | null {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  const mixed = trimmed.match(/^(\d+) (\d+)\/(\d+)$/);
  const simple = trimmed.match(/^(\d+)\/(\d+)$/);
  const parts = mixed ?? simple;
  if (!parts) {
    return null;
  }
  const denominator = Number(parts[mixed ? 3 : 2]);
  if (denominator === 0) {
    return null;
  }
  const numerator = Number(parts[mixed ? 2 : 1]);
  const whole = mixed ? Number(parts[1]) : 0;
  const rounded = Math.round((whole + numerator / denominator) * 1000) / 1000;
  return rounded > 0 ? rounded : null;
}

/** Keeps a decimal, or a fraction while it is being typed, including the space in `1 1/2`. */
export function sanitizeDecimalQuantityInput(value: string): string {
  const cleaned = value.replace(/[^\d.,/ ]/g, '');
  if (cleaned.includes('/')) {
    const text = cleaned.trimStart().replace(/\s+/g, ' ');
    const mixed = text.match(/^(\d+) (\d*)\/(\d*)/);
    if (mixed) {
      return `${mixed[1]} ${mixed[2]}/${mixed[3]}`;
    }
    const simple = text.match(/^(\d*)\/(\d*)/);
    return simple ? `${simple[1]}/${simple[2]}` : text.replace(/[^\d]/g, '');
  }
  const spaced = cleaned.trimStart().replace(/\s+/g, ' ');
  if (/^\d+ \d*$/.test(spaced)) {
    return spaced;
  }
  const compact = spaced.replace(/\s/g, '');
  const separatorAt = compact.search(/[.,]/);
  if (separatorAt < 0) {
    return compact.replace(/\D/g, '');
  }
  const separator = compact[separatorAt];
  const whole = compact.slice(0, separatorAt).replace(/\D/g, '');
  const fraction = (compact.slice(separatorAt + 1).match(/^\d*/)?.[0] ?? '').slice(0, 3);
  return `${whole}${separator}${fraction}`;
}

/** A valid fraction becomes its decimal. Any other text stays as typed. */
export function replaceFractionInput(value: string, format: (quantity: number) => string): string {
  if (!value.includes('/')) {
    return value;
  }
  const parsed = fractionToDecimal(value);
  return parsed === null ? value : format(parsed);
}
