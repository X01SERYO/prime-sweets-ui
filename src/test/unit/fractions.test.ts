import assert from 'node:assert/strict';
import { test } from 'vitest';
import { parseCounterQuantity, sanitizeCounterQuantityInput } from '../../modules/counter-sales/domain/quantity.ts';
import { parseQuantity, sanitizeQuantityInput } from '../../modules/sales/domain/quantity.ts';
import { fractionToDecimal, replaceFractionInput, sanitizeDecimalQuantityInput } from '../../shared/domain/fraction.ts';
import { lineTotal } from '../../shared/domain/lineTotal.ts';
import { formatQuantity } from '../../shared/domain/quantity.ts';

test('a fraction becomes a decimal with up to 3 places', () => {
  assert.equal(fractionToDecimal('1/4'), 0.25);
  assert.equal(fractionToDecimal('1/3'), 0.333);
  assert.equal(fractionToDecimal('1 1/2'), 1.5);
  assert.equal(fractionToDecimal('1/0'), null);
  assert.equal(fractionToDecimal('1/'), null);
  assert.equal(fractionToDecimal('0/4'), null);
});

test('quantity fields keep a fraction while it is typed and reject it on Detal', () => {
  assert.equal(sanitizeQuantityInput('1/4'), '1/4');
  assert.equal(sanitizeDecimalQuantityInput('1 1/2'), '1 1/2');
  assert.equal(sanitizeQuantityInput('1 1/2'), '1 1/2');
  assert.equal(sanitizeCounterQuantityInput('1/4', 'WHOLESALE'), '1/4');
  assert.equal(sanitizeCounterQuantityInput('1/4', 'RETAIL'), '14');
  assert.equal(parseQuantity('1/4'), 0.25);
  assert.equal(parseQuantity('1/3'), 0.333);
  assert.equal(parseQuantity('1 1/2'), 1.5);
  assert.equal(parseQuantity('1/0'), null);
  assert.equal(parseQuantity('1/'), null);
  assert.equal(parseCounterQuantity('1/4', 'WHOLESALE'), 0.25);
  assert.equal(parseCounterQuantity('1/4', 'RETAIL'), null);
  assert.equal(replaceFractionInput('1/4', String), '0.25');
  assert.equal(replaceFractionInput('1/', String), '1/');
  assert.equal(formatQuantity(0.333), '0,333');
});

test('a decimal line value follows the same rounding as the API', () => {
  assert.equal(lineTotal(2304.4, 0.5), 1200);
  assert.equal(lineTotal(2212, 0.5), 1200);
  assert.equal(lineTotal(2200, 0.5), 1100);
  assert.equal(lineTotal(2300, 0.5), 1150);
  assert.equal(lineTotal(2300.8, 0.5), 1200);
  assert.equal(lineTotal(2200.4, 0.5), 1200);
  assert.equal(lineTotal(76300, 0.25), 19100);
  assert.equal(lineTotal(1106, 1), 1106);
  assert.equal(lineTotal(1152.2, 3), 3456.6);
});
