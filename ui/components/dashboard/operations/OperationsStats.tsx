'use client';

import { ChartBarIcon, ExclamationTriangleIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

interface OperationsStatsProps {
  stats: {
    total: number;
    running: number;
    completed: number;
    failed: number;
    totalVulnerabilities: number;
    criticalVulnerabilities: number;
    highVulnerabilities: number;
    mediumVulnerabilities: number;
    lowVulnerabilities: number;
  };
}

export function OperationsStats({ stats }: OperationsStatsProps) {
  const statCards = [
    {
      name: 'Total Operations',
      value: stats.total,
      icon: ChartBarIcon,
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
    },
    {
      name: 'Running',
      value: stats.running,
      icon: ExclamationTriangleIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      name: 'Completed',
      value: stats.completed,
      icon: CheckCircleIcon,
      color: 'text-success-600',
      bgColor: 'bg-success-100',
    },
    {
      name: 'Failed',
      value: stats.failed,
      icon: XCircleIcon,
      color: 'text-danger-600',
      bgColor: 'bg-danger-100',
    },
  ];

  const vulnerabilityStats = [
    {
      name: 'Critical',
      value: stats.criticalVulnerabilities,
      color: 'text-danger-600',
      bgColor: 'bg-danger-100',
    },
    {
      name: 'High',
      value: stats.highVulnerabilities,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      name: 'Medium',
      value: stats.mediumVulnerabilities,
      color: 'text-warning-600',
      bgColor: 'bg-warning-100',
    },
    {
      name: 'Low',
      value: stats.lowVulnerabilities,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Operations Overview */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <div key={stat.name} className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-3 rounded-md ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Vulnerability Breakdown */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Vulnerability Summary</h3>
          <p className="mt-1 text-sm text-gray-500">
            Total vulnerabilities found: {stats.totalVulnerabilities}
          </p>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {vulnerabilityStats.map((stat) => (
              <div key={stat.name} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full ${stat.bgColor} mr-3`}></div>
                  <span className="text-sm font-medium text-gray-700">{stat.name}</span>
                </div>
                <span className={`text-lg font-semibold ${stat.color}`}>{stat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <button className="btn btn-primary">
              <PlayIcon className="h-4 w-4 mr-2" />
              Start Web Scan
            </button>
            <button className="btn btn-secondary">
              <ChartBarIcon className="h-4 w-4 mr-2" />
              Generate Report
            </button>
            <button className="btn btn-secondary">
              <ExclamationTriangleIcon className="h-4 w-4 mr-2" />
              View Alerts
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
