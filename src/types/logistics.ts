export type NavSectionId =
  | 'dashboard'
  | 'inventory'
  | 'products'
  | 'purchases'
  | 'sales'
  | 'vehicles'
  | 'returns'
  | 'warranty'
  | 'reports'
  | 'notifications'
  | 'settings';

export const STANDARD_PRODUCT_CATEGORIES = [
  'Sparkling Soft Drinks',
  'Zero & Diet',
  'Juices & Fruit Drinks',
  'Hydration & Water',
  'Energy & Mixers',
] as const;

export type ProductCategory = (typeof STANDARD_PRODUCT_CATEGORIES)[number] | (string & {});

export type TransactionType = 'sale' | 'purchase' | 'return' | 'damage' | 'adjustment';

export type TransactionStatus = 'Completed' | 'Pending Load' | 'In Transit' | 'Verified';

export type DateRangeKey = 'today' | '7d' | '30d' | 'annual';

export type QuickActionType =
  | 'purchase'
  | 'sale'
  | 'product'
  | 'adjustment'
  | 'return'
  | 'damage';

export interface ProductSKU {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  packSize: string;
  bottlesPerCase: number;
  purchaseCaseRate: number;
  purchaseLooseRate: number;
  sellingCaseRate: number;
  sellingLooseRate: number;
  openingCases: number;
  openingLoose: number;
  reorderLevelCases: number;
  isActive: boolean;
  barcode?: string;
  mrpPerBottle?: number;
  gstPercent?: number;
  supplierName?: string;
  storageLocation?: string;
  batchExpiryDate?: string;
  notes?: string;
}

export interface StockBreakdown {
  cases: number;
  loose: number;
  totalBottles: number;
}

export interface SKUStockSummary {
  product: ProductSKU;
  opening: StockBreakdown;
  purchased: StockBreakdown;
  sold: StockBreakdown;
  returned: StockBreakdown;
  damaged: StockBreakdown;
  closing: StockBreakdown;
  openingValueINR: number;
  purchaseValueINR: number;
  grossSalesINR: number;
  returnsValueINR: number;
  netSalesINR: number;
  stockValueINR: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface TransactionLineItem {
  skuId: string;
  sku: string;
  productName: string;
  cases: number;
  loose: number;
  caseRate: number;
  looseRate: number;
  lineTotal: number;
}

export interface TransactionRecord {
  id: string;
  referenceNo: string;
  billNo?: string;
  vehicleRef?: string;
  partyName: string;
  date: string; // ISO YYYY-MM-DD
  timestamp: string; // Display time e.g. "09:42 AM"
  type: TransactionType;
  items: TransactionLineItem[];
  totalCases: number;
  totalLoose: number;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  status: TransactionStatus;
  notes?: string;
  isSampleData: boolean;
}

export interface VehicleLoad {
  id: string;
  loadReference: string;
  vehicleReg: string;
  driverName: string;
  route: string;
  loadingDate: string;
  status: 'Pending Dispatch' | 'Out for Delivery' | 'Delivered';
  totalCases: number;
  totalLoose: number;
  estimatedValue: number;
  linkedSaleRefs: string[];
  isSampleData: boolean;
}

export interface ActivityEvent {
  id: string;
  type: TransactionType | 'vehicle';
  title: string;
  subtitle: string;
  reference: string;
  timestamp: string;
  date: string;
  amount?: number;
  transactionId?: string;
}

export interface NotificationItem {
  id: string;
  category: 'low_stock' | 'expiry' | 'warranty' | 'pending_op' | 'transaction';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  targetRoute: NavSectionId;
  skuId?: string;
}

export interface SalesChartPoint {
  label: string;
  dateKey: string;
  currentRevenue: number;
  previousRevenue: number;
  purchaseValue: number;
  grossSales: number;
  returnsValue: number;
  netSales: number;
}

export type WarrantyStatus = 'In Warranty' | 'Expiring Soon' | 'Expired';

export interface WarrantyRecord {
  id: string;
  skuId: string;
  sku: string;
  productName: string;
  serialOrBatchNo: string;
  customerOrLocation: string;
  startDate: string; // ISO YYYY-MM-DD
  expiryDate: string; // ISO YYYY-MM-DD
  casesCovered: number;
  bottlesCovered: number;
  notes?: string;
  isSampleData: boolean;
}
