'use client';

import { useQuery } from 'react-query';
import { 
  ChartBarIcon, 
  ShieldCheckIcon, 
  ExclamationTriangleIcon, 
  ClockIcon,
  PlayIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { OperationsStats } from './operations/OperationsStats';
import { RecentActivity } from './overview/RecentActivity';
import { VulnerabilityChart } from './overview/VulnerabilityChart';
import { QuickActions } from './overview/QuickActions';

export function Overview() {
  const { data: stats } = useQuery(
    'overview-stats',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        totalOperations: 24,
        runningOperations: 3,
        completedOperations: 18,
        failedOperations: 3,
        totalVulnerabilities: 156,
        criticalVulnerabilities: 12,
        highVulnerabilities: 34,
        mediumVulnerabilities: 67,
        lowVulnerabilities: 43,
        avgScanTime: '2.5 hours',
        successRate: 85.7,
      };
    }
  );

  const { data: recentActivity = [] } = useQuery(
    'recent-activity',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return [
        {
          id: '1',
          type: 'scan_completed',
          message: 'Web application scan completed for example.com',
          timestamp: '2024-01-15T10:30:00Z',
          severity: 'info',
        },
        {
          id: '2',
          type: 'vulnerability_found',
          message: 'Critical SQL injection vulnerability found',
          timestamp: '2024-01-15T10:25:00Z',
          severity: 'critical',
        },
        {
          id: '3',
          type: 'scan_started',
          message: 'Network reconnaissance started for 192.168.1.0/24',
          timestamp: '2024-01-15T09:45:00Z',
          severity: 'info',
        },
        {
          id: '4',
          type: 'scan_failed',
          message: 'API security test failed for api.example.com',
          timestamp: '2024-01-15T09:30:00Z',
          severity: 'error',
        },
      ];
    }
  );

  if (!stats) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome to Hera Red Teaming</h1>
        <p className="mt-2 text-primary-100">
          Your comprehensive red teaming operations dashboard
        </p>
        <div className="mt-4 flex items-center space-x-6">
          <div className="flex items-center">
            <ShieldCheckIcon className="h-5 w-5 mr-2" />
            <span className="text-sm">24 Active Operations</span>
          </div>
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
            <span className="text-sm">156 Vulnerabilities Found</span>
          </div>
          <div className="flex items-center">
            <ClockIcon className="h-5 w-5 mr-2" />
            <span className="text-sm">2.5h Avg Scan Time</span>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <OperationsStats stats={stats} />

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <VulnerabilityChart />
        <RecentActivity activities={recentActivity} />
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* System Status */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">System Status</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-success-500 mr-3"></div>
                <span className="text-sm font-medium text-gray-700">MCP Server</span>
              </div>
              <span className="text-sm text-success-600 font-medium">Online</span>
            </div>
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-success-500 mr-3"></div>
                <span className="text-sm font-medium text-gray-700">Burp Suite</span>
              </div>
              <span className="text-sm text-success-600 font-medium">Connected</span>
            </div>
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-warning-500 mr-3"></div>
                <span className="text-sm font-medium text-gray-700">OWASP ZAP</span>
              </div>
              <span className="text-sm text-warning-600 font-medium">Starting</span>
            </div>
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-success-500 mr-3"></div>
                <span className="text-sm font-medium text-gray-700">AI Providers</span>
              </div>
              <span className="text-sm text-success-600 font-medium">Available</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
