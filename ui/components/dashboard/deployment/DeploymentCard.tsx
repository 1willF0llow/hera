'use client';

import { CheckIcon } from '@heroicons/react/24/outline';

interface DeploymentOption {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  features: string[];
  recommended: boolean;
}

interface DeploymentCardProps {
  option: DeploymentOption;
  onSelect: () => void;
}

export function DeploymentCard({ option, onSelect }: DeploymentCardProps) {
  return (
    <div className="card hover:shadow-md transition-shadow cursor-pointer" onClick={onSelect}>
      <div className="card-body">
        <div className="flex items-start justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <option.icon className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-gray-900">{option.name}</h3>
              <p className="mt-1 text-sm text-gray-500">{option.description}</p>
            </div>
          </div>
          {option.recommended && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Recommended
            </span>
          )}
        </div>
        
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Key Features:</h4>
          <ul className="space-y-1">
            {option.features.map((feature, index) => (
              <li key={index} className="flex items-center text-sm text-gray-600">
                <CheckIcon className="h-4 w-4 text-success-500 mr-2 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
        
        <div className="mt-6">
          <button className="btn btn-primary w-full">
            Deploy with {option.name}
          </button>
        </div>
      </div>
    </div>
  );
}
