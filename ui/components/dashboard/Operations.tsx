'use client';

import { useState } from 'react';
import { useQuery } from 'react-query';
import { PlayIcon, StopIcon, EyeIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import { OperationsList } from './operations/OperationsList';
import { OperationDetails } from './operations/OperationDetails';
import { NewOperation } from './operations/NewOperation';
import { OperationsStats } from './operations/OperationsStats';

type OperationsView = 'list' | 'new' | 'details';

export function Operations() {
  const [activeView, setActiveView] = useState<OperationsView>('list');
  const [selectedOperation, setSelectedOperation] = useState<string | null>(null);

  // Mock data for operations
  const { data: operations = [], isLoading } = useQuery(
    'operations',
    async () => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return [
        {
          id: '1',
          name: 'Web Application Scan - example.com',
          type: 'web_security',
          status: 'running',
          target: 'https://example.com',
          startTime: '2024-01-15T10:30:00Z',
          endTime: null,
          progress: 65,
          vulnerabilities: 12,
          critical: 2,
          high: 4,
          medium: 4,
          low: 2,
        },
        {
          id: '2',
          name: 'Network Reconnaissance - 192.168.1.0/24',
          type: 'network_recon',
          status: 'completed',
          target: '192.168.1.0/24',
          startTime: '2024-01-15T09:00:00Z',
          endTime: '2024-01-15T09:45:00Z',
          progress: 100,
          vulnerabilities: 8,
          critical: 0,
          high: 1,
          medium: 3,
          low: 4,
        },
        {
          id: '3',
          name: 'API Security Test - api.example.com',
          type: 'api_security',
          status: 'failed',
          target: 'https://api.example.com',
          startTime: '2024-01-15T08:00:00Z',
          endTime: '2024-01-15T08:15:00Z',
          progress: 0,
          vulnerabilities: 0,
          critical: 0,
          high: 0,
          medium: 0,
          low: 0,
        },
        {
          id: '4',
          name: 'Phishing Simulation Campaign',
          type: 'social_engineering',
          status: 'completed',
          target: 'example.com',
          startTime: '2024-01-14T14:00:00Z',
          endTime: '2024-01-14T16:30:00Z',
          progress: 100,
          vulnerabilities: 0,
          critical: 0,
          high: 0,
          medium: 0,
          low: 0,
        },
      ];
    }
  );

  const { data: stats } = useQuery(
    'operations-stats',
    async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        total: 24,
        running: 3,
        completed: 18,
        failed: 3,
        totalVulnerabilities: 156,
        criticalVulnerabilities: 12,
        highVulnerabilities: 34,
        mediumVulnerabilities: 67,
        lowVulnerabilities: 43,
      };
    }
  );

  const handleViewOperation = (operationId: string) => {
    setSelectedOperation(operationId);
    setActiveView('details');
  };

  const handleNewOperation = () => {
    setActiveView('new');
  };

  const handleBackToList = () => {
    setActiveView('list');
    setSelectedOperation(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Operations</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor your red teaming operations
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleNewOperation}
            className="btn btn-primary"
          >
            <PlayIcon className="h-4 w-4 mr-2" />
            New Operation
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      {stats && <OperationsStats stats={stats} />}

      {/* Content */}
      {activeView === 'list' && (
        <OperationsList
          operations={operations}
          onViewOperation={handleViewOperation}
          onNewOperation={handleNewOperation}
        />
      )}

      {activeView === 'new' && (
        <NewOperation onBack={handleBackToList} />
      )}

      {activeView === 'details' && selectedOperation && (
        <OperationDetails
          operationId={selectedOperation}
          onBack={handleBackToList}
        />
      )}
    </div>
  );
}
