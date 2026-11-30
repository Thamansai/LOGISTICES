import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLogistics } from '../../context/LogisticsContext';
import {
  calculateGrossSales,
  calculatePurchaseValue,
  calculateReturnsValue,
  validateSaleAgainstStock,
} from '../../lib/calculations/inventory';
import { formatINR, formatStockLabel } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import type { QuickActionType } from '../../types/logistics';
import { ProductFormModal } from './ProductFormModal';

const txSchema = z.object({
  skuId: z.string().min(1, 'Please select a product'),
  cases: z.number().int().min(0, 'Cases cannot be less than 0'),
  loose: z.number().int().min(0, 'Loose bottles cannot be less than 0'),
  partyName: z.string().trim().min(2, 'Please enter a customer, supplier, or reason'),
  billNo: z.string().trim().optional(),
  vehicleRef: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

const ACTION_TITLES: Record<QuickActionType, string> = {
  sale: 'Record a New Sale',
  purchase: 'Buy Stock (New Purchase)',
  return: 'Record a Customer Return',
  damage: 'Record Damaged Stock',
  adjustment: 'Modify Stock Quantity',
  product: 'Add a New Product',
};

export function QuickActionModal() {
  const {
    quickAction,
    openQuickAction,
    closeQuickAction,
    editingProduct,
    setEditingProduct,
    inventorySummaries,
    addTransaction,
    modifyStockCount,
  } = useLogistics();

  const [adjustDirection, setAdjustDirection] = useState<'add' | 'remove'>('add');

  const isOpen = Boolean(quickAction || editingProduct);
  const isProductMode = quickAction?.type === 'product' || Boolean(editingProduct);
  const isAdjustMode = quickAction?.type === 'adjustment';

  const txForm = useForm<z.infer<typeof txSchema>>({
    resolver: zodResolver(txSchema),
    defaultValues: {
      skuId: inventorySummaries[0]?.product.id ?? '',
      cases: 5,
      loose: 0,
      partyName: '',
      billNo: '',
      vehicleRef: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!quickAction || quickAction.type === 'product') return;
    setAdjustDirection('add');

    const defaultParty =
      quickAction.type === 'purchase'
        ? ''
        : quickAction.type === 'damage'
          ? 'Warehouse Storage'
          : quickAction.type === 'adjustment'
            ? 'Manual Stock Check'
            : '';
    txForm.reset({
      skuId: quickAction.skuId ?? inventorySummaries[0]?.product.id ?? '',
      cases: quickAction.type === 'adjustment' ? 2 : 5,
      loose: 0,
      partyName: defaultParty,
      billNo: '',
      vehicleRef: '',
      notes: '',
    });
  }, [quickAction, inventorySummaries, txForm]);

  const handleClose = () => {
    closeQuickAction();
    setEditingProduct(null);
  };

  const watchedSkuId = txForm.watch('skuId');
  const watchedCases = Number(txForm.watch('cases')) || 0;
  const watchedLoose = Number(txForm.watch('loose')) || 0;

  const selectedSummary = inventorySummaries.find((s) => s.product.id === watchedSkuId);

  const needsStockCheck =
    quickAction?.type === 'sale' ||
    quickAction?.type === 'damage' ||
    (quickAction?.type === 'adjustment' && adjustDirection === 'remove');

  const stockValidation =
    selectedSummary && needsStockCheck
      ? validateSaleAgainstStock(
          selectedSummary.closing.totalBottles,
          Math.max(0, Math.floor(watchedCases)),
          Math.max(0, Math.floor(watchedLoose)),
          selectedSummary.product.bottlesPerCase,
        )
      : { valid: true, requestedBottles: 0, remainingBottles: 0 };

  const estimatedTotal = (() => {
    if (!selectedSummary || !quickAction || quickAction.type === 'product') return 0;
    const c = Math.max(0, Math.floor(watchedCases));
    const l = Math.max(0, Math.floor(watchedLoose));
    const p = selectedSummary.product;
    if (quickAction.type === 'purchase' || quickAction.type === 'damage' || quickAction.type === 'adjustment') {
      return calculatePurchaseValue(c, l, p.purchaseCaseRate, p.purchaseLooseRate);
    }
    if (quickAction.type === 'return') {
      return calculateReturnsValue(c, l, p.sellingCaseRate, p.sellingLooseRate);
    }
    return calculateGrossSales(c, l, p.sellingCaseRate, p.sellingLooseRate);
  })();

  const onSubmitTx = (values: z.infer<typeof txSchema>) => {
    if (!selectedSummary || !quickAction || quickAction.type === 'product') return;
    if (values.cases === 0 && values.loose === 0) {
      txForm.setError('cases', { message: 'Enter at least 1 case or 1 loose bottle' });
      return;
    }
    if (needsStockCheck && !stockValidation.valid) {
      txForm.setError('cases', { message: 'Not enough stock available for this quantity' });
      return;
    }

    if (quickAction.type === 'adjustment') {
      modifyStockCount(
        selectedSummary.product.id,
        adjustDirection,
        values.cases,
        values.loose,
        values.partyName,
      );
      handleClose();
      return;
    }

    const p = selectedSummary.product;
    const isPurchaseOrDamage = quickAction.type === 'purchase' || quickAction.type === 'damage';
    const caseRate = isPurchaseOrDamage ? p.purchaseCaseRate : p.sellingCaseRate;
    const looseRate = isPurchaseOrDamage ? p.purchaseLooseRate : p.sellingLooseRate;

    const prefixMap = {
      sale: 'SL',
      purchase: 'PR',
      return: 'RT',
      damage: 'DM',
      adjustment: 'ADJ',
    };

    const ref = `${prefixMap[quickAction.type]}-2026-1130-${String(Math.floor(10 + Math.random() * 89))}`;

    addTransaction({
      referenceNo: ref,
      billNo: values.billNo || undefined,
      vehicleRef: values.vehicleRef || undefined,
      partyName: values.partyName,
      date: '2026-11-30',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      type: quickAction.type,
      items: [
        {
          skuId: p.id,
          sku: p.sku,
          productName: p.name,
          cases: values.cases,
          loose: values.loose,
          caseRate,
          looseRate,
          lineTotal: estimatedTotal,
        },
      ],
      totalCases: values.cases,
      totalLoose: values.loose,
      subtotal: estimatedTotal,
      discount: 0,
      tax: 0,
      totalAmount: estimatedTotal,
      status: quickAction.type === 'purchase' || quickAction.type === 'damage' ? 'Verified' : 'Completed',
      notes: values.notes || undefined,
    });
    handleClose();
  };

  const modalTitle = editingProduct
    ? `Edit Product: ${editingProduct.name}`
    : quickAction
      ? ACTION_TITLES[quickAction.type]
      : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={modalTitle}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#172554]/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative z-10 w-full bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col',
              isProductMode ? 'max-w-5xl' : 'max-w-lg',
            )}
          >
            {isProductMode ? (
              <ProductFormModal editingProduct={editingProduct} onClose={handleClose} />
            ) : (
              <>
                <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between shrink-0">
                  <div>
                    <h2 className="text-base font-semibold text-[#111827] dark:text-slate-100">
                      {modalTitle}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Your stock, sales volume, and income update automatically
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close modal"
                    className="p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {inventorySummaries.length === 0 ? (
                  <div className="p-6 space-y-4 text-center">
                    <p className="text-sm text-[#64748B] dark:text-slate-400">
                      You have not added any products yet. Please add a product first so you can record sales, buy stock, or update quantities.
                    </p>
                    <div className="flex justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-[#64748B]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          openQuickAction('product');
                        }}
                        className="h-[40px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium"
                      >
                        Add Your First Product
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={txForm.handleSubmit(onSubmitTx)} className="p-6 space-y-4 overflow-y-auto">
                {isAdjustMode && (
                  <div>
                    <span className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                      What would you like to do?
                    </span>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setAdjustDirection('add')}
                        className={cn(
                          'py-2 rounded-lg text-xs font-semibold transition-colors',
                          adjustDirection === 'add'
                            ? 'bg-[#16A34A] text-white'
                            : 'text-[#64748B] hover:text-[#111827]',
                        )}
                      >
                        + Add to Stock
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdjustDirection('remove')}
                        className={cn(
                          'py-2 rounded-lg text-xs font-semibold transition-colors',
                          adjustDirection === 'remove'
                            ? 'bg-[#DC2626] text-white'
                            : 'text-[#64748B] hover:text-[#111827]',
                        )}
                      >
                        - Remove from Stock
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="qa-sku" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                    Select Product
                  </label>
                  <select
                    id="qa-sku"
                    {...txForm.register('skuId')}
                    className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {inventorySummaries.map((s) => (
                      <option key={s.product.id} value={s.product.id}>
                        {s.product.name} ({s.product.sku}) — {s.closing.cases} cs {s.closing.loose} btl left
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSummary && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] dark:text-slate-400">Currently in Stock</span>
                    <span className="font-semibold text-[#111827] dark:text-slate-100 tabular-nums">
                      {formatStockLabel(selectedSummary.closing.cases, selectedSummary.closing.loose)} ({selectedSummary.product.bottlesPerCase} bottles/case)
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="qa-cases" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                      Number of Cases
                    </label>
                    <input
                      id="qa-cases"
                      type="number"
                      min={0}
                      {...txForm.register('cases', { valueAsNumber: true })}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    {txForm.formState.errors.cases && (
                      <p className="text-xs text-[#DC2626] mt-1">{txForm.formState.errors.cases.message}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="qa-loose" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                      Extra Loose Bottles
                    </label>
                    <input
                      id="qa-loose"
                      type="number"
                      min={0}
                      {...txForm.register('loose', { valueAsNumber: true })}
                      className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                {!stockValidation.valid && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-[#DC2626] dark:text-rose-300 border border-red-200 dark:border-red-900">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Not enough stock: you only have {formatStockLabel(selectedSummary?.closing.cases ?? 0, selectedSummary?.closing.loose ?? 0)}.</span>
                  </div>
                )}

                <div>
                  <label htmlFor="qa-party" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                    {quickAction?.type === 'purchase'
                      ? 'Supplier Name'
                      : isAdjustMode
                        ? 'Reason for Stock Change'
                        : 'Customer or Shop Name'}
                  </label>
                  <input
                    id="qa-party"
                    type="text"
                    {...txForm.register('partyName')}
                    className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  {txForm.formState.errors.partyName && (
                    <p className="text-xs text-[#DC2626] mt-1">{txForm.formState.errors.partyName.message}</p>
                  )}
                </div>

                {!isAdjustMode && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="qa-bill" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                        Bill Number (Optional)
                      </label>
                      <input
                        id="qa-bill"
                        type="text"
                        placeholder="e.g. INV-8845"
                        {...txForm.register('billNo')}
                        className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label htmlFor="qa-vehicle" className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5">
                        Vehicle Number (Optional)
                      </label>
                      <input
                        id="qa-vehicle"
                        type="text"
                        placeholder="e.g. TS-09-TR-4821"
                        {...txForm.register('vehicleRef')}
                        className="w-full h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      {isAdjustMode ? 'Stock Value Change' : 'Total Amount'}
                    </p>
                    <p className="text-lg font-bold font-mono-tabular text-[#172554] dark:text-blue-300">
                      {formatINR(estimatedTotal)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!stockValidation.valid}
                      className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save Entry</span>
                    </button>
                  </div>
                </div>
                  </form>
                )}
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
