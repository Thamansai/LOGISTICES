import { AnimatePresence, motion } from 'motion/react';
import { Calendar, FileText, Package, Truck, User, X } from 'lucide-react';
import { useLogistics } from '../../context/LogisticsContext';
import { formatDisplayDate, formatINR, formatStockLabel } from '../../lib/formatters/currency';
import { StatusBadge } from './StatusBadge';

const TYPE_TITLES = {
  sale: 'Sale Receipt Details',
  purchase: 'Stock Purchase Details',
  return: 'Customer Return Details',
  damage: 'Damaged Stock Record',
  adjustment: 'Stock Change Record',
};

export function DetailDrawer() {
  const { selectedTransaction, setSelectedTransaction } = useLogistics();

  return (
    <AnimatePresence>
      {selectedTransaction && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={TYPE_TITLES[selectedTransaction.type]}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedTransaction(null)}
            className="fixed inset-0 bg-[#172554]/25 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                  <span className="font-mono-tabular font-medium text-[#172554] dark:text-blue-300">
                    {selectedTransaction.referenceNo}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Entry Details</span>
                </div>
                <h2 className="text-lg font-semibold text-[#111827] dark:text-slate-100 mt-1">
                  {TYPE_TITLES[selectedTransaction.type]}
                </h2>
                <div className="mt-1.5">
                  <StatusBadge label={selectedTransaction.status} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                aria-label="Close details panel"
                className="p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 3-column summary strip */}
              <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/70">
                <div>
                  <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">Quantity</p>
                  <p className="text-sm font-semibold text-[#111827] dark:text-slate-100 mt-0.5 tabular-nums">
                    {formatStockLabel(selectedTransaction.totalCases, selectedTransaction.totalLoose)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">Bill Number</p>
                  <p className="text-sm font-semibold font-mono-tabular text-[#111827] dark:text-slate-100 mt-0.5 truncate">
                    {selectedTransaction.billNo || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">Total Amount</p>
                  <p className="text-sm font-semibold font-mono-tabular text-[#172554] dark:text-blue-300 mt-0.5">
                    {formatINR(selectedTransaction.totalAmount)}
                  </p>
                </div>
              </div>

              {/* Metadata rows */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">Customer / Supplier</p>
                    <p className="font-medium text-[#111827] dark:text-slate-100">{selectedTransaction.partyName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">Date &amp; Time</p>
                    <p className="font-medium text-[#111827] dark:text-slate-100 tabular-nums">
                      {formatDisplayDate(selectedTransaction.date)} · {selectedTransaction.timestamp}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">Vehicle Number</p>
                    <p className="font-medium font-mono-tabular text-[#111827] dark:text-slate-100">
                      {selectedTransaction.vehicleRef || 'Direct Pickup'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">Notes</p>
                    <p className="text-[#111827] dark:text-slate-200 text-xs leading-relaxed">
                      {selectedTransaction.notes || 'Standard daily entry'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Line items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#111827] dark:text-slate-100">
                    Products Included ({selectedTransaction.items.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
                  {selectedTransaction.items.map((item, idx) => (
                    <div
                      key={`${item.skuId}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[#172554] dark:text-blue-300 shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#111827] dark:text-slate-100 truncate">
                            {item.productName}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono-tabular">
                            {item.sku} · {formatStockLabel(item.cases, item.loose)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold font-mono-tabular text-[#111827] dark:text-slate-100">
                          {formatINR(item.lineTotal)}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 tabular-nums">
                          @ {formatINR(item.caseRate)}/cs
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Valuation breakdown */}
              <div className="border-t border-[#E2E8F0] dark:border-slate-800 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono-tabular">{formatINR(selectedTransaction.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#64748B] dark:text-slate-400">
                  <span>Discount</span>
                  <span className="font-mono-tabular">-{formatINR(selectedTransaction.discount)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#111827] dark:text-slate-100 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                  <span>Grand Total</span>
                  <span className="font-mono-tabular text-[#172554] dark:text-blue-300">
                    {formatINR(selectedTransaction.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-end gap-3 bg-[#F8FAFC] dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                className="h-[42px] px-5 rounded-xl bg-[#172554] hover:bg-[#1e3a8a] text-white text-sm font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
