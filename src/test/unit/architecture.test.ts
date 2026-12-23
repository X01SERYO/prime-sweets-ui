import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'vitest';
import { CatalogInvalidError } from '../../modules/catalog/domain/errors/catalogInvalid.error.ts';
import { LoginResponseInvalidError } from '../../modules/identity/domain/errors/loginResponseInvalid.error.ts';
import { DeliveryDateOutOfRangeError } from '../../modules/sales/domain/errors/deliveryDateOutOfRange.error.ts';
import { formatCurrency, formatPesosAmount, formatPesosInput, parsePesosInput } from '../../shared/domain/money.ts';

const RETAIL_SALES_IMPORT = ['@/modules/', 'retail-sales'].join('');

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...sourceFiles(full));
      continue;
    }
    if (/\.(ts|tsx)$/.test(full)) {
      files.push(full);
    }
  }
  return files;
}

test('formatCurrency formats Colombian pesos without decimals', () => {
  assert.match(formatCurrency(148500), /148\.500/);
});

test('peso inputs group thousands and keep cents', () => {
  assert.equal(formatPesosInput('50000'), '$ 50.000');
  assert.equal(formatPesosInput('$ 218000'), '$ 218.000');
  assert.equal(formatPesosInput('10,5'), '$ 10,5');
  assert.equal(formatPesosAmount(3100.5), '$ 3.100,5');
  assert.equal(parsePesosInput('$ 50.000'), 50000);
  assert.equal(parsePesosInput('$ 10,50'), 10.5);
  assert.equal(parsePesosInput(''), null);
});

test('domain errors keep a stable code', () => {
  assert.equal(new CatalogInvalidError().code, 'CATALOG_INVALID');
  assert.equal(new LoginResponseInvalidError().code, 'LOGIN_RESPONSE_INVALID');
  assert.equal(new DeliveryDateOutOfRangeError().code, 'DELIVERY_DATE_OUT_OF_RANGE');
});

test('source files do not import the removed retail-sales module', () => {
  const root = path.resolve(process.cwd(), 'src');
  const hits = sourceFiles(root).filter((file) => readFileSync(file, 'utf8').includes(RETAIL_SALES_IMPORT));
  assert.deepEqual(hits, []);
});
