'use client';

import { useState } from 'react';
import { CloudIcon, ServerIcon, CubeIcon, CogIcon } from '@heroicons/react/24/outline';
import { DeploymentCard } from './deployment/DeploymentCard';
import { DockerDeployment } from './deployment/DockerDeployment';
import { KubernetesDeployment } from './deployment/KubernetesDeployment';
import { CloudDeployment } from './deployment/CloudDeployment';
import { LocalDeployment } from './deployment/LocalDeployment';

type DeploymentType = 'docker' | 'kubernetes' | 'cloud' | 'local';

export function Deployment() {
  const [selectedDeployment, setSelectedDeployment] = useState<DeploymentType | null>(null);

  const deploymentOptions = [
    {
      id: 'docker',
      name: 'Docker',
      description: 'Deploy using Docker containers for easy setup and portability',
      icon: CubeIcon,
      features: ['Containerized', 'Easy setup', 'Portable', 'Development friendly'],
      recommended: true,
    },
    {
      id: 'kubernetes',
      name: 'Kubernetes',
      description: 'Deploy on Kubernetes for production scalability and orchestration',
      icon: ServerIcon,
      features: ['Scalable', 'Production ready', 'Auto-scaling', 'High availability'],
      recommended: false,
    },
    {
      id: 'cloud',
      name: 'Cloud Deployment',
      description: 'Deploy on AWS, Azure, or GCP with managed services',
      icon: CloudIcon,
      features: ['Managed services', 'Auto-scaling', 'Global distribution', 'Enterprise grade'],
      recommended: false,
    },
    {
      id: 'local',
      name: 'Local Development',
      description: 'Run locally for development and testing',
      icon: CogIcon,
      features: ['Fast development', 'Easy debugging', 'No infrastructure', 'Quick setup'],
      recommended: false,
    },
  ];

  if (selectedDeployment) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {deploymentOptions.find(opt => opt.id === selectedDeployment)?.name} Deployment
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Configure and deploy your Hera Red Teaming Server
            </p>
          </div>
          <button
            onClick={() => setSelectedDeployment(null)}
            className="btn btn-secondary"
          >
            Back to Options
          </button>
        </div>

        {selectedDeployment === 'docker' && <DockerDeployment />}
        {selectedDeployment === 'kubernetes' && <KubernetesDeployment />}
        {selectedDeployment === 'cloud' && <CloudDeployment />}
        {selectedDeployment === 'local' && <LocalDeployment />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Deployment Options</h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose how you want to deploy the Hera Red Teaming Server
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
        {deploymentOptions.map((option) => (
          <DeploymentCard
            key={option.id}
            option={option}
            onSelect={() => setSelectedDeployment(option.id as DeploymentType)}
          />
        ))}
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-medium text-gray-900">Deployment Comparison</h3>
        <div className="mt-4 overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
          <table className="min-w-full divide-y divide-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Feature
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Docker
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Kubernetes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Cloud
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Local
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  Setup Complexity
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Low</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">High</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Medium</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Very Low</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  Scalability
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Medium</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">High</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Very High</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Low</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  Production Ready
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Yes</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Yes</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Yes</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">No</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  Cost
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Low</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Medium</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">High</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Free</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
