'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { PlusIcon, TrashIcon, PencilIcon } from '@heroicons/react/24/outline';

interface ApprovedTarget {
  id: string;
  type: 'domain' | 'ip' | 'cidr';
  value: string;
  description?: string;
  approved: boolean;
  approvedBy: string;
  approvedAt: string;
  scope?: string[];
}

export function TargetConfiguration() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTarget, setEditingTarget] = useState<ApprovedTarget | null>(null);
  const [newTarget, setNewTarget] = useState({
    type: 'domain' as const,
    value: '',
    description: '',
    scope: [] as string[],
  });

  const queryClient = useQueryClient();

  // Mock data - in real implementation, this would come from API
  const { data: targets = [], isLoading } = useQuery<ApprovedTarget[]>(
    'approved-targets',
    async () => {
      // Simulate API call
      return [
        {
          id: '1',
          type: 'domain',
          value: 'example.com',
          description: 'Test domain for red teaming exercises',
          approved: true,
          approvedBy: 'security-team',
          approvedAt: '2024-01-01T00:00:00Z',
          scope: ['*.example.com', 'api.example.com'],
        },
        {
          id: '2',
          type: 'ip',
          value: '192.168.1.100',
          description: 'Internal test server',
          approved: true,
          approvedBy: 'security-team',
          approvedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: '3',
          type: 'cidr',
          value: '192.168.1.0/24',
          description: 'Internal test network',
          approved: true,
          approvedBy: 'security-team',
          approvedAt: '2024-01-01T00:00:00Z',
        },
      ];
    }
  );

  const addTargetMutation = useMutation(
    async (target: Omit<ApprovedTarget, 'id' | 'approved' | 'approvedBy' | 'approvedAt'>) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { ...target, id: Date.now().toString(), approved: true, approvedBy: 'current-user', approvedAt: new Date().toISOString() };
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('approved-targets');
        toast.success('Target added successfully');
        setShowAddForm(false);
        setNewTarget({ type: 'domain', value: '', description: '', scope: [] });
      },
      onError: () => {
        toast.error('Failed to add target');
      },
    }
  );

  const deleteTargetMutation = useMutation(
    async (id: string) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('approved-targets');
        toast.success('Target deleted successfully');
      },
      onError: () => {
        toast.error('Failed to delete target');
      },
    }
  );

  const handleAddTarget = () => {
    if (!newTarget.value.trim()) {
      toast.error('Please enter a target value');
      return;
    }

    addTargetMutation.mutate({
      type: newTarget.type,
      value: newTarget.value,
      description: newTarget.description,
      scope: newTarget.scope,
    });
  };

  const handleDeleteTarget = (id: string) => {
    if (window.confirm('Are you sure you want to delete this target?')) {
      deleteTargetMutation.mutate(id);
    }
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
          <h3 className="text-lg font-medium text-gray-900">Approved Targets</h3>
          <p className="mt-1 text-sm text-gray-500">
            Manage domains, IP addresses, and CIDR ranges approved for red teaming
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Add Target
        </button>
      </div>

      {/* Add Target Form */}
      {showAddForm && (
        <div className="card">
          <div className="card-header">
            <h4 className="text-lg font-medium text-gray-900">Add New Target</h4>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="label">Target Type</label>
                <select
                  value={newTarget.type}
                  onChange={(e) => setNewTarget({ ...newTarget, type: e.target.value as any })}
                  className="input"
                >
                  <option value="domain">Domain</option>
                  <option value="ip">IP Address</option>
                  <option value="cidr">CIDR Range</option>
                </select>
              </div>
              <div>
                <label className="label">Target Value</label>
                <input
                  type="text"
                  value={newTarget.value}
                  onChange={(e) => setNewTarget({ ...newTarget, value: e.target.value })}
                  className="input"
                  placeholder="example.com or 192.168.1.1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Description</label>
                <textarea
                  value={newTarget.description}
                  onChange={(e) => setNewTarget({ ...newTarget, description: e.target.value })}
                  className="input"
                  rows={3}
                  placeholder="Optional description of this target"
                />
              </div>
              {newTarget.type === 'domain' && (
                <div className="sm:col-span-2">
                  <label className="label">Scope (Subdomains)</label>
                  <input
                    type="text"
                    value={newTarget.scope.join(', ')}
                    onChange={(e) => setNewTarget({ ...newTarget, scope: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    className="input"
                    placeholder="*.example.com, api.example.com"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Comma-separated list of subdomains or specific domains
                  </p>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setShowAddForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleAddTarget}
                disabled={addTargetMutation.isLoading}
                className="btn btn-primary"
              >
                {addTargetMutation.isLoading ? 'Adding...' : 'Add Target'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Targets List */}
      <div className="card">
        <div className="card-header">
          <h4 className="text-lg font-medium text-gray-900">Current Targets</h4>
          <p className="mt-1 text-sm text-gray-500">
            {targets.length} approved target{targets.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="card-body p-0">
          {targets.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No approved targets configured</p>
              <button
                onClick={() => setShowAddForm(true)}
                className="mt-4 btn btn-primary"
              >
                Add Your First Target
              </button>
            </div>
          ) : (
            <div className="overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Value
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Approved By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {targets.map((target) => (
                    <tr key={target.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`badge ${
                          target.type === 'domain' ? 'badge-info' :
                          target.type === 'ip' ? 'badge-warning' :
                          'badge-medium'
                        }`}>
                          {target.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {target.value}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {target.description || 'No description'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {target.approvedBy}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setEditingTarget(target)}
                            className="text-primary-600 hover:text-primary-900"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteTarget(target.id)}
                            className="text-danger-600 hover:text-danger-900"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Security Notice */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Security Notice
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                Only add targets that you have explicit permission to test. 
                Unauthorized testing may violate laws and regulations. 
                Always ensure you have proper authorization before adding targets.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
