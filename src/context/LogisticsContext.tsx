import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { computeInventorySummaries } from '../lib/calculations/inventory';
import type { ParsedExcelImport } from '../lib/excel/importExcel';
import type {
  ActivityEvent,
  DateRangeKey,
  NavSectionId,
  NotificationItem,
  ProductSKU,
  QuickActionType,
  SKUStockSummary,
  TransactionRecord,
  VehicleLoad,
  WarrantyRecord,
} from '../types/logistics';

interface QuickActionPreset {
  type: QuickActionType;
  skuId?: string;
}

export interface InitialWarrantyInput {
  serialOrBatchNo: string;
  customerOrLocation: string;
  startDate: string;
  expiryDate: string;
  casesCovered?: number;
  bottlesCovered?: number;
  notes?: string;
}

export type WarrantyFilterTab = 'in_warranty' | 'expired' | 'all';

interface StoredLogisticsState {
  products: ProductSKU[];
  transactions: TransactionRecord[];
  vehicles: VehicleLoad[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  warranties: WarrantyRecord[];
}

const STORAGE_KEY = 'distribution_tracker_state_v1';

function loadStoredState(): StoredLogisticsState {
  if (typeof window === 'undefined') {
    return {
      products: [],
      transactions: [],
      vehicles: [],
      activities: [],
      notifications: [],
      warranties: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        products: [],
        transactions: [],
        vehicles: [],
        activities: [],
        notifications: [],
        warranties: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredLogisticsState>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      warranties: Array.isArray(parsed.warranties) ? parsed.warranties : [],
    };
  } catch {
    return {
      products: [],
      transactions: [],
      vehicles: [],
      activities: [],
      notifications: [],
      warranties: [],
    };
  }
}

interface LogisticsContextValue {
  activeRoute: NavSectionId;
  setActiveRoute: (route: NavSectionId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  dateRange: DateRangeKey;
  setDateRange: (range: DateRangeKey) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickAction: QuickActionPreset | null;
  openQuickAction: (type: QuickActionType, skuId?: string) => void;
  closeQuickAction: () => void;
  editingProduct: ProductSKU | null;
  setEditingProduct: (product: ProductSKU | null) => void;
  warrantyFilterTab: WarrantyFilterTab;
  setWarrantyFilterTab: (tab: WarrantyFilterTab) => void;
  selectedTransaction: TransactionRecord | null;
  setSelectedTransaction: (tx: TransactionRecord | null) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  products: ProductSKU[];
  transactions: TransactionRecord[];
  vehicles: VehicleLoad[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  warranties: WarrantyRecord[];
  inventorySummaries: SKUStockSummary[];
  unreadNotificationCount: number;
  addTransaction: (tx: Omit<TransactionRecord, 'id' | 'isSampleData'>) => void;
  addProduct: (product: Omit<ProductSKU, 'id'>, initialWarranty?: InitialWarrantyInput) => ProductSKU;
  addProductsBatch: (
    items: Array<{ product: Omit<ProductSKU, 'id'>; initialWarranty?: InitialWarrantyInput }>,
  ) => ProductSKU[];
  updateProduct: (id: string, updates: Partial<Omit<ProductSKU, 'id'>>) => void;
  deleteProduct: (id: string) => void;
  modifyStockCount: (
    skuId: string,
    mode: 'add' | 'remove',
    cases: number,
    loose: number,
    reason: string,
  ) => void;
  addWarranty: (record: Omit<WarrantyRecord, 'id' | 'isSampleData'>) => void;
  updateWarranty: (id: string, updates: Partial<Omit<WarrantyRecord, 'id' | 'isSampleData'>>) => void;
  deleteWarranty: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;
  importExcelData: (parsed: ParsedExcelImport, mode: 'merge' | 'replace') => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const LogisticsContext = createContext<LogisticsContextValue | null>(null);

export const OWNER_AVATAR_URL = '/src/assets/images/avatar_distributor_owner_1796025604987.jpg';

export function LogisticsProvider({ children }: { children: React.ReactNode }) {
  const initialState = useMemo(() => loadStoredState(), []);

  const [activeRoute, setActiveRoute] = useState<NavSectionId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRangeKey>('today');
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAction, setQuickAction] = useState<QuickActionPreset | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductSKU | null>(null);
  const [warrantyFilterTab, setWarrantyFilterTab] = useState<WarrantyFilterTab>('in_warranty');
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionRecord | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [products, setProducts] = useState<ProductSKU[]>(initialState.products);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(initialState.transactions);
  const [vehicles] = useState<VehicleLoad[]>(initialState.vehicles);
  const [activities, setActivities] = useState<ActivityEvent[]>(initialState.activities);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialState.notifications);
  const [warranties, setWarranties] = useState<WarrantyRecord[]>(initialState.warranties);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: StoredLogisticsState = {
        products,
        transactions,
        vehicles,
        activities,
        notifications,
        warranties,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [products, transactions, vehicles, activities, notifications, warranties]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuickAction(null);
        setEditingProduct(null);
        setSelectedTransaction(null);
        setImportModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3500);
  };

  const inventorySummaries = useMemo(
    () => computeInventorySummaries(products, transactions),
    [products, transactions],
  );

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const openQuickAction = (type: QuickActionType, skuId?: string) => {
    setQuickAction({ type, skuId });
  };

  const closeQuickAction = () => setQuickAction(null);

  const addTransaction = (txInput: Omit<TransactionRecord, 'id' | 'isSampleData'>) => {
    const id = `tx-${Date.now()}`;
    const newTx: TransactionRecord = {
      ...txInput,
      id,
      isSampleData: false,
    };

    const nextTransactions = [newTx, ...transactions];
    setTransactions(nextTransactions);

    const firstItem = newTx.items[0];
    const typeVerbMap: Record<TransactionRecord['type'], string> = {
      sale: 'Sale recorded',
      purchase: 'Stock bought',
      return: 'Return saved',
      damage: 'Damage recorded',
      adjustment: 'Stock updated',
    };

    const newActivity: ActivityEvent = {
      id: `act-${Date.now()}`,
      type: newTx.type,
      title: `${typeVerbMap[newTx.type]} · ${newTx.partyName}`,
      subtitle: `${firstItem?.productName ?? 'Item'} · ${newTx.totalCases} cs ${newTx.totalLoose} btl (${newTx.referenceNo})`,
      reference: newTx.referenceNo,
      timestamp: newTx.timestamp,
      date: newTx.date,
      amount: newTx.totalAmount,
      transactionId: id,
    };

    setActivities((prev) => [newActivity, ...prev]);

    // Generate low-stock alert notification if affected product drops below alert threshold
    if (firstItem) {
      const updatedSummary = computeInventorySummaries(products, nextTransactions).find(
        (s) => s.product.id === firstItem.skuId,
      );
      if (
        updatedSummary &&
        (updatedSummary.status === 'Low Stock' || updatedSummary.status === 'Out of Stock')
      ) {
        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            category: 'low_stock',
            title: `Low Stock Alert · ${updatedSummary.product.name}`,
            message: `Only ${updatedSummary.closing.cases} cs ${updatedSummary.closing.loose} btl left (below ${updatedSummary.product.reorderLevelCases} cs alert level).`,
            timestamp: newTx.timestamp,
            isRead: false,
            targetRoute: 'inventory',
            skuId: updatedSummary.product.id,
          },
          ...prev,
        ]);
      }
    }

    showToast(`${typeVerbMap[newTx.type]} (${newTx.referenceNo})`);
  };

  const addProduct = (
    productInput: Omit<ProductSKU, 'id'>,
    initialWarranty?: InitialWarrantyInput,
  ): ProductSKU => {
    const nowStamp = Date.now();
    const id = `sku-${String(products.length + 1).padStart(2, '0')}-${nowStamp}`;
    const newSku: ProductSKU = {
      ...productInput,
      id,
    };
    const timestamp = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    setProducts((prev) => [newSku, ...prev]);

    if (initialWarranty) {
      const warRecord: WarrantyRecord = {
        id: `war-${nowStamp}`,
        skuId: newSku.id,
        sku: newSku.sku,
        productName: newSku.name,
        serialOrBatchNo: initialWarranty.serialOrBatchNo,
        customerOrLocation: initialWarranty.customerOrLocation || newSku.storageLocation || 'Main Warehouse',
        startDate: initialWarranty.startDate,
        expiryDate: initialWarranty.expiryDate,
        casesCovered: initialWarranty.casesCovered ?? newSku.openingCases,
        bottlesCovered: initialWarranty.bottlesCovered ?? newSku.openingLoose,
        notes: initialWarranty.notes,
        isSampleData: false,
      };
      setWarranties((prev) => [warRecord, ...prev]);
    }

    setActivities((prev) => [
      {
        id: `act-${nowStamp}`,
        type: 'adjustment',
        title: `New product added · ${newSku.name}`,
        subtitle: `${newSku.sku} · ${newSku.openingCases} cs ${newSku.openingLoose} btl starting stock${initialWarranty ? ' · Warranty tracked' : ''}`,
        reference: newSku.sku,
        timestamp,
        date: '2026-11-30',
      },
      ...prev,
    ]);
    showToast(
      initialWarranty
        ? `Added "${newSku.name}" with warranty tracking`
        : `Added "${newSku.name}" to your stock list`,
    );
    return newSku;
  };

  const addProductsBatch = (
    items: Array<{ product: Omit<ProductSKU, 'id'>; initialWarranty?: InitialWarrantyInput }>,
  ): ProductSKU[] => {
    if (items.length === 0) return [];
    const nowStamp = Date.now();
    const timestamp = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const createdSkus: ProductSKU[] = items.map((entry, idx) => ({
      ...entry.product,
      id: `sku-${String(products.length + idx + 1).padStart(2, '0')}-${nowStamp}-${idx}`,
    }));

    const createdWarranties: WarrantyRecord[] = [];
    items.forEach((entry, idx) => {
      if (!entry.initialWarranty) return;
      const sku = createdSkus[idx];
      createdWarranties.push({
        id: `war-${nowStamp}-${idx}`,
        skuId: sku.id,
        sku: sku.sku,
        productName: sku.name,
        serialOrBatchNo: entry.initialWarranty.serialOrBatchNo,
        customerOrLocation: entry.initialWarranty.customerOrLocation || sku.storageLocation || 'Main Warehouse',
        startDate: entry.initialWarranty.startDate,
        expiryDate: entry.initialWarranty.expiryDate,
        casesCovered: entry.initialWarranty.casesCovered ?? sku.openingCases,
        bottlesCovered: entry.initialWarranty.bottlesCovered ?? sku.openingLoose,
        notes: entry.initialWarranty.notes,
        isSampleData: false,
      });
    });

    const batchActivity: ActivityEvent = {
      id: `act-batch-${nowStamp}`,
      type: 'adjustment',
      title: `${createdSkus.length} new products added`,
      subtitle: createdSkus.slice(0, 3).map((s) => s.name).join(', ') + (createdSkus.length > 3 ? ` +${createdSkus.length - 3} more` : ''),
      reference: createdSkus[0]?.sku ?? 'BATCH-ADD',
      timestamp,
      date: '2026-11-30',
    };

    setProducts((prev) => [...createdSkus, ...prev]);
    if (createdWarranties.length > 0) {
      setWarranties((prev) => [...createdWarranties, ...prev]);
    }
    setActivities((prev) => [batchActivity, ...prev]);
    showToast(`Added ${createdSkus.length} products to your stock list`);
    return createdSkus;
  };

  const updateProduct = (id: string, updates: Partial<Omit<ProductSKU, 'id'>>) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        type: 'adjustment',
        title: `Product updated · ${updates.name ?? target.name}`,
        subtitle: `${updates.sku ?? target.sku} details saved`,
        reference: updates.sku ?? target.sku,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        date: '2026-11-30',
      },
      ...prev,
    ]);
    showToast(`Updated "${updates.name ?? target.name}"`);
  };

  const deleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setWarranties((prev) => prev.filter((w) => w.skuId !== id));
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        type: 'damage',
        title: `Product removed · ${target.name}`,
        subtitle: `${target.sku} deleted from stock list`,
        reference: target.sku,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        date: '2026-11-30',
      },
      ...prev,
    ]);
    showToast(`Removed "${target.name}" from stock`);
  };

  const modifyStockCount = (
    skuId: string,
    mode: 'add' | 'remove',
    cases: number,
    loose: number,
    reason: string,
  ) => {
    const target = products.find((p) => p.id === skuId);
    if (!target) return;

    const sign = mode === 'add' ? 1 : -1;
    const totalAmount =
      cases * target.purchaseCaseRate + loose * target.purchaseLooseRate;
    const ref = `ADJ-2026-1130-${String(Math.floor(10 + Math.random() * 89))}`;

    addTransaction({
      referenceNo: ref,
      partyName: reason || (mode === 'add' ? 'Manual Stock Addition' : 'Manual Stock Removal'),
      date: '2026-11-30',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      type: 'adjustment',
      items: [
        {
          skuId: target.id,
          sku: target.sku,
          productName: target.name,
          cases: sign * cases,
          loose: sign * loose,
          caseRate: target.purchaseCaseRate,
          looseRate: target.purchaseLooseRate,
          lineTotal: totalAmount,
        },
      ],
      totalCases: cases,
      totalLoose: loose,
      subtotal: totalAmount,
      discount: 0,
      tax: 0,
      totalAmount,
      status: 'Verified',
      notes: `${mode === 'add' ? 'Added' : 'Removed'} ${cases} cs ${loose} btl · ${reason}`,
    });
  };

  const addWarranty = (record: Omit<WarrantyRecord, 'id' | 'isSampleData'>) => {
    const newItem: WarrantyRecord = {
      ...record,
      id: `war-${Date.now()}`,
      isSampleData: false,
    };
    setWarranties((prev) => [newItem, ...prev]);
    showToast(`Added warranty for ${newItem.productName}`);
  };

  const updateWarranty = (
    id: string,
    updates: Partial<Omit<WarrantyRecord, 'id' | 'isSampleData'>>,
  ) => {
    setWarranties((prev) =>
      prev.map((w) => (w.id === id ? { ...w, ...updates } : w)),
    );
    showToast('Warranty record updated');
  };

  const deleteWarranty = (id: string) => {
    setWarranties((prev) => prev.filter((w) => w.id !== id));
    showToast('Warranty record deleted');
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const importExcelData = (parsed: ParsedExcelImport, mode: 'merge' | 'replace') => {
    const nowStamp = Date.now();
    const baseProducts: ProductSKU[] = mode === 'replace' ? [] : [...products];
    const baseTransactions: TransactionRecord[] = mode === 'replace' ? [] : [...transactions];
    const baseWarranties: WarrantyRecord[] = mode === 'replace' ? [] : [...warranties];
    const baseActivities: ActivityEvent[] = mode === 'replace' ? [] : [...activities];
    const baseNotifications: NotificationItem[] = mode === 'replace' ? [] : [...notifications];

    const findProduct = (skuOrCode: string, prodName: string): ProductSKU | undefined => {
      const codeNorm = skuOrCode.trim().toLowerCase();
      const nameNorm = prodName.trim().toLowerCase();
      return baseProducts.find(
        (p) =>
          (codeNorm && p.sku.toLowerCase() === codeNorm) ||
          (nameNorm && p.name.toLowerCase() === nameNorm),
      );
    };

    let addedProductsCount = 0;
    let updatedProductsCount = 0;

    parsed.products.forEach((draft, idx) => {
      const existing = findProduct(draft.sku, draft.name);
      if (existing) {
        existing.name = draft.name;
        existing.brand = draft.brand;
        existing.category = draft.category;
        existing.packSize = draft.packSize;
        existing.bottlesPerCase = draft.bottlesPerCase;
        existing.purchaseCaseRate = draft.purchaseCaseRate;
        existing.purchaseLooseRate = draft.purchaseLooseRate;
        existing.sellingCaseRate = draft.sellingCaseRate;
        existing.sellingLooseRate = draft.sellingLooseRate;
        existing.openingCases = draft.openingCases;
        existing.openingLoose = draft.openingLoose;
        existing.reorderLevelCases = draft.reorderLevelCases;
        updatedProductsCount += 1;
      } else {
        baseProducts.push({
          ...draft,
          id: `sku-xls-${nowStamp}-${idx}`,
        });
        addedProductsCount += 1;
      }
    });

    const ensureProductForRef = (
      skuRef: string,
      nameRef: string,
      fallbackCases: number,
      fallbackAmount: number,
    ): ProductSKU => {
      const existing = findProduct(skuRef, nameRef);
      if (existing) return existing;
      const inferredCaseRate =
        fallbackCases > 0 && fallbackAmount > 0
          ? Math.max(1, Math.round(fallbackAmount / fallbackCases))
          : 450;
      const inferredBuyRate = Math.max(1, Math.round(inferredCaseRate * 0.87));
      const newProd: ProductSKU = {
        id: `sku-xls-auto-${nowStamp}-${baseProducts.length}`,
        sku: (skuRef || nameRef || `ITEM-${baseProducts.length + 1}`).toUpperCase().slice(0, 14),
        name: nameRef || skuRef || `Imported Item ${baseProducts.length + 1}`,
        brand: 'Coca-Cola',
        category: 'Sparkling Soft Drinks',
        packSize: 'Standard Pack',
        bottlesPerCase: 24,
        purchaseCaseRate: inferredBuyRate,
        purchaseLooseRate: Number((inferredBuyRate / 24).toFixed(2)),
        sellingCaseRate: inferredCaseRate,
        sellingLooseRate: Number((inferredCaseRate / 24).toFixed(2)),
        openingCases: fallbackCases,
        openingLoose: 0,
        reorderLevelCases: 10,
        isActive: true,
      };
      baseProducts.push(newProd);
      addedProductsCount += 1;
      return newProd;
    };

    const importedTransactions: TransactionRecord[] = parsed.transactions.map((txDraft, idx) => {
      const rawItem = txDraft.items[0];
      const matched = ensureProductForRef(
        rawItem?.sku ?? '',
        rawItem?.productName ?? '',
        txDraft.type === 'sale' || txDraft.type === 'damage' ? txDraft.totalCases : 0,
        txDraft.totalAmount,
      );
      const isPurchaseOrDamage = txDraft.type === 'purchase' || txDraft.type === 'damage';
      const caseRate = isPurchaseOrDamage ? matched.purchaseCaseRate : matched.sellingCaseRate;
      const looseRate = isPurchaseOrDamage ? matched.purchaseLooseRate : matched.sellingLooseRate;
      const computedAmount =
        txDraft.totalAmount > 0
          ? txDraft.totalAmount
          : Math.round(txDraft.totalCases * caseRate + txDraft.totalLoose * looseRate);

      return {
        ...txDraft,
        id: `tx-xls-${nowStamp}-${idx}`,
        isSampleData: false,
        items: [
          {
            skuId: matched.id,
            sku: matched.sku,
            productName: matched.name,
            cases: txDraft.totalCases,
            loose: txDraft.totalLoose,
            caseRate,
            looseRate,
            lineTotal: computedAmount,
          },
        ],
        subtotal: computedAmount,
        totalAmount: computedAmount,
      };
    });

    const importedWarranties: WarrantyRecord[] = parsed.warranties.map((wDraft, idx) => {
      const matched = ensureProductForRef(wDraft.sku, wDraft.productName, wDraft.casesCovered, 0);
      return {
        ...wDraft,
        id: `war-xls-${nowStamp}-${idx}`,
        skuId: matched.id,
        sku: matched.sku,
        productName: matched.name,
        isSampleData: false,
      };
    });

    const nextTransactions = [...importedTransactions, ...baseTransactions];
    const nextWarranties = [...importedWarranties, ...baseWarranties];

    const summaryParts: string[] = [];
    if (addedProductsCount + updatedProductsCount > 0) {
      summaryParts.push(`${addedProductsCount + updatedProductsCount} products`);
    }
    if (importedTransactions.length > 0) {
      summaryParts.push(`${importedTransactions.length} entries`);
    }
    if (importedWarranties.length > 0) {
      summaryParts.push(`${importedWarranties.length} warranties`);
    }

    const importActivity: ActivityEvent = {
      id: `act-xls-${nowStamp}`,
      type: 'adjustment',
      title: `Excel data imported (${mode === 'replace' ? 'Replaced' : 'Added'})`,
      subtitle: summaryParts.join(' · ') || 'Excel sheet loaded',
      reference: 'EXCEL-IMPORT',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      date: '2026-11-30',
    };

    const txActivities: ActivityEvent[] = importedTransactions.slice(0, 8).map((tx, idx) => ({
      id: `act-xls-tx-${nowStamp}-${idx}`,
      type: tx.type,
      title: `${tx.type === 'sale' ? 'Sale' : tx.type === 'purchase' ? 'Stock bought' : 'Entry'} · ${tx.partyName}`,
      subtitle: `${tx.items[0]?.productName ?? 'Item'} · ${tx.totalCases} cs ${tx.totalLoose} btl (${tx.referenceNo})`,
      reference: tx.referenceNo,
      timestamp: tx.timestamp,
      date: tx.date,
      amount: tx.totalAmount,
      transactionId: tx.id,
    }));

    // Check low-stock alerts after merging imported stock and transactions
    const updatedSummaries = computeInventorySummaries(baseProducts, nextTransactions);
    const lowAlerts: NotificationItem[] = updatedSummaries
      .filter((s) => s.status === 'Low Stock' || s.status === 'Out of Stock')
      .slice(0, 10)
      .map((s, idx) => ({
        id: `notif-xls-${nowStamp}-${idx}`,
        category: 'low_stock',
        title: `Low Stock Alert · ${s.product.name}`,
        message: `Only ${s.closing.cases} cs ${s.closing.loose} btl left (below ${s.product.reorderLevelCases} cs alert level).`,
        timestamp: 'Excel Import',
        isRead: false,
        targetRoute: 'inventory',
        skuId: s.product.id,
      }));

    setProducts(baseProducts);
    setTransactions(nextTransactions);
    setWarranties(nextWarranties);
    setActivities([importActivity, ...txActivities, ...baseActivities]);
    setNotifications([...lowAlerts, ...baseNotifications]);

    // If imported transactions span dates outside today ('2026-11-30'), show 1-Year view so all Excel items appear immediately on the Dashboard
    if (
      importedTransactions.length > 0 &&
      !importedTransactions.some((t) => t.date === '2026-11-30')
    ) {
      setDateRange('annual');
    }

    showToast(`Imported ${summaryParts.join(', ')} from Excel`);
  };

  return (
    <LogisticsContext.Provider
      value={{
        activeRoute,
        setActiveRoute,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
        dateRange,
        setDateRange,
        searchOpen,
        setSearchOpen,
        quickAction,
        openQuickAction,
        closeQuickAction,
        editingProduct,
        setEditingProduct,
        warrantyFilterTab,
        setWarrantyFilterTab,
        selectedTransaction,
        setSelectedTransaction,
        darkMode,
        setDarkMode,
        products,
        transactions,
        vehicles,
        activities,
        notifications,
        warranties,
        inventorySummaries,
        unreadNotificationCount,
        addTransaction,
        addProduct,
        addProductsBatch,
        updateProduct,
        deleteProduct,
        modifyStockCount,
        addWarranty,
        updateWarranty,
        deleteWarranty,
        markNotificationRead,
        markAllNotificationsRead,
        importModalOpen,
        setImportModalOpen,
        importExcelData,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
}

export function useLogistics() {
  const ctx = useContext(LogisticsContext);
  if (!ctx) {
    throw new Error('useLogistics must be used inside LogisticsProvider');
  }
  return ctx;
}
