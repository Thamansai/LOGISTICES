import { AnimatePresence, motion } from 'motion/react';
import {
  Boxes,
  Edit3,
  FileSpreadsheet,
  PackagePlus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import {
  formatCompactINR,
  formatINR,
  formatNumberIN,
  formatStockLabel,
} from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import { STANDARD_PRODUCT_CATEGORIES, type ProductCategory, type SKUStockSummary } from '../../types/logistics';
import { ProductStockSheetTable } from '../shared/ProductStockSheetTable';
import { StatusBadge } from '../shared/StatusBadge';

export function StockCatalogPage() {
  const {
    inventorySummaries,
    openQuickAction,
    setImportModalOpen,
    setEditingProduct,
    deleteProduct,
  } = useLogistics();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'In Stock' | 'Low Stock' | 'Out of Stock'>('All');
  const [viewMode, setViewMode] = useState<'detailed' | 'simple'>('detailed');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<SKUStockSummary | null>(null);

  const totals = useMemo(() => {
    const totalCases = inventorySummaries.reduce((s, i) => s + i.closing.cases, 0);
    const totalLoose = inventorySummaries.reduce((s, i) => s + i.closing.loose, 0);
    const totalBottles = inventorySummaries.reduce((s, i) => s + i.closing.totalBottles, 0);
    const totalValue = inventorySummaries.reduce((s, i) => s + i.stockValueINR, 0);
    const lowCount = inventorySummaries.filter(
      (i) => i.status === 'Low Stock' || i.status === 'Out of Stock',
    ).length;

    return {
      productCount: inventorySummaries.length,
      totalCases,
      totalLoose,
      totalBottles,
      totalValue,
      lowCount,
    };
  }, [inventorySummaries]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(STANDARD_PRODUCT_CATEGORIES);
    for (const item of inventorySummaries) {
      if (item.product.category?.trim()) set.add(item.product.category.trim());
    }
    return ['All', ...Array.from(set)];
  }, [inventorySummaries]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventorySummaries.filter((item) => {
      if (categoryFilter !== 'All' && item.product.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.product.name.toLowerCase().includes(q) ||
        item.product.sku.toLowerCase().includes(q) ||
        item.product.brand.toLowerCase().includes(q) ||
        (item.product.supplierName?.toLowerCase().includes(q) ?? false) ||
        (item.product.storageLocation?.toLowerCase().includes(q) ?? false) ||
        (item.product.barcode?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [inventorySummaries, searchQuery, categoryFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-[26px] font-bold text-[#172554] dark:text-white leading-tight">
            Total Stock &amp; Products
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
            View how much stock you have, add new products, or edit, adjust, and delete stock items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-xs sm:text-sm font-medium text-[#111827] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            <span>Import Excel</span>
          </button>

          <button
            type="button"
            onClick={() => openQuickAction('adjustment')}
            className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-xs sm:text-sm font-medium text-[#111827] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <span>Modify Stock</span>
          </button>

          <button
            type="button"
            onClick={() => openQuickAction('product')}
            className="h-[42px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Plain-English Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Products</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#111827] dark:text-white mt-1">
            {totals.productCount} Items
          </p>
          <p className="text-xs text-[#64748B] mt-1">Active items in your catalog</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Stock Available</p>
          <p className="text-xl sm:text-[22px] font-bold font-mono-tabular text-[#172554] dark:text-blue-300 mt-1 whitespace-nowrap">
            {formatNumberIN(totals.totalCases)} cs · {totals.totalLoose} btl
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            {formatNumberIN(totals.totalBottles)} total bottles
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Stock Value</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#16A34A] dark:text-emerald-400 mt-1">
            {formatCompactINR(totals.totalValue)}
          </p>
          <p className="text-xs text-[#64748B] mt-1 font-mono-tabular">
            {formatINR(totals.totalValue)} at buy price
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4">
          <p className="text-xs font-medium text-[#64748B]">Needs Restock</p>
          <p className="text-2xl font-bold font-mono-tabular text-[#DC2626] dark:text-rose-400 mt-1">
            {totals.lowCount} Items
          </p>
          <p className="text-xs text-[#64748B] mt-1">Below your low-stock alert level</p>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product name or code..."
                aria-label="Search stock items"
                className="h-10 w-full sm:w-64 pl-9 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | ProductCategory)}
              aria-label="Filter by product category"
              className="h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs sm:text-sm"
            >
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start">
            <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
              {(['detailed', 'simple'] as const).map((vm) => (
                <button
                  key={vm}
                  type="button"
                  onClick={() => setViewMode(vm)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                    viewMode === vm
                      ? 'bg-[#172554] text-white dark:bg-[#2563EB]'
                      : 'text-[#64748B] hover:text-[#111827]',
                  )}
                >
                  {vm === 'detailed' ? 'Full Sheet' : 'Simple View'}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
              {(['All', 'In Stock', 'Low Stock', 'Out of Stock'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#111827]',
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {viewMode === 'detailed' ? (
          <ProductStockSheetTable
            embedded
            items={filteredItems}
            title="Full Product Stock & Value Sheet"
            subtitle="Case Rate, Open Case/Loose, New Loose, Sold Loose, Bottle Rate, Damage Cases, Close Case/Loose & Values"
            showActions
            onAdjust={(item) => openQuickAction('adjustment', item.product.id)}
            onEdit={(item) => setEditingProduct(item.product)}
            onDelete={(item) => setConfirmDeleteItem(item)}
          />
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-[#E2E8F0] dark:border-slate-800 text-xs font-semibold text-[#64748B] dark:text-slate-400">
                <th className="px-3 py-3 whitespace-nowrap">Product</th>
                <th className="px-3 py-3 whitespace-nowrap">Category</th>
                <th className="px-3 py-3 whitespace-nowrap">Pack Info</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">Buy / Sell (Case)</th>
                <th className="px-3 py-3 whitespace-nowrap">Available Stock</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">Stock Value</th>
                <th className="px-3 py-3 whitespace-nowrap">Status</th>
                <th className="px-3 py-3 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <Boxes className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-60" />
                    <p className="text-sm font-medium text-[#111827] dark:text-slate-100">
                      No matching products found
                    </p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Try clearing your search or add a new product.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.product.id}
                    className="h-[58px] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3 py-2.5 min-w-[190px]">
                      <p className="text-[13px] font-semibold text-[#111827] dark:text-slate-100">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-[#64748B]">
                        {item.product.sku} · {item.product.brand}
                        {item.product.storageLocation ? ` · ${item.product.storageLocation}` : ''}
                        {item.product.mrpPerBottle ? ` · MRP ₹${item.product.mrpPerBottle}` : ''}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#64748B] dark:text-slate-300 whitespace-nowrap">
                      {item.product.category}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-mono-tabular text-[#64748B] whitespace-nowrap">
                      {item.product.bottlesPerCase} btl/case
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                      <p className="text-[13px] font-semibold text-[#111827] dark:text-slate-100">
                        {formatINR(item.product.sellingCaseRate)}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Buy: {formatINR(item.product.purchaseCaseRate)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular whitespace-nowrap">
                      <p className="text-[13px] font-semibold text-[#172554] dark:text-blue-300">
                        {formatStockLabel(item.closing.cases, item.closing.loose)}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {formatNumberIN(item.closing.totalBottles)} bottles total
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular text-[13px] font-semibold text-[#111827] dark:text-slate-100 whitespace-nowrap">
                      {formatINR(item.stockValueINR)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <StatusBadge label={item.status} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQuickAction('adjustment', item.product.id)}
                          aria-label={`Modify stock for ${item.product.name}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Adjust</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProduct(item.product)}
                          aria-label={`Edit ${item.product.name}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(item)}
                          aria-label={`Delete ${item.product.name}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#DC2626] hover:text-[#DC2626] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {confirmDeleteItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm delete stock item">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteItem(null)}
              className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-base font-semibold text-[#111827] dark:text-white">
                Delete this stock item?
              </h3>
              <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                Are you sure you want to remove <strong className="text-[#111827] dark:text-slate-100">{confirmDeleteItem.product.name}</strong> ({confirmDeleteItem.product.sku}) from your stock list? Currently {formatStockLabel(confirmDeleteItem.closing.cases, confirmDeleteItem.closing.loose)} are in stock.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteItem(null)}
                  className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProduct(confirmDeleteItem.product.id);
                    setConfirmDeleteItem(null);
                  }}
                  className="h-[40px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-medium"
                >
                  Yes, Delete Item
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
