import * as XLSX from 'xlsx';
import type {
  ProductCategory,
  ProductSKU,
  TransactionRecord,
  TransactionType,
  WarrantyRecord,
} from '../../types/logistics';

export interface ImportedProductDraft extends Omit<ProductSKU, 'id'> {}

export interface ImportedTransactionDraft
  extends Omit<TransactionRecord, 'id' | 'isSampleData'> {}

export interface ImportedWarrantyDraft
  extends Omit<WarrantyRecord, 'id' | 'isSampleData'> {}

export interface ParsedSheetSummary {
  sheetName: string;
  detectedAs: 'products' | 'transactions' | 'warranties' | 'ignored';
  rowCount: number;
}

export interface ParsedExcelImport {
  products: ImportedProductDraft[];
  transactions: ImportedTransactionDraft[];
  warranties: ImportedWarrantyDraft[];
  sheets: ParsedSheetSummary[];
  warnings: string[];
}

function normHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getField(row: Record<string, unknown>, aliases: string[]): unknown {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    const target = normHeader(alias);
    for (const [k, v] of entries) {
      if (normHeader(k) === target && v !== undefined && v !== null && String(v).trim() !== '') {
        return v;
      }
    }
  }
  // Partial / contains fallback for slightly longer Excel column headers
  for (const alias of aliases) {
    const target = normHeader(alias);
    for (const [k, v] of entries) {
      const nk = normHeader(k);
      if (
        nk.includes(target) &&
        target.length >= 4 &&
        v !== undefined &&
        v !== null &&
        String(v).trim() !== ''
      ) {
        return v;
      }
    }
  }
  return undefined;
}

function toStringVal(val: unknown, fallback = ''): string {
  if (val === undefined || val === null) return fallback;
  return String(val).trim();
}

function toNumberVal(val: unknown, fallback = 0): number {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val).replace(/[₹,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function toIsoDate(val: unknown, fallback = '2026-11-30'): string {
  if (val === undefined || val === null || val === '') return fallback;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'number' && val > 20000 && val < 90000) {
    // Excel serial date (days since 1899-12-30)
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallback;
}

function normalizeCategory(raw: string, productName = ''): ProductCategory {
  const combined = `${raw} ${productName}`.toLowerCase();
  if (combined.includes('zero') || combined.includes('diet') || combined.includes('no sugar')) {
    return 'Zero & Diet';
  }
  if (
    combined.includes('juice') ||
    combined.includes('maaza') ||
    combined.includes('minute maid') ||
    combined.includes('fruit')
  ) {
    return 'Juices & Fruit Drinks';
  }
  if (
    combined.includes('water') ||
    combined.includes('kinley') ||
    combined.includes('soda') ||
    combined.includes('hydration')
  ) {
    return 'Hydration & Water';
  }
  if (
    combined.includes('energy') ||
    combined.includes('predator') ||
    combined.includes('charged') ||
    combined.includes('schweppes') ||
    combined.includes('mixer')
  ) {
    return 'Energy & Mixers';
  }
  return 'Sparkling Soft Drinks';
}

function normalizeTxType(raw: string): TransactionType {
  const s = raw.toLowerCase().trim();
  if (s.includes('purch') || s.includes('buy') || s.includes('bought') || s.includes('inward')) {
    return 'purchase';
  }
  if (s.includes('ret')) return 'return';
  if (s.includes('damag') || s.includes('break') || s.includes('loss')) return 'damage';
  if (s.includes('adj') || s.includes('modif') || s.includes('check')) return 'adjustment';
  return 'sale';
}

function isSummaryOrBlankRow(row: Record<string, unknown>): boolean {
  const values = Object.values(row).filter(
    (v) => v !== undefined && v !== null && String(v).trim() !== '',
  );
  if (values.length === 0) return true;
  const firstText = String(values[0]).toLowerCase().trim();
  if (
    firstText === 'total' ||
    firstText === 'grand total' ||
    firstText === 'sub total' ||
    firstText === 'subtotal'
  ) {
    return true;
  }
  return false;
}

function detectSheetKind(
  sheetName: string,
  headers: string[],
): 'products' | 'transactions' | 'warranties' | 'ignored' {
  const nh = headers.map(normHeader);
  const nameLower = sheetName.toLowerCase();

  const hasWarrantyCols =
    nh.some((h) => h.includes('expiry') || h.includes('warranty')) ||
    (nh.some((h) => h.includes('batch') || h.includes('serial')) &&
      nh.some((h) => h.includes('end date') || h.includes('valid')));

  const hasTxCols =
    nh.some((h) => h === 'type' || h.includes('entry type') || h.includes('transaction')) ||
    nh.some((h) => h.includes('bill') || h.includes('invoice')) ||
    nh.some((h) => h.includes('party') || h.includes('customer') || h.includes('supplier'));

  const hasProductCols =
    nh.some(
      (h) =>
        h.includes('product') ||
        h.includes('sku') ||
        h.includes('item name') ||
        h === 'name',
    ) &&
    (nh.some(
      (h) =>
        h.includes('buy') ||
        h.includes('sell') ||
        h.includes('rate') ||
        h.includes('price') ||
        h.includes('open') ||
        h.includes('starting') ||
        h.includes('stock') ||
        h.includes('case') ||
        h.includes('loose') ||
        h.includes('value') ||
        h.includes('bottles per case'),
    ) ||
      nameLower.includes('sku') ||
      nameLower.includes('product') ||
      nameLower.includes('stock') ||
      nameLower.includes('master'));

  if (nameLower.includes('warrant') || nameLower.includes('expir')) {
    return hasWarrantyCols || nh.length >= 3 ? 'warranties' : 'ignored';
  }
  if (
    nameLower.includes('entry') ||
    nameLower.includes('trans') ||
    nameLower.includes('sale') ||
    nameLower.includes('purch') ||
    nameLower.includes('ledger')
  ) {
    if (hasTxCols) return 'transactions';
  }
  if (hasWarrantyCols) return 'warranties';
  if (hasTxCols && !nh.some((h) => h.includes('selling') || h.includes('purchase case'))) {
    return 'transactions';
  }
  if (hasProductCols) return 'products';
  if (hasTxCols) return 'transactions';
  return 'ignored';
}

function makeSkuCode(name: string, index: number): string {
  const letters = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 10);
  return letters.length >= 3 ? letters : `ITEM-${String(index + 1).padStart(3, '0')}`;
}

export function parseExcelWorkbook(buffer: ArrayBuffer | Uint8Array): ParsedExcelImport {
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array', cellDates: true });
  const products: ImportedProductDraft[] = [];
  const transactions: ImportedTransactionDraft[] = [];
  const productRowMovements: ImportedTransactionDraft[] = [];
  const warranties: ImportedWarrantyDraft[] = [];
  const sheets: ParsedSheetSummary[] = [];
  const warnings: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: '',
    });

    const dataRows = rows.filter((r) => !isSummaryOrBlankRow(r));
    if (dataRows.length === 0) {
      sheets.push({ sheetName, detectedAs: 'ignored', rowCount: 0 });
      continue;
    }

    const headers = Object.keys(dataRows[0]);
    const kind = detectSheetKind(sheetName, headers);
    sheets.push({ sheetName, detectedAs: kind, rowCount: dataRows.length });

    if (kind === 'products') {
      dataRows.forEach((row, idx) => {
        const rawName = toStringVal(
          getField(row, ['product name', 'item name', 'product', 'name', 'description']),
        );
        const rawSku = toStringVal(
          getField(row, ['product code', 'sku code', 'sku', 'item code', 'code']),
        );
        if (!rawName && !rawSku) return;

        const name = rawName || rawSku;
        const sku = (rawSku || makeSkuCode(name, idx)).toUpperCase();
        const brand = toStringVal(getField(row, ['brand', 'company']), 'Coca-Cola');
        const rawCat = toStringVal(getField(row, ['category', 'group']));
        const packSize = toStringVal(
          getField(row, ['pack size', 'pack', 'size', 'volume']),
          'Standard Pack',
        );
        const bottlesPerCase = Math.max(
          1,
          Math.round(
            toNumberVal(
              getField(row, ['bottles per case', 'btl case', 'units per case', 'bpc']),
              24,
            ),
          ),
        );
        const purchaseCaseRate = Math.max(
          1,
          toNumberVal(
            getField(row, [
              'buy price per case',
              'purchase case rate',
              'purchase rate',
              'buy price',
              'cost price',
              'purchase price',
              'case rate',
              'cost',
            ]),
            400,
          ),
        );
        const explicitSellCaseRate = toNumberVal(
          getField(row, [
            'sell price per case',
            'selling case rate',
            'selling rate',
            'sell price',
            'sale price',
            'selling price',
            'mrp',
          ]),
          0,
        );
        const rawUnitOrAltRate = toNumberVal(getField(row, ['bottle rate', 'loose rate', 'unit rate', 'rate']), 0);
        let sellingCaseRate = explicitSellCaseRate;
        let sellingLooseRate = 0;

        if (sellingCaseRate <= 0 && rawUnitOrAltRate > 0) {
          if (rawUnitOrAltRate < purchaseCaseRate * 0.4) {
            sellingLooseRate = rawUnitOrAltRate;
            sellingCaseRate = Math.max(1, Math.round(rawUnitOrAltRate * bottlesPerCase));
          } else {
            sellingCaseRate = rawUnitOrAltRate;
          }
        }
        if (sellingCaseRate <= 0) {
          sellingCaseRate = Math.round(purchaseCaseRate * 1.15);
        }
        if (sellingLooseRate <= 0) {
          sellingLooseRate = Number((sellingCaseRate / bottlesPerCase).toFixed(2));
        }

        const openingCases = Math.max(
          0,
          Math.floor(
            toNumberVal(
              getField(row, [
                'open case',
                'open cases',
                'starting cases',
                'opening cases',
                'available cases',
                'stock cases',
                'cases',
                'qty',
              ]),
              0,
            ),
          ),
        );
        const openingLoose = Math.max(
          0,
          Math.floor(
            toNumberVal(
              getField(row, [
                'open loose',
                'opening loose',
                'loose bottles',
                'extra bottles',
                'loose',
              ]),
              0,
            ),
          ),
        );
        const reorderLevelCases = Math.max(
          1,
          Math.floor(
            toNumberVal(
              getField(row, ['low stock alert', 'reorder level', 'min stock', 'reorder']),
              10,
            ),
          ),
        );

        products.push({
          sku,
          name,
          brand,
          category: normalizeCategory(rawCat, name),
          packSize,
          bottlesPerCase,
          purchaseCaseRate,
          purchaseLooseRate: Number((purchaseCaseRate / bottlesPerCase).toFixed(2)),
          sellingCaseRate,
          sellingLooseRate,
          openingCases,
          openingLoose,
          reorderLevelCases,
          isActive: true,
        });

        // Capture optional summary movement columns on the product sheet
        const newCases = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['new case', 'new cases', 'purchase cases', 'purchased cases']), 0)),
        );
        const newLoose = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['new loose', 'purchase loose', 'purchased loose']), 0)),
        );
        const purchaseVal = Math.max(
          0,
          toNumberVal(getField(row, ['purchase value', 'purchased value']), 0),
        );
        if (newCases > 0 || newLoose > 0 || purchaseVal > 0) {
          const amt =
            purchaseVal > 0
              ? purchaseVal
              : Math.round((newCases * purchaseCaseRate + newLoose * (purchaseCaseRate / bottlesPerCase)) * 100) / 100;
          productRowMovements.push({
            referenceNo: `PR-XLS-${String(idx + 1).padStart(3, '0')}`,
            partyName: 'Excel Purchase Summary',
            date: '2026-11-30',
            timestamp: 'Excel Import',
            type: 'purchase',
            items: [
              {
                skuId: sku,
                sku,
                productName: name,
                cases: newCases,
                loose: newLoose,
                caseRate: purchaseCaseRate,
                looseRate: Number((purchaseCaseRate / bottlesPerCase).toFixed(2)),
                lineTotal: amt,
              },
            ],
            totalCases: newCases,
            totalLoose: newLoose,
            subtotal: amt,
            discount: 0,
            tax: 0,
            totalAmount: amt,
            status: 'Verified',
          });
        }

        const soldCases = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['sold case', 'sold cases', 'sale cases']), 0)),
        );
        const soldLoose = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['sold loose', 'sale loose']), 0)),
        );
        const netSalesVal = Math.max(
          0,
          toNumberVal(getField(row, ['netsales', 'net sales', 'sales value']), 0),
        );
        if (soldCases > 0 || soldLoose > 0 || netSalesVal > 0) {
          const amt =
            netSalesVal > 0
              ? netSalesVal
              : Math.round((soldCases * sellingCaseRate + soldLoose * sellingLooseRate) * 100) / 100;
          productRowMovements.push({
            referenceNo: `SL-XLS-${String(idx + 1).padStart(3, '0')}`,
            partyName: 'Excel Sales Summary',
            date: '2026-11-30',
            timestamp: 'Excel Import',
            type: 'sale',
            items: [
              {
                skuId: sku,
                sku,
                productName: name,
                cases: soldCases,
                loose: soldLoose,
                caseRate: sellingCaseRate,
                looseRate: sellingLooseRate,
                lineTotal: amt,
              },
            ],
            totalCases: soldCases,
            totalLoose: soldLoose,
            subtotal: amt,
            discount: 0,
            tax: 0,
            totalAmount: amt,
            status: 'Completed',
          });
        }

        const damageCases = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['damage cases', 'damage case', 'damge cases', 'damge case']), 0)),
        );
        const damageLoose = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['damage loose', 'damge loose']), 0)),
        );
        if (damageCases > 0 || damageLoose > 0) {
          const amt =
            Math.round((damageCases * purchaseCaseRate + damageLoose * (purchaseCaseRate / bottlesPerCase)) * 100) / 100;
          productRowMovements.push({
            referenceNo: `DM-XLS-${String(idx + 1).padStart(3, '0')}`,
            partyName: 'Excel Damage Summary',
            date: '2026-11-30',
            timestamp: 'Excel Import',
            type: 'damage',
            items: [
              {
                skuId: sku,
                sku,
                productName: name,
                cases: damageCases,
                loose: damageLoose,
                caseRate: purchaseCaseRate,
                looseRate: Number((purchaseCaseRate / bottlesPerCase).toFixed(2)),
                lineTotal: amt,
              },
            ],
            totalCases: damageCases,
            totalLoose: damageLoose,
            subtotal: amt,
            discount: 0,
            tax: 0,
            totalAmount: amt,
            status: 'Verified',
          });
        }
      });
    } else if (kind === 'transactions') {
      dataRows.forEach((row, idx) => {
        const rawProduct = toStringVal(
          getField(row, ['product name', 'product', 'item name', 'item']),
        );
        const rawSku = toStringVal(
          getField(row, ['product code', 'sku code', 'sku', 'item code']),
        );
        const cases = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['cases', 'number of cases', 'case qty', 'qty']), 0)),
        );
        const loose = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['loose bottles', 'loose', 'bottles']), 0)),
        );

        if ((!rawProduct && !rawSku) || (cases === 0 && loose === 0)) return;

        const rawType = toStringVal(
          getField(row, ['type', 'entry type', 'transaction type']),
          sheetName.toLowerCase().includes('purch') ? 'purchase' : 'sale',
        );
        const txType = normalizeTxType(rawType);
        const partyName = toStringVal(
          getField(row, [
            'customer or supplier',
            'party name',
            'customer name',
            'supplier name',
            'customer',
            'supplier',
            'party',
            'shop',
            'reason',
          ]),
          txType === 'purchase' ? 'Supplier' : 'Customer',
        );
        const billNo = toStringVal(getField(row, ['bill number', 'bill no', 'invoice no', 'invoice']));
        const vehicleRef = toStringVal(getField(row, ['vehicle number', 'vehicle ref', 'vehicle']));
        const date = toIsoDate(getField(row, ['date', 'entry date', 'bill date']));
        const explicitRef = toStringVal(getField(row, ['reference no', 'reference', 'ref']));
        const amount = Math.max(
          0,
          toNumberVal(getField(row, ['amount', 'total amount', 'total', 'value', 'net amount']), 0),
        );
        const notes = toStringVal(getField(row, ['notes', 'remarks']));

        const skuCode = (rawSku || rawProduct).toUpperCase();
        const prefixMap: Record<TransactionType, string> = {
          sale: 'SL',
          purchase: 'PR',
          return: 'RT',
          damage: 'DM',
          adjustment: 'ADJ',
        };
        const refNo =
          explicitRef || `${prefixMap[txType]}-XLS-${String(idx + 1).padStart(3, '0')}`;

        transactions.push({
          referenceNo: refNo,
          billNo: billNo || undefined,
          vehicleRef: vehicleRef || undefined,
          partyName,
          date,
          timestamp: 'Excel Import',
          type: txType,
          items: [
            {
              skuId: skuCode,
              sku: skuCode,
              productName: rawProduct || skuCode,
              cases,
              loose,
              caseRate: 0,
              looseRate: 0,
              lineTotal: amount,
            },
          ],
          totalCases: cases,
          totalLoose: loose,
          subtotal: amount,
          discount: 0,
          tax: 0,
          totalAmount: amount,
          status: txType === 'purchase' || txType === 'damage' ? 'Verified' : 'Completed',
          notes: notes || undefined,
        });
      });
    } else if (kind === 'warranties') {
      dataRows.forEach((row, idx) => {
        const rawProduct = toStringVal(
          getField(row, ['product name', 'product', 'item name', 'item']),
        );
        const rawSku = toStringVal(
          getField(row, ['product code', 'sku code', 'sku', 'item code']),
        );
        const serialOrBatchNo = toStringVal(
          getField(row, ['batch or serial', 'batch no', 'serial no', 'batch', 'serial']),
          `BATCH-${String(idx + 1).padStart(3, '0')}`,
        );
        if (!rawProduct && !rawSku && !serialOrBatchNo) return;

        const customerOrLocation = toStringVal(
          getField(row, ['location or customer', 'location', 'customer', 'warehouse']),
          'Main Store',
        );
        const startDate = toIsoDate(
          getField(row, ['warranty start date', 'start date', 'from date', 'start']),
          '2026-11-30',
        );
        const expiryDate = toIsoDate(
          getField(row, ['warranty end date', 'expiry date', 'end date', 'valid till', 'expiry']),
          '2027-05-30',
        );
        const casesCovered = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['cases covered', 'cases', 'qty cases']), 0)),
        );
        const bottlesCovered = Math.max(
          0,
          Math.floor(toNumberVal(getField(row, ['loose bottles covered', 'bottles covered', 'loose', 'bottles']), 0)),
        );
        const notes = toStringVal(getField(row, ['notes', 'remarks']));
        const skuCode = (rawSku || rawProduct).toUpperCase();

        warranties.push({
          skuId: skuCode,
          sku: skuCode,
          productName: rawProduct || skuCode,
          serialOrBatchNo,
          customerOrLocation,
          startDate,
          expiryDate,
          casesCovered,
          bottlesCovered,
          notes: notes || undefined,
        });
      });
    }
  }

  if (transactions.length === 0 && productRowMovements.length > 0) {
    transactions.push(...productRowMovements);
  }

  if (products.length === 0 && transactions.length === 0 && warranties.length === 0) {
    warnings.push(
      'No matching product, sales, purchase, or warranty columns were found in this file.',
    );
  }

  return {
    products,
    transactions,
    warranties,
    sheets,
    warnings,
  };
}

export function createExcelTemplateBuffer(): Uint8Array {
  const wb = XLSX.utils.book_new();

  const productsSheet = XLSX.utils.json_to_sheet([
    {
      'Product Code': 'CC-250-PET',
      'Product Name': 'Coca-Cola 250ml Bottle',
      Brand: 'Coca-Cola',
      Category: 'Sparkling Soft Drinks',
      'Pack Size': '250ml PET',
      'Bottles per Case': 24,
      'Buy Price per Case': 400,
      'Sell Price per Case': 460,
      'Starting Cases': 25,
      'Loose Bottles': 6,
      'Low-Stock Alert': 10,
    },
  ]);

  const txSheet = XLSX.utils.json_to_sheet([
    {
      Date: '2026-11-30',
      Type: 'Sale',
      'Product Code': 'CC-250-PET',
      'Product Name': 'Coca-Cola 250ml Bottle',
      'Customer or Supplier': 'City Corner Mart',
      Cases: 5,
      'Loose Bottles': 0,
      Amount: 2300,
      'Bill Number': 'INV-101',
      'Vehicle Number': 'TS-09-TR-1001',
    },
  ]);

  const warrantySheet = XLSX.utils.json_to_sheet([
    {
      'Product Code': 'CC-250-PET',
      'Product Name': 'Coca-Cola 250ml Bottle',
      'Batch or Serial': 'BATCH-2026-01',
      'Location or Customer': 'Main Warehouse',
      'Warranty Start Date': '2026-11-30',
      'Warranty End Date': '2027-05-30',
      'Cases Covered': 20,
      'Loose Bottles Covered': 0,
    },
  ]);

  XLSX.utils.book_append_sheet(wb, productsSheet, 'Products');
  XLSX.utils.book_append_sheet(wb, txSheet, 'Sales & Purchases');
  XLSX.utils.book_append_sheet(wb, warrantySheet, 'Warranties');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
}
