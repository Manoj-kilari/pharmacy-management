import { useState } from 'react';
import type { View } from '../types';
import { PharmacyProvider } from '../context/PharmacyContext';
import { Sidebar } from './Sidebar';
import { Dashboard } from './Dashboard';
import { Inventory } from './Inventory';
import { StockAlerts } from './StockAlerts';
import { Prescriptions } from './Prescriptions';
import { Billing } from './Billing';
import { SalesReports } from './SalesReports';
import './Layout.css';

function AppContent() {
  const [view, setView] = useState<View>('dashboard');

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <Dashboard onNavigate={setView} />;
      case 'inventory':
        return <Inventory />;
      case 'alerts':
        return <StockAlerts />;
      case 'prescriptions':
        return <Prescriptions />;
      case 'billing':
        return <Billing />;
      case 'reports':
        return <SalesReports />;
    }
  };

  return (
    <div className="layout">
      <Sidebar currentView={view} onNavigate={setView} />
      <main className="main-content">{renderView()}</main>
    </div>
  );
}

export function App() {
  return (
    <PharmacyProvider>
      <AppContent />
    </PharmacyProvider>
  );
}
