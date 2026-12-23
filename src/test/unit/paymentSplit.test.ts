import assert from 'node:assert/strict';
import { test } from 'vitest';
import { canCharge, fillMissing, fromCents, missing, paid, single, toCents, toPayload } from '@/modules/counter-sales/domain/paymentSplit';

test('payment split charges one method or an exact split in cents', () => {
  const one = single(10000, 'cash');
  assert.equal(canCharge(10000, one), true);
  assert.deepEqual(toPayload(one), [{ paymentMethodId: 'cash', amount: 10000 }]);

  const split = [
    { paymentMethodId: 'cash', amountCents: toCents(6000) },
    { paymentMethodId: 'nequi', amountCents: toCents(4000) }
  ];
  assert.equal(canCharge(10000, split), true);
  assert.equal(paid(split), 1_000_000);
  assert.equal(missing(10000, split), 0);

  const short = [
    { paymentMethodId: 'cash', amountCents: toCents(6000) },
    { paymentMethodId: 'nequi', amountCents: toCents(3999.99) }
  ];
  assert.equal(canCharge(10000, short), false);
  assert.equal(missing(10000, short), 1);

  const over = [
    { paymentMethodId: 'cash', amountCents: toCents(6000) },
    { paymentMethodId: 'nequi', amountCents: toCents(4000.01) }
  ];
  assert.equal(canCharge(10000, over), false);

  const repeated = [
    { paymentMethodId: 'cash', amountCents: toCents(5000) },
    { paymentMethodId: 'cash', amountCents: toCents(5000) }
  ];
  assert.equal(canCharge(10000, repeated), false);

  const cents = [
    { paymentMethodId: 'cash', amountCents: toCents(0.1) },
    { paymentMethodId: 'nequi', amountCents: toCents(0.2) }
  ];
  assert.equal(canCharge(0.3, cents), true);
  assert.equal(fromCents(paid(cents)), 0.3);

  const filled = fillMissing(10000, [
    { paymentMethodId: 'cash', amountCents: toCents(6000) },
    { paymentMethodId: 'nequi', amountCents: 0 }
  ], 1);
  assert.equal(filled[1].amountCents, toCents(4000));
  assert.equal(canCharge(10000, filled), true);
});
