import { Boxes, Download, Edit3, PackagePlus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import * as XLSX from 'xlsx';
import { useLogistics } from '../../context/LogisticsContext';
import { formatINR, formatNumberIN } from '../../lib/formatters/currency';
import type { SKUStockSummary } from '../../types/logistics';
import { StatusBadge } from './StatusBadge';

interface ProductStockSheetTableProps {
  items?: SKUStockSummary[];
  title?: string;
  subtitle?: string;
  showActions?: boolean;
  embedded?: boolean;
  onAdjust?: (item: SKUStockSummary) => void;
  onEdit?: (item: SKUStockSummary) => void;
  onDelete?: (item: SKUStockSummary) => void;
}

export function ProductStockSheetTable({
  items,
  title = 'Product-Wise Stock & Value Sheet',
  subtitle = 'Complete breakdown of case rate, opening, new, sold, bottle rate, damage, closing, and values',
  showActions = false,
  embedded = false,
  onAdjust,
  onEdit,
  onDelete,
}: ProductStockSheetTableProps) {
  const { inventorySummaries, openQuickAction } = useLogistics();
  const rows = items ?? inventorySummaries;

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        openCase: acc.openCase + r.opening.cases,
        openLoose: acc.openLoose + r.opening.loose,
        newCases: acc.newCases + r.purchased.cases,
        newLoose: acc.newLoose + r.purchased.loose,
        soldCases: acc.soldCases + r.sold.cases,
        soldLoose: acc.soldLoose + r.sold.loose,
        damageCases: acc.damageCases + r.damaged.cases,
        damageLoose: acc.damageLoose + r.damaged.loose,
        closeCase: acc.closeCase + r.closing.cases,
        closeLoose: acc.closeLoose + r.closing.loose,
        openingValue: acc.openingValue + r.openingValueINR,
        purchaseValue: acc.purchaseValue + r.purchaseValueINR,
        netSales: acc.netSales + r.netSalesINR,
        closingValue: acc.closingValue + r.stockValueINR,
      }),
      {
        openCase: 0,
        openLoose: 0,
        newCases: 0,
        newLoose: 0,
        soldCases: 0,
        soldLoose: 0,
        damageCases: 0,
        damageLoose: 0,
        closeCase: 0,
        closeLoose: 0,
        openingValue: 0,
        purchaseValue: 0,
        netSales: 0,
        closingValue: 0,
      },
    );
  }, [rows]);

  const handleExportSheet = () => {
    if (rows.length === 0) return;
    const exportRows = rows.map((r) => ({
      'Product Code': r.product.sku,
      Product: r.product.name,
      'Case Rate': r.product.purchaseCaseRate,
      'Sell Case Rate': r.product.sellingCaseRate,
      'Open Case': r.opening.cases,
      'Open Loose': r.opening.loose,
      'New Cases': r.purchased.cases,
      'New Loose': r.purchased.loose,
      'Sold Cases': r.sold.cases,
      'Sold Loose': r.sold.loose,
      Rate: r.product.sellingLooseRate,
      'Damage Cases': r.damaged.cases,
      'Close Case': r.closing.cases,
      'Close Loose': r.closing.loose,
      'Opening Value': r.openingValueINR,
      'Purchase Value': r.purchaseValueINR,
      'Net Sales': r.netSalesINR,
      'Closing Stock Value': r.stockValueINR,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Product Stock Sheet');
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    const bytes = out instanceof Uint8Array ? out : new Uint8Array(out as ArrayBuffer);
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Product_Stock_Value_Sheet.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className={
        embedded
          ? 'overflow-hidden'
          : 'bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden'
      }
    >
      <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            {title}
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rows.length > 0 && (
            <button
              type="button"
              onClick={handleExportSheet}
              className="h-9 px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:border-[#2563EB] text-xs font-medium text-[#111827] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Export Excel</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-[#E2E8F0] dark:border-slate-800 text-[10px] leading-tight font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wide">
              <th className="px-3 py-2.5 sticky left-0 bg-[#F8FAFC] dark:bg-slate-800 z-10 border-r border-[#E2E8F0]/70 dark:border-slate-800 min-w-[140px]">
                Product
              </th>
              <th className="px-2 py-2.5 text-right">Case<br />Rate</th>
              <th className="px-2 py-2.5 text-right">Open<br />Case</th>
              <th className="px-2 py-2.5 text-right">Open<br />Loose</th>
              <th className="px-2 py-2.5 text-right">New<br />Loose</th>
              <th className="px-2 py-2.5 text-right">Sold<br />Loose</th>
              <th className="px-2 py-2.5 text-right">Rate<br />(Btl)</th>
              <th className="px-2 py-2.5 text-right">Damage<br />Cases</th>
              <th className="px-2 py-2.5 text-right">Close<br />Case</th>
              <th className="px-2 py-2.5 text-right">Close<br />Loose</th>
              <th className="px-2 py-2.5 text-right">Opening<br />Value</th>
              <th className="px-2 py-2.5 text-right">Purchase<br />Value</th>
              <th className="px-2 py-2.5 text-right">Net<br />Sales</th>
              <th className="px-2 py-2.5 text-right">Closing<br />Stock Value</th>
              <th className="px-2 py-2.5">Status</th>
              {showActions && (
                <th className="px-3 py-2.5 text-right">Actions</th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={showActions ? 16 : 15} className="px-4 py-10 text-center">
                  <Boxes className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-medium text-[#111827] dark:text-slate-100">
                    No products added yet
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Add a product or import your Excel sheet to view Case Rate, Open/Close Stock, Sales, and Values here.
                  </p>
                  <button
                    type="button"
                    onClick={() => openQuickAction('product')}
                    className="mt-3 h-9 px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Product</span>
                  </button>
                </td>
              </tr>
            ) : (
              rows.map((item) => (
                <tr
                  key={item.product.id}
                  className="group hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-3 py-2.5 min-w-[140px] sticky left-0 bg-white dark:bg-slate-900 group-hover:bg-[#F8FAFC] dark:group-hover:bg-slate-800/40 z-10 border-r border-[#E2E8F0]/70 dark:border-slate-800 transition-colors">
                    <p className="text-xs font-semibold text-[#111827] dark:text-slate-100 leading-snug">
                      {item.product.name}
                    </p>
                    <p className="text-[10px] font-mono-tabular text-[#64748B]">
                      {item.product.sku} · {item.product.bottlesPerCase} btl
                      {item.product.storageLocation ? ` · ${item.product.storageLocation}` : ''}
                    </p>
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    <p className="text-xs font-semibold text-[#111827] dark:text-slate-100">
                      {formatINR(item.product.purchaseCaseRate)}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      Sell {formatINR(item.product.sellingCaseRate)}
                    </p>
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs text-[#111827] dark:text-slate-100 whitespace-nowrap">
                    {formatNumberIN(item.opening.cases)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs text-[#111827] dark:text-slate-100 whitespace-nowrap">
                    {formatNumberIN(item.opening.loose)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    <p className="text-xs font-medium text-[#2563EB]">
                      {formatNumberIN(item.purchased.loose)}
                    </p>
                    {item.purchased.cases > 0 && (
                      <p className="text-[10px] text-[#64748B]">
                        +{formatNumberIN(item.purchased.cases)} cs
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    <p className="text-xs font-medium text-[#172554] dark:text-blue-300">
                      {formatNumberIN(item.sold.loose)}
                    </p>
                    {item.sold.cases > 0 && (
                      <p className="text-[10px] text-[#64748B]">
                        {formatNumberIN(item.sold.cases)} cs
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    <p className="text-xs font-medium text-[#111827] dark:text-slate-100">
                      ₹{item.product.sellingLooseRate.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      Buy ₹{item.product.purchaseLooseRate.toFixed(2)}
                    </p>
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular whitespace-nowrap">
                    <p className="text-xs font-medium text-[#DC2626]">
                      {formatNumberIN(item.damaged.cases)}
                    </p>
                    {item.damaged.loose > 0 && (
                      <p className="text-[10px] text-[#64748B]">
                        +{formatNumberIN(item.damaged.loose)} btl
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs font-semibold text-[#172554] dark:text-blue-300 whitespace-nowrap">
                    {formatNumberIN(item.closing.cases)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs font-semibold text-[#172554] dark:text-blue-300 whitespace-nowrap">
                    {formatNumberIN(item.closing.loose)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs text-[#111827] dark:text-slate-100 whitespace-nowrap">
                    {formatINR(item.openingValueINR)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs text-[#2563EB] whitespace-nowrap">
                    {formatINR(item.purchaseValueINR)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs font-semibold text-[#16A34A] dark:text-emerald-400 whitespace-nowrap">
                    {formatINR(item.netSalesINR)}
                  </td>

                  <td className="px-2 py-2.5 text-right font-mono-tabular text-xs font-bold text-[#111827] dark:text-white whitespace-nowrap">
                    {formatINR(item.stockValueINR)}
                  </td>

                  <td className="px-2 py-2.5 whitespace-nowrap">
                    <StatusBadge label={item.status} />
                  </td>

                  {showActions && (
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {onAdjust && (
                          <button
                            type="button"
                            onClick={() => onAdjust(item)}
                            title={`Modify stock for ${item.product.name}`}
                            aria-label={`Modify stock for ${item.product.name}`}
                            className="w-7 h-7 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] inline-flex items-center justify-center transition-colors"
                          >
                            <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            title={`Edit ${item.product.name}`}
                            aria-label={`Edit ${item.product.name}`}
                            className="w-7 h-7 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] inline-flex items-center justify-center transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            title={`Delete ${item.product.name}`}
                            aria-label={`Delete ${item.product.name}`}
                            className="w-7 h-7 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#DC2626] hover:text-[#DC2626] inline-flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>

          {rows.length > 0 && (
            <tfoot>
              <tr className="bg-[#F8FAFC] dark:bg-slate-800/80 border-t-2 border-[#E2E8F0] dark:border-slate-700 text-xs font-bold font-mono-tabular text-[#172554] dark:text-white">
                <td className="px-3 py-2.5 sticky left-0 bg-[#F8FAFC] dark:bg-slate-800 z-10 border-r border-[#E2E8F0]/70 dark:border-slate-700 font-sans">
                  Total ({rows.length} {rows.length === 1 ? 'Product' : 'Products'})
                </td>
                <td className="px-2 py-2.5 text-right text-[#64748B]">—</td>
                <td className="px-2 py-2.5 text-right">{formatNumberIN(totals.openCase)}</td>
                <td className="px-2 py-2.5 text-right">{formatNumberIN(totals.openLoose)}</td>
                <td className="px-2 py-2.5 text-right text-[#2563EB]">
                  {formatNumberIN(totals.newLoose)}
                  {totals.newCases > 0 ? ` (+${totals.newCases} cs)` : ''}
                </td>
                <td className="px-2 py-2.5 text-right">
                  {formatNumberIN(totals.soldLoose)}
                  {totals.soldCases > 0 ? ` (${totals.soldCases} cs)` : ''}
                </td>
                <td className="px-2 py-2.5 text-right text-[#64748B]">—</td>
                <td className="px-2 py-2.5 text-right text-[#DC2626]">
                  {formatNumberIN(totals.damageCases)}
                </td>
                <td className="px-2 py-2.5 text-right">{formatNumberIN(totals.closeCase)}</td>
                <td className="px-2 py-2.5 text-right">{formatNumberIN(totals.closeLoose)}</td>
                <td className="px-2 py-2.5 text-right">{formatINR(totals.openingValue)}</td>
                <td className="px-2 py-2.5 text-right text-[#2563EB]">
                  {formatINR(totals.purchaseValue)}
                </td>
                <td className="px-2 py-2.5 text-right text-[#16A34A] dark:text-emerald-400">
                  {formatINR(totals.netSales)}
                </td>
                <td className="px-2 py-2.5 text-right">{formatINR(totals.closingValue)}</td>
                <td className="px-2 py-2.5" />
                {showActions && <td className="px-3 py-2.5" />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
