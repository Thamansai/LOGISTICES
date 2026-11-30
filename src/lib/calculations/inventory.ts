import type {
  ProductSKU,
  SKUStockSummary,
  StockBreakdown,
  TransactionRecord,
} from '../../types/logistics';

export function assertNonNegativeInteger(value: number, label: string): number {
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer (received ${value}).`);
  }
  return value;
}

export function toTotalBottles(
  cases: number,
  looseBottles: number,
  bottlesPerCase: number,
): number {
  assertNonNegativeInteger(cases, 'Cases');
  assertNonNegativeInteger(looseBottles, 'Loose bottles');
  if (!Number.isInteger(bottlesPerCase) || bottlesPerCase <= 0) {
    throw new Error(`Bottles per case must be a positive integer (received ${bottlesPerCase}).`);
  }
  return cases * bottlesPerCase + looseBottles;
}

export function fromTotalBottles(
  totalBottles: number,
  bottlesPerCase: number,
): StockBreakdown {
  if (!Number.isInteger(bottlesPerCase) || bottlesPerCase <= 0) {
    throw new Error(`Bottles per case must be a positive integer (received ${bottlesPerCase}).`);
  }
  if (!Number.isInteger(totalBottles) || totalBottles < 0) {
    throw new Error(`Stock cannot become negative (computed ${totalBottles} bottles).`);
  }
  return {
    cases: Math.floor(totalBottles / bottlesPerCase),
    loose: totalBottles % bottlesPerCase,
    totalBottles,
  };
}

export interface StockMovementInputs {
  openingCases: number;
  openingLoose: number;
  purchasedCases: number;
  purchasedLoose: number;
  soldCases: number;
  soldLoose: number;
  returnedCases: number;
  returnedLoose: number;
  damagedCases: number;
  damagedLoose: number;
  bottlesPerCase: number;
}

export function calculateClosingStock(input: StockMovementInputs): {
  opening: StockBreakdown;
  purchased: StockBreakdown;
  sold: StockBreakdown;
  returned: StockBreakdown;
  damaged: StockBreakdown;
  closing: StockBreakdown;
} {
  const bpc = input.bottlesPerCase;
  const openingTotal = toTotalBottles(input.openingCases, input.openingLoose, bpc);
  const purchasedTotal = toTotalBottles(input.purchasedCases, input.purchasedLoose, bpc);
  const soldTotal = toTotalBottles(input.soldCases, input.soldLoose, bpc);
  const returnedTotal = toTotalBottles(input.returnedCases, input.returnedLoose, bpc);
  const damagedTotal = toTotalBottles(input.damagedCases, input.damagedLoose, bpc);

  const closingTotal =
    openingTotal + purchasedTotal - soldTotal + returnedTotal - damagedTotal;

  if (closingTotal < 0) {
    throw new Error(
      `Insufficient stock: closing stock would be ${closingTotal} bottles.`,
    );
  }

  return {
    opening: fromTotalBottles(openingTotal, bpc),
    purchased: fromTotalBottles(purchasedTotal, bpc),
    sold: fromTotalBottles(soldTotal, bpc),
    returned: fromTotalBottles(returnedTotal, bpc),
    damaged: fromTotalBottles(damagedTotal, bpc),
    closing: fromTotalBottles(closingTotal, bpc),
  };
}

export function calculateGrossSales(
  soldCases: number,
  soldLoose: number,
  sellingCaseRate: number,
  sellingLooseRate: number,
): number {
  assertNonNegativeInteger(soldCases, 'Sold cases');
  assertNonNegativeInteger(soldLoose, 'Sold loose bottles');
  return Math.round((soldCases * sellingCaseRate + soldLoose * sellingLooseRate) * 100) / 100;
}

export function calculateReturnsValue(
  returnedCases: number,
  returnedLoose: number,
  sellingCaseRate: number,
  sellingLooseRate: number,
): number {
  assertNonNegativeInteger(returnedCases, 'Returned cases');
  assertNonNegativeInteger(returnedLoose, 'Returned loose bottles');
  return (
    Math.round((returnedCases * sellingCaseRate + returnedLoose * sellingLooseRate) * 100) /
    100
  );
}

export function calculateNetSalesRevenue(
  grossSales: number,
  returnsValue: number,
): number {
  return Math.round((grossSales - returnsValue) * 100) / 100;
}

export function calculatePurchaseValue(
  purchasedCases: number,
  purchasedLoose: number,
  purchaseCaseRate: number,
  purchaseLooseRate: number,
): number {
  assertNonNegativeInteger(purchasedCases, 'Purchased cases');
  assertNonNegativeInteger(purchasedLoose, 'Purchased loose bottles');
  return (
    Math.round(
      (purchasedCases * purchaseCaseRate + purchasedLoose * purchaseLooseRate) * 100,
    ) / 100
  );
}

export function computeInventorySummaries(
  products: ProductSKU[],
  transactions: TransactionRecord[],
): SKUStockSummary[] {
  const movementMap = new Map<
    string,
    {
      purchasedBottles: number;
      soldBottles: number;
      returnedBottles: number;
      damagedBottles: number;
      purchaseValueINR: number;
      grossSalesINR: number;
      returnsValueINR: number;
    }
  >();

  const productById = new Map<string, ProductSKU>();
  for (const p of products) {
    productById.set(p.id, p);
    movementMap.set(p.id, {
      purchasedBottles: 0,
      soldBottles: 0,
      returnedBottles: 0,
      damagedBottles: 0,
      purchaseValueINR: 0,
      grossSalesINR: 0,
      returnsValueINR: 0,
    });
  }

  for (const tx of transactions) {
    for (const item of tx.items) {
      const product = productById.get(item.skuId);
      const bucket = movementMap.get(item.skuId);
      if (!product || !bucket) continue;

      const bottles = item.cases * product.bottlesPerCase + item.loose;
      if (tx.type === 'purchase') {
        bucket.purchasedBottles += bottles;
        bucket.purchaseValueINR +=
          item.lineTotal > 0
            ? item.lineTotal
            : item.cases * product.purchaseCaseRate + item.loose * product.purchaseLooseRate;
      } else if (tx.type === 'sale') {
        bucket.soldBottles += bottles;
        bucket.grossSalesINR +=
          item.lineTotal > 0
            ? item.lineTotal
            : item.cases * product.sellingCaseRate + item.loose * product.sellingLooseRate;
      } else if (tx.type === 'return') {
        bucket.returnedBottles += bottles;
        bucket.returnsValueINR +=
          item.lineTotal > 0
            ? item.lineTotal
            : item.cases * product.sellingCaseRate + item.loose * product.sellingLooseRate;
      } else if (tx.type === 'damage') {
        bucket.damagedBottles += bottles;
      } else if (tx.type === 'adjustment') {
        // Positive adjustment adds stock via purchased bucket; negative reduces via damaged bucket
        if (bottles >= 0) {
          bucket.purchasedBottles += bottles;
        } else {
          bucket.damagedBottles += Math.abs(bottles);
        }
      }
    }
  }

  return products.map((product) => {
    const bpc = product.bottlesPerCase;
    const moves = movementMap.get(product.id)!;

    const openingTotal = toTotalBottles(product.openingCases, product.openingLoose, bpc);
    const opening = fromTotalBottles(openingTotal, bpc);
    const closingRaw =
      openingTotal +
      moves.purchasedBottles -
      moves.soldBottles +
      moves.returnedBottles -
      moves.damagedBottles;
    const safeClosingTotal = Math.max(0, closingRaw);

    const closing = fromTotalBottles(safeClosingTotal, bpc);
    const openingValueINR =
      Math.round(
        (opening.cases * product.purchaseCaseRate +
          opening.loose * product.purchaseLooseRate) *
          100,
      ) / 100;
    const purchaseValueINR = Math.round(moves.purchaseValueINR * 100) / 100;
    const grossSalesINR = Math.round(moves.grossSalesINR * 100) / 100;
    const returnsValueINR = Math.round(moves.returnsValueINR * 100) / 100;
    const netSalesINR = Math.round((grossSalesINR - returnsValueINR) * 100) / 100;
    const stockValueINR =
      Math.round(
        (closing.cases * product.purchaseCaseRate +
          closing.loose * product.purchaseLooseRate) *
          100,
      ) / 100;

    let status: SKUStockSummary['status'] = 'In Stock';
    if (closing.totalBottles === 0) {
      status = 'Out of Stock';
    } else if (closing.cases < product.reorderLevelCases) {
      status = 'Low Stock';
    }

    return {
      product,
      opening,
      purchased: fromTotalBottles(moves.purchasedBottles, bpc),
      sold: fromTotalBottles(moves.soldBottles, bpc),
      returned: fromTotalBottles(moves.returnedBottles, bpc),
      damaged: fromTotalBottles(moves.damagedBottles, bpc),
      closing,
      openingValueINR,
      purchaseValueINR,
      grossSalesINR,
      returnsValueINR,
      netSalesINR,
      stockValueINR,
      status,
    };
  });
}

export function validateSaleAgainstStock(
  currentClosingBottles: number,
  requestedCases: number,
  requestedLoose: number,
  bottlesPerCase: number,
): { valid: boolean; requestedBottles: number; remainingBottles: number } {
  const requestedBottles = toTotalBottles(requestedCases, requestedLoose, bottlesPerCase);
  const remainingBottles = currentClosingBottles - requestedBottles;
  return {
    valid: remainingBottles >= 0,
    requestedBottles,
    remainingBottles,
  };
}

export function getDaysRemaining(
  expiryDateIso: string,
  referenceDateIso = '2026-11-30',
): number {
  const exp = new Date(`${expiryDateIso}T00:00:00Z`).getTime();
  const ref = new Date(`${referenceDateIso}T00:00:00Z`).getTime();
  if (Number.isNaN(exp) || Number.isNaN(ref)) return 0;
  return Math.round((exp - ref) / (1000 * 60 * 60 * 24));
}

export function getWarrantyStatus(
  expiryDateIso: string,
  referenceDateIso = '2026-11-30',
): 'In Warranty' | 'Expiring Soon' | 'Expired' {
  const days = getDaysRemaining(expiryDateIso, referenceDateIso);
  if (days < 0) return 'Expired';
  if (days <= 30) return 'Expiring Soon';
  return 'In Warranty';
}

export function computeSalesVolumeAndIncome(transactions: TransactionRecord[]) {
  let totalCasesSold = 0;
  let totalLooseSold = 0;
  let grossIncome = 0;
  let returnsAmount = 0;
  let purchaseCost = 0;
  let salesOrderCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'sale') {
      totalCasesSold += tx.totalCases;
      totalLooseSold += tx.totalLoose;
      grossIncome += tx.totalAmount;
      salesOrderCount += 1;
    } else if (tx.type === 'return') {
      returnsAmount += tx.totalAmount;
    } else if (tx.type === 'purchase') {
      purchaseCost += tx.totalAmount;
    }
  }

  const netIncome = calculateNetSalesRevenue(grossIncome, returnsAmount);

  return {
    totalCasesSold,
    totalLooseSold,
    grossIncome,
    returnsAmount,
    netIncome,
    purchaseCost,
    salesOrderCount,
  };
}

export function buildChartSeriesFromTransactions(
  transactions: TransactionRecord[],
  granularity: 'daily' | 'weekly' | 'monthly',
): {
  label: string;
  currentRevenue: number;
  previousRevenue: number;
  purchaseValue: number;
  grossSales: number;
  returnsValue: number;
  netSales: number;
}[] {
  if (transactions.length === 0) return [];

  const buckets = new Map<
    string,
    {
      sortKey: string;
      label: string;
      purchaseValue: number;
      grossSales: number;
      returnsValue: number;
    }
  >();

  for (const tx of transactions) {
    const parsed = new Date(`${tx.date}T00:00:00Z`);
    const valid = !Number.isNaN(parsed.getTime());

    let sortKey = tx.date;
    let label = tx.date;

    if (valid) {
      if (granularity === 'daily') {
        sortKey = tx.date;
        label = parsed.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          timeZone: 'UTC',
        });
      } else if (granularity === 'weekly') {
        const day = parsed.getUTCDay();
        const diff = (day === 0 ? -6 : 1) - day;
        const weekStart = new Date(parsed);
        weekStart.setUTCDate(parsed.getUTCDate() + diff);
        sortKey = weekStart.toISOString().slice(0, 10);
        label = `Wk ${weekStart.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          timeZone: 'UTC',
        })}`;
      } else {
        sortKey = tx.date.slice(0, 7);
        label = parsed.toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        });
      }
    }

    const bucket = buckets.get(sortKey) ?? {
      sortKey,
      label,
      purchaseValue: 0,
      grossSales: 0,
      returnsValue: 0,
    };

    if (tx.type === 'purchase') bucket.purchaseValue += tx.totalAmount;
    if (tx.type === 'sale') bucket.grossSales += tx.totalAmount;
    if (tx.type === 'return') bucket.returnsValue += tx.totalAmount;

    buckets.set(sortKey, bucket);
  }

  const ordered = Array.from(buckets.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  );

  return ordered.map((pt, idx) => {
    const netSales = Math.max(0, pt.grossSales - pt.returnsValue);
    const prev = idx > 0 ? Math.max(0, ordered[idx - 1].grossSales - ordered[idx - 1].returnsValue) : 0;
    return {
      label: pt.label,
      currentRevenue: netSales,
      previousRevenue: prev,
      purchaseValue: pt.purchaseValue,
      grossSales: pt.grossSales,
      returnsValue: pt.returnsValue,
      netSales,
    };
  });
}

export interface ProductPricingMetrics {
  purchaseBottleRate: number;
  sellingBottleRate: number;
  profitPerCase: number;
  profitPerBottle: number;
  profitMarginPercent: number;
  markupPercent: number;
  totalStartingBottles: number;
  openingStockValue: number;
  potentialSalesValue: number;
  estimatedGrossProfit: number;
  mrpMarginPerBottle: number | null;
}

export function calculateProductPricingMetrics(input: {
  bottlesPerCase: number;
  purchaseCaseRate: number;
  sellingCaseRate: number;
  openingCases: number;
  openingLoose: number;
  mrpPerBottle?: number;
}): ProductPricingMetrics {
  const bpc = Number.isFinite(input.bottlesPerCase) && input.bottlesPerCase > 0 ? Math.floor(input.bottlesPerCase) : 1;
  const buyCase = Number.isFinite(input.purchaseCaseRate) && input.purchaseCaseRate > 0 ? input.purchaseCaseRate : 0;
  const sellCase = Number.isFinite(input.sellingCaseRate) && input.sellingCaseRate > 0 ? input.sellingCaseRate : 0;
  const openCases = Number.isFinite(input.openingCases) && input.openingCases > 0 ? Math.floor(input.openingCases) : 0;
  const openLoose = Number.isFinite(input.openingLoose) && input.openingLoose > 0 ? Math.floor(input.openingLoose) : 0;

  const purchaseBottleRate = Math.round((buyCase / bpc) * 100) / 100;
  const sellingBottleRate = Math.round((sellCase / bpc) * 100) / 100;
  const profitPerCase = Math.round((sellCase - buyCase) * 100) / 100;
  const profitPerBottle = Math.round((sellingBottleRate - purchaseBottleRate) * 100) / 100;
  const profitMarginPercent =
    sellCase > 0 ? Math.round(((sellCase - buyCase) / sellCase) * 1000) / 10 : 0;
  const markupPercent =
    buyCase > 0 ? Math.round(((sellCase - buyCase) / buyCase) * 1000) / 10 : 0;

  const totalStartingBottles = openCases * bpc + openLoose;
  const openingStockValue =
    Math.round((openCases * buyCase + openLoose * purchaseBottleRate) * 100) / 100;
  const potentialSalesValue =
    Math.round((openCases * sellCase + openLoose * sellingBottleRate) * 100) / 100;
  const estimatedGrossProfit =
    Math.round((potentialSalesValue - openingStockValue) * 100) / 100;

  const mrpMarginPerBottle =
    input.mrpPerBottle && Number.isFinite(input.mrpPerBottle) && input.mrpPerBottle > 0
      ? Math.round((input.mrpPerBottle - sellingBottleRate) * 100) / 100
      : null;

  return {
    purchaseBottleRate,
    sellingBottleRate,
    profitPerCase,
    profitPerBottle,
    profitMarginPercent,
    markupPercent,
    totalStartingBottles,
    openingStockValue,
    potentialSalesValue,
    estimatedGrossProfit,
    mrpMarginPerBottle,
  };
}

export function hasDuplicateProductSku(
  sku: string,
  existingProducts: Pick<ProductSKU, 'id' | 'sku'>[],
  ignoreProductId?: string,
): boolean {
  const norm = sku.trim().toUpperCase();
  if (!norm) return false;
  return existingProducts.some(
    (p) => p.id !== ignoreProductId && p.sku.trim().toUpperCase() === norm,
  );
}

export function generateProductCode(
  brand: string,
  name: string,
  packSize: string,
  existingSkus: string[],
): string {
  const existingSet = new Set(existingSkus.map((s) => s.trim().toUpperCase()));

  const brandWords = brand
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const brandCode =
    brandWords.length >= 2
      ? brandWords.map((w) => w[0]).join('').slice(0, 3)
      : (brandWords[0] ?? 'PRD').slice(0, 3);

  const nameClean = name.trim().toUpperCase();
  const volMatch = `${nameClean} ${packSize.toUpperCase()}`.match(/(\d+(?:\.\d+)?)\s*(ML|L)\b/);
  const volPart = volMatch
    ? `${volMatch[1].replace('.', '')}${volMatch[2]}`
    : '';

  const packUpper = `${nameClean} ${packSize.toUpperCase()}`;
  const packType = packUpper.includes('CAN')
    ? 'CAN'
    : packUpper.includes('GLASS') || packUpper.includes('RGB')
      ? 'RGB'
      : packUpper.includes('TETRA')
        ? 'TET'
        : packUpper.includes('PET')
          ? 'PET'
          : '';

  const nameToken = nameClean
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !brandWords.includes(w) && !/^\d+(ML|L)?$/.test(w))
    .slice(0, 1)
    .join('')
    .slice(0, 4);

  const parts = [brandCode, nameToken, volPart, packType].filter(Boolean);
  let base = parts.join('-').replace(/-+/g, '-');
  if (base.length < 3) {
    base = `PRD-${String(existingSet.size + 1).padStart(3, '0')}`;
  }
  base = base.slice(0, 18);

  if (!existingSet.has(base)) return base;

  let counter = 2;
  while (existingSet.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}


