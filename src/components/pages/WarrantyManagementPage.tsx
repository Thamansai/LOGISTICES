import { AnimatePresence, motion } from 'motion/react';
import { Edit3, Plus, Search, ShieldAlert, ShieldCheck, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { getDaysRemaining, getWarrantyStatus } from '../../lib/calculations/inventory';
import { formatDisplayDate, formatStockLabel } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import type { WarrantyRecord } from '../../types/logistics';
import { StatusBadge } from '../shared/StatusBadge';

export function WarrantyManagementPage() {
  const {
    warranties,
    products,
    warrantyFilterTab,
    setWarrantyFilterTab,
    addWarranty,
    updateWarranty,
    deleteWarranty,
    openQuickAction,
  } = useLogistics();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<WarrantyRecord | null>(null);

  // Simple controlled form state for Warranty Add/Edit
  const [skuId, setSkuId] = useState(products[0]?.id ?? '');
  const [serialOrBatchNo, setSerialOrBatchNo] = useState('');
  const [customerOrLocation, setCustomerOrLocation] = useState('');
  const [startDate, setStartDate] = useState('2026-11-30');
  const [expiryDate, setExpiryDate] = useState('2027-05-30');
  const [casesCovered, setCasesCovered] = useState(10);
  const [bottlesCovered, setBottlesCovered] = useState(0);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const enriched = useMemo(() => {
    return warranties.map((w) => {
      const status = getWarrantyStatus(w.expiryDate, '2026-11-30');
      const daysLeft = getDaysRemaining(w.expiryDate, '2026-11-30');
      return { ...w, status, daysLeft };
    });
  }, [warranties]);

  const counts = useMemo(() => {
    const active = enriched.filter((w) => w.status !== 'Expired');
    const expiringSoon = enriched.filter((w) => w.status === 'Expiring Soon');
    const expired = enriched.filter((w) => w.status === 'Expired');
    return {
      inWarrantyCount: active.length,
      inWarrantyCases: active.reduce((s, w) => s + w.casesCovered, 0),
      expiringSoonCount: expiringSoon.length,
      expiredCount: expired.length,
      expiredCases: expired.reduce((s, w) => s + w.casesCovered, 0),
    };
  }, [enriched]);

  const visibleList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter((item) => {
      if (warrantyFilterTab === 'in_warranty' && item.status === 'Expired') return false;
      if (warrantyFilterTab === 'expired' && item.status !== 'Expired') return false;
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.serialOrBatchNo.toLowerCase().includes(q) ||
        item.customerOrLocation.toLowerCase().includes(q)
      );
    });
  }, [enriched, warrantyFilterTab, searchQuery]);

  const openAddModal = () => {
    setEditingRecord(null);
    setSkuId(products[0]?.id ?? '');
    setSerialOrBatchNo('');
    setCustomerOrLocation('Main Depot Bay A');
    setStartDate('2026-11-30');
    setExpiryDate('2027-05-30');
    setCasesCovered(10);
    setBottlesCovered(0);
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (rec: WarrantyRecord) => {
    setEditingRecord(rec);
    setSkuId(rec.skuId);
    setSerialOrBatchNo(rec.serialOrBatchNo);
    setCustomerOrLocation(rec.customerOrLocation);
    setStartDate(rec.startDate);
    setExpiryDate(rec.expiryDate);
    setCasesCovered(rec.casesCovered);
    setBottlesCovered(rec.bottlesCovered);
    setNotes(rec.notes ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === skuId);
    if (!product) {
      setFormError('Please select a product.');
      return;
    }
    if (serialOrBatchNo.trim().length < 2) {
      setFormError('Please enter a batch or serial number.');
      return;
    }
    if (customerOrLocation.trim().length < 2) {
      setFormError('Please enter a storage location or customer.');
      return;
    }

    const payload = {
      skuId: product.id,
      sku: product.sku,
      productName: product.name,
      serialOrBatchNo: serialOrBatchNo.trim(),
      customerOrLocation: customerOrLocation.trim(),
      startDate,
      expiryDate,
      casesCovered: Math.max(0, Number(casesCovered) || 0),
      bottlesCovered: Math.max(0, Number(bottlesCovered) || 0),
      notes: notes.trim() || undefined,
    };

    if (editingRecord) {
      updateWarranty(editingRecord.id, payload);
    } else {
      addWarranty(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-[26px] font-bold text-[#172554] dark:text-white leading-tight">
            Stock Warranties
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
            Check which stock items are still under warranty and which warranties have expired.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="h-[42px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 self-start transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Warranty Record</span>
        </button>
      </div>

      {/* Plain-English Warranty Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setWarrantyFilterTab('in_warranty')}
          className={cn(
            'text-left bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all',
            warrantyFilterTab === 'in_warranty'
              ? 'border-[#16A34A] ring-1 ring-[#16A34A]/30'
              : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Stock in Warranties</span>
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-[#111827] dark:text-white mt-2">
            {counts.inWarrantyCount} Batches
          </p>
          <p className="text-xs text-[#16A34A] mt-1 font-mono-tabular">
            {counts.inWarrantyCases} cases actively covered
          </p>
        </button>

        <button
          type="button"
          onClick={() => setWarrantyFilterTab('in_warranty')}
          className="text-left bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Expiring Soon (≤ 30 Days)</span>
            <ShieldAlert className="w-4 h-4 text-[#D97706]" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-[#D97706] mt-2">
            {counts.expiringSoonCount} {counts.expiringSoonCount === 1 ? 'Batch' : 'Batches'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Sell or claim before end date</p>
        </button>

        <button
          type="button"
          onClick={() => setWarrantyFilterTab('expired')}
          className={cn(
            'text-left bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all',
            warrantyFilterTab === 'expired'
              ? 'border-[#DC2626] ring-1 ring-[#DC2626]/30'
              : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">Expired Warranties</span>
            <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-[#DC2626] mt-2">
            {counts.expiredCount} Batches
          </p>
          <p className="text-xs text-[#DC2626] mt-1 font-mono-tabular">
            {counts.expiredCases} cases past warranty end date
          </p>
        </button>
      </div>

      {/* Tabs + Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 self-start">
            {(
              [
                { id: 'in_warranty', label: `In Warranty (${counts.inWarrantyCount})` },
                { id: 'expired', label: `Expired Warranties (${counts.expiredCount})` },
                { id: 'all', label: `All (${enriched.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWarrantyFilterTab(tab.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                  warrantyFilterTab === tab.id
                    ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#111827]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, batch, location..."
              aria-label="Search warranty records"
              className="h-9 w-full sm:w-64 pl-9 pr-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-[#E2E8F0] dark:border-slate-800 text-xs font-semibold text-[#64748B]">
                <th className="px-4 py-3 whitespace-nowrap">Product</th>
                <th className="px-4 py-3 whitespace-nowrap">Batch / Serial No.</th>
                <th className="px-4 py-3 whitespace-nowrap">Storage / Customer</th>
                <th className="px-4 py-3 whitespace-nowrap">Covered Stock</th>
                <th className="px-4 py-3 whitespace-nowrap">Warranty Dates</th>
                <th className="px-4 py-3 whitespace-nowrap">Time Left</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {visibleList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#64748B]">
                    No warranty records match this view. Click &ldquo;Add Warranty Record&rdquo; to log one.
                  </td>
                </tr>
              ) : (
                visibleList.map((item) => (
                  <tr key={item.id} className="h-[58px] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5">
                      <p className="text-[13px] font-semibold text-[#111827] dark:text-slate-100">
                        {item.productName}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-[#64748B]">{item.sku}</p>
                    </td>
                    <td className="px-4 py-2.5 font-mono-tabular text-xs text-[#172554] dark:text-blue-300 whitespace-nowrap">
                      {item.serialOrBatchNo}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#64748B] dark:text-slate-300">
                      {item.customerOrLocation}
                    </td>
                    <td className="px-4 py-2.5 font-mono-tabular text-xs font-semibold text-[#111827] dark:text-slate-100 whitespace-nowrap">
                      {formatStockLabel(item.casesCovered, item.bottlesCovered)}
                    </td>
                    <td className="px-4 py-2.5 text-xs tabular-nums whitespace-nowrap">
                      <p className="text-[#111827] dark:text-slate-200">
                        Ends {formatDisplayDate(item.expiryDate)}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Started {formatDisplayDate(item.startDate)}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono-tabular whitespace-nowrap">
                      {item.daysLeft >= 0 ? (
                        <span className="text-[#16A34A] dark:text-emerald-400">
                          {item.daysLeft} days left
                        </span>
                      ) : (
                        <span className="text-[#DC2626] dark:text-rose-400">
                          Expired {Math.abs(item.daysLeft)} days ago
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <StatusBadge label={item.status} />
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit warranty ${item.serialOrBatchNo}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] text-xs font-medium inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteWarranty(item.id)}
                          aria-label={`Delete warranty ${item.serialOrBatchNo}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#DC2626] hover:text-[#DC2626] text-xs font-medium inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* Add / Edit Warranty Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={editingRecord ? 'Edit Warranty Record' : 'Add Warranty Record'}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative z-10 w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111827] dark:text-white">
                  {editingRecord ? 'Edit Warranty Record' : 'Add New Warranty Record'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close warranty modal"
                  className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {products.length === 0 ? (
                <div className="p-6 space-y-4 text-center">
                  <p className="text-sm text-[#64748B] dark:text-slate-400">
                    Please add a product first before adding a warranty record.
                  </p>
                  <div className="flex justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-[#64748B]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalOpen(false);
                        openQuickAction('product');
                      }}
                      className="h-[40px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium"
                    >
                      Add Your First Product
                    </button>
                  </div>
                </div>
              ) : (
              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div>
                  <label htmlFor="war-sku" className="block text-xs font-medium mb-1.5">
                    Select Product
                  </label>
                  <select
                    id="war-sku"
                    value={skuId}
                    onChange={(e) => setSkuId(e.target.value)}
                    className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="war-batch" className="block text-xs font-medium mb-1.5">
                      Batch or Serial Number
                    </label>
                    <input
                      id="war-batch"
                      type="text"
                      value={serialOrBatchNo}
                      onChange={(e) => setSerialOrBatchNo(e.target.value)}
                      placeholder="e.g. BATCH-2026-12"
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label htmlFor="war-loc" className="block text-xs font-medium mb-1.5">
                      Location or Customer
                    </label>
                    <input
                      id="war-loc"
                      type="text"
                      value={customerOrLocation}
                      onChange={(e) => setCustomerOrLocation(e.target.value)}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="war-start" className="block text-xs font-medium mb-1.5">
                      Warranty Start Date
                    </label>
                    <input
                      id="war-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label htmlFor="war-end" className="block text-xs font-medium mb-1.5">
                      Warranty End Date
                    </label>
                    <input
                      id="war-end"
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="war-cases" className="block text-xs font-medium mb-1.5">
                      Cases Covered
                    </label>
                    <input
                      id="war-cases"
                      type="number"
                      min={0}
                      value={casesCovered}
                      onChange={(e) => setCasesCovered(Number(e.target.value))}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label htmlFor="war-btl" className="block text-xs font-medium mb-1.5">
                      Loose Bottles Covered
                    </label>
                    <input
                      id="war-btl"
                      type="number"
                      min={0}
                      value={bottlesCovered}
                      onChange={(e) => setBottlesCovered(Number(e.target.value))}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                {formError && <p className="text-xs text-[#DC2626]">{formError}</p>}

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#64748B]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-medium"
                  >
                    {editingRecord ? 'Save Changes' : 'Save Warranty'}
                  </button>
                </div>
              </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
