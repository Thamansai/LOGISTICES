import { flexRender, type SortingState } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getSortedRowModel,
  legacyCreateColumnHelper,
  type LegacyColumnDef,
  useLegacyTable,
} from '@tanstack/react-table/legacy';
import { ArrowUpDown, Eye, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLogistics } from '../../context/LogisticsContext';
import { formatDisplayDate, formatINR, formatStockLabel } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import type { TransactionRecord, TransactionType } from '../../types/logistics';
import { StatusBadge } from '../shared/StatusBadge';

const columnHelper = legacyCreateColumnHelper<TransactionRecord>();

const TYPE_LABELS: Record<TransactionType, string> = {
  sale: 'Sale',
  purchase: 'Purchase',
  return: 'Return',
  damage: 'Damage',
  adjustment: 'Adjustment',
};

export function RecentTransactionsTable({ limitRows }: { limitRows?: number }) {
  const { transactions, setSelectedTransaction } = useLogistics();
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.referenceNo.toLowerCase().includes(q) ||
        tx.partyName.toLowerCase().includes(q) ||
        (tx.billNo && tx.billNo.toLowerCase().includes(q)) ||
        tx.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
    return limitRows ? list.slice(0, limitRows) : list;
  }, [transactions, typeFilter, searchQuery, limitRows]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<LegacyColumnDef<TransactionRecord, any>[]>(
    () => [
      columnHelper.accessor('referenceNo', {
        header: 'Bill / Ref',
        cell: (info) => (
          <div className="font-mono-tabular whitespace-nowrap">
            <p className="text-[13px] font-semibold text-[#172554] dark:text-blue-300">
              {info.getValue()}
            </p>
            {info.row.original.billNo && (
              <p className="text-[11px] text-[#64748B]">{info.row.original.billNo}</p>
            )}
          </div>
        ),
      }),
      columnHelper.accessor('date', {
        header: 'Date',
        cell: (info) => (
          <div className="tabular-nums whitespace-nowrap">
            <p className="text-[13px] text-[#111827] dark:text-slate-200">
              {formatDisplayDate(info.getValue())}
            </p>
            <p className="text-[11px] text-[#64748B]">{info.row.original.timestamp}</p>
          </div>
        ),
      }),
      columnHelper.accessor((row) => row.items[0]?.productName ?? 'Item', {
        id: 'product',
        header: 'Product & Customer / Supplier',
        cell: (info) => {
          const row = info.row.original;
          const extra = row.items.length > 1 ? ` +${row.items.length - 1} more` : '';
          return (
            <div className="max-w-[240px]">
              <p className="text-[13px] font-medium text-[#111827] dark:text-slate-100 truncate">
                {info.getValue()}
                {extra && <span className="text-[#64748B] font-normal">{extra}</span>}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                {row.partyName}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('type', {
        header: 'Type',
        cell: (info) => <StatusBadge label={TYPE_LABELS[info.getValue() as TransactionType]} />,
      }),
      columnHelper.accessor('totalCases', {
        header: 'Quantity',
        cell: (info) => (
          <span className="text-[13px] font-mono-tabular text-[#111827] dark:text-slate-200 whitespace-nowrap">
            {formatStockLabel(info.getValue(), info.row.original.totalLoose)}
          </span>
        ),
      }),
      columnHelper.accessor('totalAmount', {
        header: () => <span className="block text-right">Amount</span>,
        cell: (info) => (
          <span className="block text-right text-[13px] font-semibold font-mono-tabular text-[#111827] dark:text-slate-100 whitespace-nowrap">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => <StatusBadge label={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: (info) => (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSelectedTransaction(info.row.original)}
              aria-label={`View details for ${info.row.original.referenceNo}`}
              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] hover:text-[#2563EB] text-xs font-medium text-[#111827] dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View</span>
            </button>
          </div>
        ),
      }),
    ],
    [setSelectedTransaction],
  );

  const table = useLegacyTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
      <div className="p-5 sm:px-6 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827] dark:text-slate-100">
            Recent Sales &amp; Stock History
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Click View on any row to see the full product and price details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bill, product, or name..."
              aria-label="Filter recent history"
              className="h-9 pl-8 pr-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="inline-flex p-0.5 rounded-xl bg-[#F3F6FA] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'sale', label: 'Sales' },
                { id: 'purchase', label: 'Bought' },
                { id: 'return', label: 'Returns' },
                { id: 'damage', label: 'Damaged' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
                  typeFilter === t.id
                    ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827]',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-[#E2E8F0] dark:border-slate-800"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-xs font-semibold text-[#64748B] dark:text-slate-400 whitespace-nowrap"
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-slate-100"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#64748B]">
                  No transactions match the selected filter.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="h-[54px] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2.5 text-[13px] align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
