import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Package, Receipt, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { formatINR, formatStockLabel } from '../../lib/formatters/currency';

export function GlobalSearchModal() {
  const {
    searchOpen,
    setSearchOpen,
    inventorySummaries,
    transactions,
    setSelectedTransaction,
    openQuickAction,
  } = useLogistics();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const trimmed = query.trim().toLowerCase();

  const matchedSkus = useMemo(() => {
    if (!trimmed) return inventorySummaries.slice(0, 5);
    return inventorySummaries
      .filter(
        (s) =>
          s.product.name.toLowerCase().includes(trimmed) ||
          s.product.sku.toLowerCase().includes(trimmed) ||
          s.product.brand.toLowerCase().includes(trimmed) ||
          s.product.category.toLowerCase().includes(trimmed),
      )
      .slice(0, 6);
  }, [inventorySummaries, trimmed]);

  const matchedTx = useMemo(() => {
    if (!trimmed) return transactions.slice(0, 4);
    return transactions
      .filter(
        (t) =>
          t.referenceNo.toLowerCase().includes(trimmed) ||
          (t.billNo && t.billNo.toLowerCase().includes(trimmed)) ||
          (t.vehicleRef && t.vehicleRef.toLowerCase().includes(trimmed)) ||
          t.partyName.toLowerCase().includes(trimmed) ||
          t.items.some((i) => i.productName.toLowerCase().includes(trimmed)),
      )
      .slice(0, 5);
  }, [transactions, trimmed]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4" role="dialog" aria-modal="true" aria-label="Global Search">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <Search className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, bill numbers, vehicle numbers, or names..."
                aria-label="Search products, purchases, sales, and references"
                className="flex-1 bg-transparent text-sm text-[#111827] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5">
              {/* SKUs */}
              <div>
                <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-2 px-2">
                  Products ({matchedSkus.length})
                </p>
                {matchedSkus.length === 0 ? (
                  <p className="text-xs text-[#64748B] px-2 py-2">No matching products found.</p>
                ) : (
                  <div className="space-y-1">
                    {matchedSkus.map((s) => (
                      <button
                        key={s.product.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          openQuickAction('sale', s.product.id);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Package className="w-4 h-4 text-[#2563EB] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#111827] dark:text-slate-100 truncate">
                              {s.product.name}
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono-tabular">
                              {s.product.sku} · {s.product.brand}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-semibold text-[#111827] dark:text-slate-100 tabular-nums">
                            {formatStockLabel(s.closing.cases, s.closing.loose)}
                          </p>
                          <p className="text-[11px] text-[#64748B] font-mono-tabular">
                            Sell {formatINR(s.product.sellingCaseRate)}/cs
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Transactions */}
              <div>
                <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-2 px-2">
                  Transactions &amp; References ({matchedTx.length})
                </p>
                {matchedTx.length === 0 ? (
                  <p className="text-xs text-[#64748B] px-2 py-2">No matching transactions found.</p>
                ) : (
                  <div className="space-y-1">
                    {matchedTx.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setSelectedTransaction(t);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Receipt className="w-4 h-4 text-[#172554] dark:text-blue-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#111827] dark:text-slate-100 truncate">
                              {t.partyName}
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono-tabular">
                              {t.referenceNo} {t.billNo ? `· ${t.billNo}` : ''} {t.vehicleRef ? `· ${t.vehicleRef}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold font-mono-tabular text-[#111827] dark:text-slate-100">
                            {formatINR(t.totalAmount)}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
