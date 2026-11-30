import { MotionConfig } from 'motion/react';
import { DashboardView } from './components/dashboard/DashboardView';
import { AppShell } from './components/layout/AppShell';
import { ModuleStagePreview } from './components/pages/ModuleStagePreview';
import { SalesIncomePage } from './components/pages/SalesIncomePage';
import { StockCatalogPage } from './components/pages/StockCatalogPage';
import { WarrantyManagementPage } from './components/pages/WarrantyManagementPage';
import { LogisticsProvider, useLogistics } from './context/LogisticsContext';

function MainContentRouter() {
  const { activeRoute } = useLogistics();

  switch (activeRoute) {
    case 'dashboard':
      return <DashboardView />;
    case 'inventory':
    case 'products':
      return <StockCatalogPage />;
    case 'warranty':
      return <WarrantyManagementPage />;
    case 'sales':
      return <SalesIncomePage />;
    default:
      return <ModuleStagePreview />;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LogisticsProvider>
        <AppShell>
          <MainContentRouter />
        </AppShell>
      </LogisticsProvider>
    </MotionConfig>
  );
}
