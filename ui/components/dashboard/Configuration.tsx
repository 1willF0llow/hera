'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { CogIcon, ShieldCheckIcon, CloudIcon, KeyIcon } from '@heroicons/react/24/outline';
import { TargetConfiguration } from './configuration/TargetConfiguration';
import { AIConfiguration } from './configuration/AIConfiguration';
import { ToolConfiguration } from './configuration/ToolConfiguration';
import { SecurityConfiguration } from './configuration/SecurityConfiguration';

type ConfigTab = 'targets' | 'ai' | 'tools' | 'security';

export function Configuration() {
  const [activeTab, setActiveTab] = useState<ConfigTab>('targets');
  const queryClient = useQueryClient();

  const tabs = [
    {
      id: 'targets',
      name: 'Approved Targets',
      description: 'Manage approved domains and IP ranges for testing',
      icon: ShieldCheckIcon,
    },
    {
      id: 'ai',
      name: 'AI Providers',
      description: 'Configure OpenAI, Perplexity, and Manus API settings',
      icon: CloudIcon,
    },
    {
      id: 'tools',
      name: 'Security Tools',
      description: 'Configure Burp Suite, Nmap, OWASP ZAP, and other tools',
      icon: CogIcon,
    },
    {
      id: 'security',
      name: 'Security Settings',
      description: 'Authentication, authorization, and audit settings',
      icon: KeyIcon,
    },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'targets':
        return <TargetConfiguration />;
      case 'ai':
        return <AIConfiguration />;
      case 'tools':
        return <ToolConfiguration />;
      case 'security':
        return <SecurityConfiguration />;
      default:
        return <TargetConfiguration />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Configuration</h2>
        <p className="mt-1 text-sm text-gray-500">
          Configure your Hera Red Teaming Server settings and integrations
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ConfigTab)}
              className={`${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
            >
              <tab.icon className="h-5 w-5 mr-2" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {renderContent()}
      </div>
    </div>
  );
}
