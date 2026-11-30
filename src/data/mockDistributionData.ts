import type {
  ActivityEvent,
  NotificationItem,
  ProductSKU,
  SalesChartPoint,
  TransactionRecord,
  VehicleLoad,
  WarrantyRecord,
} from '../types/logistics';

export const TRACKING_PERIOD = {
  start: '2026-11-15',
  end: '2027-11-14',
  label: '15 Nov 2026 – 14 Nov 2027',
  businessName: 'Coca-Cola Distribution Store',
  hubCode: 'MAIN-HUB',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
};

// No pre-loaded demo data: clients start with a clean workspace and add their own records.
export const INITIAL_PRODUCTS: ProductSKU[] = [];
export const INITIAL_TRANSACTIONS: TransactionRecord[] = [];
export const INITIAL_VEHICLES: VehicleLoad[] = [];
export const INITIAL_ACTIVITIES: ActivityEvent[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
export const INITIAL_WARRANTIES: WarrantyRecord[] = [];
export const DAILY_CHART_SERIES: SalesChartPoint[] = [];
export const WEEKLY_CHART_SERIES: SalesChartPoint[] = [];
export const MONTHLY_CHART_SERIES: SalesChartPoint[] = [];
