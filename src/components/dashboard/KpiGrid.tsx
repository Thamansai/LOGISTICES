import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  IndianRupee,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { useLogistics } from '../../context/LogisticsContext';
import {
  buildChartSeriesFromTransactions,
  computeSalesVolumeAndIncome,
  getWarrantyStatus,
} from '../../lib/calculations/inventory';
import { formatCompactINR, formatINR, formatNumberIN } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import { AnimatedNumber } from '../shared/AnimatedNumber';

export function KpiGrid() {
  const {
    dateRange,
    transactions,
    inventorySummaries,
    warranties,
    setActiveRoute,
    setWarrantyFilterTab,
  } = useLogistics();

  const metrics = useMemo(() => {
    const todayDate = '2026-11-30';
    const filterDates = (txDate: string) => {
      if (dateRange === 'today') return txDate === todayDate;
      if (dateRange === '7d') return txDate >= '2026-11-24' && txDate <= todayDate;
      return true;
    };

    const filteredTx = transactions.filter((t) => filterDates(t.date));
    const salesStats = computeSalesVolumeAndIncome(filteredTx);
    const chartPoints = buildChartSeriesFromTransactions(filteredTx, 'daily');

    const totalClosingCases = inventorySummaries.reduce((s, i) => s + i.closing.cases, 0);
    const totalClosingLoose = inventorySummaries.reduce((s, i) => s + i.closing.loose, 0);
    const totalValuation = inventorySummaries.reduce((s, i) => s + i.stockValueINR, 0);

    const enrichedWarranties = warranties.map((w) => ({
      ...w,
      status: getWarrantyStatus(w.expiryDate, todayDate),
    }));
    const activeWarranties = enrichedWarranties.filter((w) => w.status !== 'Expired');
    const expiringSoonCount = enrichedWarranties.filter((w) => w.status === 'Expiring Soon').length;
    const expiredWarranties = enrichedWarranties.filter((w) => w.status === 'Expired');

    const lowStockList = inventorySummaries.filter(
      (i) => i.status === 'Low Stock' || i.status === 'Out of Stock',
    );
    const healthyStockCount = Math.max(0, inventorySummaries.length - lowStockList.length);

    const periodPrefix =
      dateRange === 'today'
        ? "Today's"
        : dateRange === '7d'
          ? '7-Day'
          : dateRange === '30d'
            ? '30-Day'
            : '1-Year';

    const incomeSpark =
      chartPoints.length >= 2 ? chartPoints.map((p) => p.netSales) : [];

    const netMarginPct =
      salesStats.grossIncome > 0
        ? Math.min(100, Math.max(0, Math.round((salesStats.netIncome / salesStats.grossIncome) * 100)))
        : 0;

    const totalWarrantyBatches = activeWarranties.length + expiredWarranties.length;
    const activeWarrantyPct =
      totalWarrantyBatches > 0 ? Math.round((activeWarranties.length / totalWarrantyBatches) * 100) : 0;
    const expiredWarrantyPct =
      totalWarrantyBatches > 0 ? Math.round((expiredWarranties.length / totalWarrantyBatches) * 100) : 0;

    const lowStockPct =
      inventorySummaries.length > 0
        ? Math.round((lowStockList.length / inventorySummaries.length) * 100)
        : 0;

    const healthyStockPct =
      inventorySummaries.length > 0
        ? Math.round((healthyStockCount / inventorySummaries.length) * 100)
        : 0;

    return {
      periodPrefix,
      salesCases: salesStats.totalCasesSold,
      salesLoose: salesStats.totalLooseSold,
      salesCount: salesStats.salesOrderCount,
      grossIncome: salesStats.grossIncome,
      netIncome: salesStats.netIncome,
      netMarginPct,
      totalClosingCases,
      totalClosingLoose,
      totalValuation,
      inWarrantyCount: activeWarranties.length,
      inWarrantyCases: activeWarranties.reduce((s, w) => s + w.casesCovered, 0),
      expiringSoonCount,
      expiredCount: expiredWarranties.length,
      expiredCases: expiredWarranties.reduce((s, w) => s + w.casesCovered, 0),
      lowStockCount: lowStockList.length,
      healthyStockCount,
      activeWarrantyPct,
      expiredWarrantyPct,
      lowStockPct,
      healthyStockPct,
      incomeSpark,
    };
  }, [dateRange, transactions, inventorySummaries, warranties]);

  const showLoosePrimary = metrics.salesCases === 0 && metrics.salesLoose > 0;

  const cards = [
    {
      id: 'sales-volume',
      title: `${metrics.periodPrefix} Sales Volume`,
      value: showLoosePrimary ? metrics.salesLoose : metrics.salesCases,
      formatter: (v: number) =>
        showLoosePrimary
          ? `${formatNumberIN(Math.round(v))} btl`
          : `${formatNumberIN(Math.round(v))} cs`,
      subtext: showLoosePrimary
        ? `Loose bottles sold · ${metrics.salesCount} ${metrics.salesCount === 1 ? 'bill' : 'bills'}`
        : `+ ${metrics.salesLoose} loose bottles · ${metrics.salesCount} ${metrics.salesCount === 1 ? 'sale' : 'sales'}`,
      delta: `${metrics.salesCount} ${metrics.salesCount === 1 ? 'bill' : 'bills'} recorded`,
      footerHint: 'View sales & income',
      trend: metrics.salesCases > 0 || metrics.salesLoose > 0 ? ('up' as const) : ('neutral' as const),
      icon: TrendingUp,
      accentColor: '#2563EB',
      softBg: 'bg-[#EFF6FF] dark:bg-blue-950/50',
      meterPct: metrics.salesCount > 0 ? Math.min(100, metrics.salesCount * 20) : 0,
      meterLabel: metrics.salesCount > 0 ? `${metrics.salesCount} active orders` : 'Awaiting first sale',
      spark: [] as number[],
      onClick: () => setActiveRoute('sales'),
    },
    {
      id: 'income',
      title: `${metrics.periodPrefix} Income`,
      value: metrics.netIncome,
      formatter: (v: number) => formatINR(Math.round(v)),
      subtext: `Total billed ${formatINR(Math.round(metrics.grossIncome))} (after returns)`,
      delta: metrics.netIncome > 0 ? `${metrics.netMarginPct}% net kept` : 'No sales yet',
      footerHint: 'View income breakdown',
      trend: metrics.netIncome > 0 ? ('up' as const) : ('neutral' as const),
      icon: IndianRupee,
      accentColor: '#16A34A',
      softBg: 'bg-emerald-50 dark:bg-emerald-950/40',
      meterPct: metrics.netMarginPct,
      meterLabel: metrics.grossIncome > 0 ? `${metrics.netMarginPct}% net realization` : 'No sales billed',
      spark: metrics.incomeSpark,
      onClick: () => setActiveRoute('sales'),
    },
    {
      id: 'total-stock',
      title: 'Total Stock',
      value: metrics.totalClosingCases,
      formatter: (v: number) => `${formatNumberIN(Math.round(v))} cs`,
      subtext: `+ ${formatNumberIN(metrics.totalClosingLoose)} loose · Worth ${formatCompactINR(metrics.totalValuation)}`,
      delta: `${inventorySummaries.length} ${inventorySummaries.length === 1 ? 'product' : 'products'}`,
      footerHint: 'Edit or adjust stock',
      trend: 'neutral' as const,
      icon: Boxes,
      accentColor: '#2563EB',
      softBg: 'bg-slate-100 dark:bg-slate-800',
      meterPct: metrics.healthyStockPct,
      meterLabel:
        inventorySummaries.length > 0
          ? `${metrics.healthyStockCount}/${inventorySummaries.length} healthy`
          : 'No products',
      spark: [] as number[],
      onClick: () => setActiveRoute('inventory'),
    },
    {
      id: 'in-warranties',
      title: 'Stock in Warranties',
      value: metrics.inWarrantyCount,
      formatter: (v: number) => `${Math.round(v)} ${Math.round(v) === 1 ? 'Batch' : 'Batches'}`,
      subtext: `${formatNumberIN(metrics.inWarrantyCases)} cases covered · ${metrics.expiringSoonCount} ending soon`,
      delta: metrics.inWarrantyCount > 0 ? 'Active cover' : 'None added',
      footerHint: 'View active warranties',
      trend: metrics.inWarrantyCount > 0 ? ('up' as const) : ('neutral' as const),
      icon: ShieldCheck,
      accentColor: '#16A34A',
      softBg: 'bg-emerald-50 dark:bg-emerald-950/40',
      meterPct: metrics.activeWarrantyPct,
      meterLabel:
        metrics.inWarrantyCount > 0 ? `${metrics.activeWarrantyPct}% active` : 'No batches',
      spark: [] as number[],
      onClick: () => {
        setWarrantyFilterTab('in_warranty');
        setActiveRoute('warranty');
      },
    },
    {
      id: 'expired-warranties',
      title: 'Expired Warranties',
      value: metrics.expiredCount,
      formatter: (v: number) => `${Math.round(v)} ${Math.round(v) === 1 ? 'Batch' : 'Batches'}`,
      subtext: `${formatNumberIN(metrics.expiredCases)} cases past warranty end date`,
      delta: metrics.expiredCount > 0 ? 'Needs attention' : 'None expired',
      footerHint: 'View expired list',
      trend: metrics.expiredCount > 0 ? ('down' as const) : ('neutral' as const),
      icon: ShieldAlert,
      accentColor: '#DC2626',
      softBg: 'bg-red-50 dark:bg-red-950/40',
      meterPct: metrics.expiredWarrantyPct,
      meterLabel:
        metrics.expiredCount > 0 ? `${metrics.expiredWarrantyPct}% expired` : '0 expired',
      spark: [] as number[],
      onClick: () => {
        setWarrantyFilterTab('expired');
        setActiveRoute('warranty');
      },
    },
    {
      id: 'low-stock',
      title: 'Low-Stock Products',
      value: metrics.lowStockCount,
      formatter: (v: number) => `${Math.round(v)} ${Math.round(v) === 1 ? 'Item' : 'Items'}`,
      subtext:
        inventorySummaries.length === 0
          ? 'Add products to track stock levels'
          : metrics.lowStockCount === 0
            ? 'All items above minimum level'
            : 'Running low · Add or buy more stock',
      delta: metrics.lowStockCount > 0 ? 'Reorder soon' : 'All clear',
      footerHint: 'Open stock list',
      trend: metrics.lowStockCount > 0 ? ('down' as const) : ('neutral' as const),
      icon: AlertTriangle,
      accentColor: '#D97706',
      softBg: 'bg-amber-50 dark:bg-amber-950/40',
      meterPct: metrics.lowStockPct,
      meterLabel:
        inventorySummaries.length > 0
          ? `${metrics.lowStockCount} of ${inventorySummaries.length} low`
          : 'Add products first',
      spark: [] as number[],
      onClick: () => setActiveRoute('inventory'),
    },
  ];

  return (
    <section aria-label="Business Summary Cards" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        const hasSpark = card.spark.length >= 2;
        const sparkData = card.spark.map((val, i) => ({ idx: i, val }));

        return (
          <motion.button
            key={card.id}
            type="button"
            onClick={card.onClick}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}
            className="text-left bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_6px_18px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] font-medium text-[#64748B] dark:text-slate-400">
                {card.title}
              </span>
              <div
                className={cn(
                  'w-9 h-9 rounded-xl border border-[#E2E8F0]/80 dark:border-slate-700/80 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105',
                  card.softBg,
                )}
                style={{ color: card.accentColor }}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[28px] sm:text-[30px] font-bold tracking-tight text-[#111827] dark:text-white leading-none tabular-nums">
                  <AnimatedNumber value={card.value} formatter={card.formatter} />
                </div>
                <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 truncate tabular-nums">
                  {card.subtext}
                </p>
              </div>

              {hasSpark ? (
                <div className="w-20 h-10 shrink-0" aria-hidden="true">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData}>
                      <Area
                        type="monotone"
                        dataKey="val"
                        stroke={card.accentColor}
                        strokeWidth={2}
                        fill={card.accentColor}
                        fillOpacity={0.12}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="w-28 shrink-0 text-right" aria-hidden="true">
                  <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(card.meterPct > 0 ? 12 : 0, Math.min(100, card.meterPct))}%`,
                        backgroundColor: card.accentColor,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] text-[#64748B] dark:text-slate-400 truncate tabular-nums">
                    {card.meterLabel}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#E2E8F0]/70 dark:border-slate-800 flex items-center justify-between text-xs">
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-medium tabular-nums',
                  card.trend === 'up' && 'text-[#16A34A] dark:text-emerald-400',
                  card.trend === 'down' && 'text-[#DC2626] dark:text-rose-400',
                  card.trend === 'neutral' && 'text-[#64748B] dark:text-slate-400',
                )}
              >
                {card.trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
                <span>{card.delta}</span>
              </span>
              <span className="text-[11px] text-[#2563EB] dark:text-blue-400 font-medium inline-flex items-center gap-1">
                <span>{card.footerHint}</span>
                <ArrowRight className="w-3 h-3 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </motion.button>
        );
      })}
    </section>
  );
}
