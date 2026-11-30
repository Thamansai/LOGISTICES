import { useState } from 'react';
import { ProductStockSheetTable } from '../shared/ProductStockSheetTable';
import { ActivityTimeline } from './ActivityTimeline';
import { KpiGrid } from './KpiGrid';
import { PurchaseVsSalesChart } from './PurchaseVsSalesChart';
import { RecentTransactionsTable } from './RecentTransactionsTable';
import { SalesPerformanceChart } from './SalesPerformanceChart';
import { StockOverviewCard } from './StockOverviewCard';
import { WelcomeHeader, type DashboardSubTab } from './WelcomeHeader';

export function DashboardView() {
  const [activeTab, setActiveTab] = useState<DashboardSubTab>('overview');

  return (
    <div className="space-y-6">
      <WelcomeHeader activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === 'overview' && (
        <>
          <KpiGrid />

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <SalesPerformanceChart />
            <PurchaseVsSalesChart />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-6 flex">
              <div className="w-full flex flex-col">
                <StockOverviewCard />
              </div>
            </div>
            <div className="xl:col-span-6 flex">
              <div className="w-full flex flex-col">
                <ActivityTimeline />
              </div>
            </div>
          </div>

          <ProductStockSheetTable />

          <RecentTransactionsTable limitRows={6} />
        </>
      )}

      {activeTab === 'stock_health' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-5">
              <StockOverviewCard />
            </div>
            <div className="xl:col-span-7">
              <ActivityTimeline />
            </div>
          </div>

          <ProductStockSheetTable />
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="space-y-5">
          <RecentTransactionsTable />
        </div>
      )}
    </div>
  );
}
