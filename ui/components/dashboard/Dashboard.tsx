'use client';

import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Overview } from './Overview';
import { Deployment } from './Deployment';
import { Configuration } from './Configuration';
import { Operations } from './Operations';
import { Reports } from './Reports';
import { Settings } from './Settings';

type DashboardTab = 'overview' | 'deployment' | 'configuration' | 'operations' | 'reports' | 'settings';

export function Dashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <Overview />;
      case 'deployment':
        return <Deployment />;
      case 'configuration':
        return <Configuration />;
      case 'operations':
        return <Operations />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      
      <div className="lg:pl-64">
        <Header 
          onMenuClick={() => setSidebarOpen(true)}
          activeTab={activeTab}
        />
        
        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
