import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChartSeriesFromTransactions,
  calculateClosingStock,
  calculateGrossSales,
  calculateNetSalesRevenue,
  calculateProductPricingMetrics,
  calculatePurchaseValue,
  calculateReturnsValue,
  computeInventorySummaries,
  computeSalesVolumeAndIncome,
  fromTotalBottles,
  generateProductCode,
  getDaysRemaining,
  getWarrantyStatus,
  hasDuplicateProductSku,
  toTotalBottles,
  validateSaleAgainstStock,
} from './inventory';
import type { ProductSKU, TransactionRecord } from '../../types/logistics';

const SAMPLE_TEST_PRODUCTS: ProductSKU[] = [
  {
    id: 'test-sku-1',
    sku: 'CC-250-PET',
    name: 'Coca-Cola 250ml PET',
    brand: 'Coca-Cola',
    category: 'Sparkling Soft Drinks',
    packSize: '250ml PET',
    bottlesPerCase: 24,
    purchaseCaseRate: 396,
    purchaseLooseRate: 16.5,
    sellingCaseRate: 456,
    sellingLooseRate: 19,
    openingCases: 20,
    openingLoose: 4,
    reorderLevelCases: 10,
    isActive: true,
  },
];

const SAMPLE_TEST_TRANSACTIONS: TransactionRecord[] = [
  {
    id: 'test-tx-1',
    referenceNo: 'SL-01',
    partyName: 'Test Shop',
    date: '2026-11-30',
    timestamp: '10:00 AM',
    type: 'sale',
    items: [
      {
        skuId: 'test-sku-1',
        sku: 'CC-250-PET',
        productName: 'Coca-Cola 250ml PET',
        cases: 5,
        loose: 2,
        caseRate: 456,
        looseRate: 19,
        lineTotal: 2318,
      },
    ],
    totalCases: 5,
    totalLoose: 2,
    subtotal: 2318,
    discount: 0,
    tax: 0,
    totalAmount: 2318,
    status: 'Completed',
    isSampleData: false,
  },
  {
    id: 'test-tx-2',
    referenceNo: 'RT-01',
    partyName: 'Test Shop',
    date: '2026-11-30',
    timestamp: '11:00 AM',
    type: 'return',
    items: [
      {
        skuId: 'test-sku-1',
        sku: 'CC-250-PET',
        productName: 'Coca-Cola 250ml PET',
        cases: 1,
        loose: 0,
        caseRate: 456,
        looseRate: 19,
        lineTotal: 456,
      },
    ],
    totalCases: 1,
    totalLoose: 0,
    subtotal: 456,
    discount: 0,
    tax: 0,
    totalAmount: 456,
    status: 'Completed',
    isSampleData: false,
  },
];

test('bottle and case conversion works accurately', () => {
  assert.equal(toTotalBottles(10, 5, 24), 245);
  const converted = fromTotalBottles(245, 24);
  assert.deepEqual(converted, { cases: 10, loose: 5, totalBottles: 245 });
});

test('closing stock calculation accounts for opening, purchase, sale, return, and damage', () => {
  const result = calculateClosingStock({
    openingCases: 50,
    openingLoose: 12,
    purchasedCases: 20,
    purchasedLoose: 6,
    soldCases: 30,
    soldLoose: 10,
    returnedCases: 2,
    returnedLoose: 4,
    damagedCases: 1,
    damagedLoose: 2,
    bottlesPerCase: 24,
  });

  assert.equal(result.closing.totalBottles, 994);
  assert.equal(result.closing.cases, 41);
  assert.equal(result.closing.loose, 10);
});

test('negative closing stock throws validation error', () => {
  assert.throws(() => {
    calculateClosingStock({
      openingCases: 2,
      openingLoose: 0,
      purchasedCases: 0,
      purchasedLoose: 0,
      soldCases: 3,
      soldLoose: 0,
      returnedCases: 0,
      returnedLoose: 0,
      damagedCases: 0,
      damagedLoose: 0,
      bottlesPerCase: 24,
    });
  }, /Insufficient stock/);
});

test('sales, returns, net revenue, and purchase values remain distinct and accurate', () => {
  const gross = calculateGrossSales(10, 6, 480, 20);
  const returnsVal = calculateReturnsValue(1, 2, 480, 20);
  const net = calculateNetSalesRevenue(gross, returnsVal);
  const purchase = calculatePurchaseValue(12, 0, 410, 17.08);

  assert.equal(gross, 4920);
  assert.equal(returnsVal, 520);
  assert.equal(net, 4400);
  assert.equal(purchase, 4920);
});

test('inventory summaries compute accurately from empty and active product lists', () => {
  assert.deepEqual(computeInventorySummaries([], []), []);

  const summaries = computeInventorySummaries(SAMPLE_TEST_PRODUCTS, SAMPLE_TEST_TRANSACTIONS);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].opening.cases, 20);
  assert.equal(summaries[0].opening.loose, 4);
  assert.equal(summaries[0].sold.cases, 5);
  assert.equal(summaries[0].sold.loose, 2);
  assert.equal(summaries[0].closing.cases, 16);
  assert.equal(summaries[0].closing.loose, 2);
  assert.equal(summaries[0].openingValueINR, 20 * 396 + 4 * 16.5);
  assert.equal(summaries[0].purchaseValueINR, 0);
  assert.equal(summaries[0].grossSalesINR, 2318);
  assert.equal(summaries[0].returnsValueINR, 456);
  assert.equal(summaries[0].netSalesINR, 1862);
  assert.equal(summaries[0].stockValueINR, 16 * 396 + 2 * 16.5);
});

test('validateSaleAgainstStock rejects sales exceeding available stock', () => {
  const ok = validateSaleAgainstStock(50, 2, 0, 24);
  assert.equal(ok.valid, true);
  assert.equal(ok.remainingBottles, 2);

  const fail = validateSaleAgainstStock(50, 2, 5, 24);
  assert.equal(fail.valid, false);
  assert.equal(fail.remainingBottles, -3);
});

test('warranty status classification identifies In Warranty, Expiring Soon, and Expired items', () => {
  assert.equal(getWarrantyStatus('2027-03-15', '2026-11-30'), 'In Warranty');
  assert.equal(getWarrantyStatus('2026-12-15', '2026-11-30'), 'Expiring Soon');
  assert.equal(getWarrantyStatus('2026-11-10', '2026-11-30'), 'Expired');
  assert.equal(getDaysRemaining('2026-11-10', '2026-11-30'), -20);
});

test('computeSalesVolumeAndIncome and chart series handle empty and active transactions accurately', () => {
  const emptySummary = computeSalesVolumeAndIncome([]);
  assert.equal(emptySummary.salesOrderCount, 0);
  assert.equal(emptySummary.netIncome, 0);
  assert.deepEqual(buildChartSeriesFromTransactions([], 'daily'), []);

  const summary = computeSalesVolumeAndIncome(SAMPLE_TEST_TRANSACTIONS);
  assert.equal(summary.salesOrderCount, 1);
  assert.equal(summary.totalCasesSold, 5);
  assert.equal(summary.totalLooseSold, 2);
  assert.equal(summary.grossIncome, 2318);
  assert.equal(summary.returnsAmount, 456);
  assert.equal(summary.netIncome, 1862);

  const chart = buildChartSeriesFromTransactions(SAMPLE_TEST_TRANSACTIONS, 'daily');
  assert.equal(chart.length, 1);
  assert.equal(chart[0].netSales, 1862);
});

test('calculateProductPricingMetrics computes per-bottle rates, margins, and opening valuations', () => {
  const metrics = calculateProductPricingMetrics({
    bottlesPerCase: 24,
    purchaseCaseRate: 396,
    sellingCaseRate: 456,
    openingCases: 10,
    openingLoose: 6,
    mrpPerBottle: 22,
  });

  assert.equal(metrics.purchaseBottleRate, 16.5);
  assert.equal(metrics.sellingBottleRate, 19);
  assert.equal(metrics.profitPerCase, 60);
  assert.equal(metrics.profitPerBottle, 2.5);
  assert.equal(metrics.profitMarginPercent, 13.2);
  assert.equal(metrics.totalStartingBottles, 246);
  assert.equal(metrics.openingStockValue, 4059);
  assert.equal(metrics.potentialSalesValue, 4674);
  assert.equal(metrics.estimatedGrossProfit, 615);
  assert.equal(metrics.mrpMarginPerBottle, 3);
});

test('generateProductCode and hasDuplicateProductSku prevent SKU collisions', () => {
  const first = generateProductCode('Coca-Cola', 'Coca-Cola Zero', '600ml PET', []);
  assert.equal(first, 'CC-ZERO-600ML-PET');

  const second = generateProductCode('Coca-Cola', 'Coca-Cola Zero', '600ml PET', [first]);
  assert.equal(second, 'CC-ZERO-600ML-PET-2');

  assert.equal(hasDuplicateProductSku('cc-250-pet', SAMPLE_TEST_PRODUCTS), true);
  assert.equal(hasDuplicateProductSku('cc-250-pet', SAMPLE_TEST_PRODUCTS, 'test-sku-1'), false);
  assert.equal(hasDuplicateProductSku('CC-999-PET', SAMPLE_TEST_PRODUCTS), false);
});

