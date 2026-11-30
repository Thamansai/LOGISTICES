import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { createExcelTemplateBuffer, parseExcelWorkbook } from './importExcel';

function makeWorkbookBuffer(sheets: Record<string, Record<string, unknown>[]>): Uint8Array {
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
}

test('parses generated template workbook across Products, Sales & Purchases, and Warranties', () => {
  const templateBytes = createExcelTemplateBuffer();
  const result = parseExcelWorkbook(templateBytes);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.products.length, 1);
  assert.equal(result.products[0].sku, 'CC-250-PET');
  assert.equal(result.products[0].openingCases, 25);
  assert.equal(result.products[0].openingLoose, 6);
  assert.equal(result.products[0].sellingCaseRate, 460);

  assert.equal(result.transactions.length, 1);
  assert.equal(result.transactions[0].type, 'sale');
  assert.equal(result.transactions[0].totalCases, 5);
  assert.equal(result.transactions[0].totalAmount, 2300);

  assert.equal(result.warranties.length, 1);
  assert.equal(result.warranties[0].serialOrBatchNo, 'BATCH-2026-01');
  assert.equal(result.warranties[0].casesCovered, 20);
});

test('parses custom single-sheet product table with alternate column names and skips Total rows', () => {
  const buffer = makeWorkbookBuffer({
    Sheet1: [
      {
        'Item Code': 'SP-750',
        'Item Name': 'Sprite 750ml Bottle',
        Cases: 14,
        'Cost Price': '₹420',
        'Sale Price': '₹490',
      },
      {
        'Item Code': 'Total',
        'Item Name': '',
        Cases: 14,
        'Cost Price': '',
        'Sale Price': '',
      },
    ],
  });

  const result = parseExcelWorkbook(buffer);
  assert.equal(result.products.length, 1);
  assert.equal(result.products[0].sku, 'SP-750');
  assert.equal(result.products[0].name, 'Sprite 750ml Bottle');
  assert.equal(result.products[0].openingCases, 14);
  assert.equal(result.products[0].purchaseCaseRate, 420);
  assert.equal(result.products[0].sellingCaseRate, 490);
});

test('warns cleanly when workbook has unrecognized empty columns', () => {
  const buffer = makeWorkbookBuffer({
    Notes: [{ ColumnA: 'Hello', ColumnB: 'World' }],
  });

  const result = parseExcelWorkbook(buffer);
  assert.equal(result.products.length, 0);
  assert.equal(result.transactions.length, 0);
  assert.equal(result.warranties.length, 0);
  assert.equal(result.warnings.length, 1);
});

test('parses single-sheet ledger columns including Case Rate, Open/New/Sold/Close Loose, Damage Cases, and Net Sales', () => {
  const buffer = makeWorkbookBuffer({
    'Stock Ledger': [
      {
        Product: 'Coca-Cola 250ml',
        'CASE RATE': 400,
        'OPEN CASE': 10,
        'OPEN LOOSE': 4,
        'NEW LOOSE': 6,
        'SOLD LOOSE': 5,
        RATE: 20,
        'DAMGE CASES': 1,
        'CLOSE LOOSE': 5,
        'OPENING VALUE': 4066.67,
        'PURCHASE VALUE': 100,
        NETSALES: 100,
        'CLOSING STOCK VALUE': 3683.33,
      },
    ],
  });

  const result = parseExcelWorkbook(buffer);
  assert.equal(result.products.length, 1);
  assert.equal(result.products[0].purchaseCaseRate, 400);
  assert.equal(result.products[0].sellingLooseRate, 20);
  assert.equal(result.products[0].sellingCaseRate, 480);
  assert.equal(result.products[0].openingCases, 10);
  assert.equal(result.products[0].openingLoose, 4);
  assert.equal(result.transactions.length, 3);
  assert.equal(result.transactions[0].type, 'purchase');
  assert.equal(result.transactions[0].totalLoose, 6);
  assert.equal(result.transactions[0].totalAmount, 100);
  assert.equal(result.transactions[1].type, 'sale');
  assert.equal(result.transactions[1].totalLoose, 5);
  assert.equal(result.transactions[1].totalAmount, 100);
  assert.equal(result.transactions[2].type, 'damage');
  assert.equal(result.transactions[2].totalCases, 1);
});
