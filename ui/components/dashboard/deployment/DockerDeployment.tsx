'use client';

import { useState } from 'react';
import { CopyIcon, CheckIcon } from '@heroicons/react/24/outline';
import { toast } from 'react-hot-toast';

export function DockerDeployment() {
  const [copied, setCopied] = useState<string | null>(null);
  const [config, setConfig] = useState({
    port: '3001',
    environment: 'production',
    logLevel: 'info',
    enableAuth: true,
    enableTLS: false,
  });

  const dockerCompose = `version: '3.8'

services:
  hera-mcp-server:
    image: hera-mcp-server:latest
    container_name: hera-mcp-server
    ports:
      - "${config.port}:3001"
    environment:
      - NODE_ENV=${config.environment}
      - LOG_LEVEL=${config.logLevel}
      - PORT=3001
      - ENABLE_AUTH=${config.enableAuth}
      - ENABLE_TLS=${config.enableTLS}
      - OPENAI_API_KEY=\${OPENAI_API_KEY}
      - PERPLEXITY_API_KEY=\${PERPLEXITY_API_KEY}
      - MANUS_API_KEY=\${MANUS_API_KEY}
      - BURP_API_URL=\${BURP_API_URL}
      - BURP_API_KEY=\${BURP_API_KEY}
      - AUTH_SECRET=\${AUTH_SECRET}
    volumes:
      - ./config:/app/config
      - ./logs:/app/logs
    restart: unless-stopped
    networks:
      - hera-network

  hera-ui:
    image: hera-ui:latest
    container_name: hera-ui
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://hera-mcp-server:3001
    depends_on:
      - hera-mcp-server
    restart: unless-stopped
    networks:
      - hera-network

networks:
  hera-network:
    driver: bridge`;

  const dockerfile = `FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S hera -u 1001

# Change ownership of the app directory
RUN chown -R hera:nodejs /app
USER hera

EXPOSE 3001

CMD ["npm", "start"]`;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const deploymentSteps = [
    {
      title: '1. Prepare Environment',
      description: 'Set up your environment variables and configuration files',
      commands: [
        'mkdir hera-deployment',
        'cd hera-deployment',
        'cp ../.env.example .env',
        '# Edit .env with your API keys and configuration',
      ],
    },
    {
      title: '2. Build Docker Images',
      description: 'Build the Docker images for the MCP server and UI',
      commands: [
        '# Build MCP Server',
        'docker build -t hera-mcp-server:latest .',
        '',
        '# Build UI (from ui directory)',
        'cd ui',
        'docker build -t hera-ui:latest .',
        'cd ..',
      ],
    },
    {
      title: '3. Deploy with Docker Compose',
      description: 'Start the services using Docker Compose',
      commands: [
        'docker-compose up -d',
        '# Check status',
        'docker-compose ps',
        '# View logs',
        'docker-compose logs -f',
      ],
    },
    {
      title: '4. Access the Dashboard',
      description: 'Open your browser and access the Hera dashboard',
      commands: [
        '# Dashboard will be available at:',
        'http://localhost:3000',
        '',
        '# MCP Server API:',
        'http://localhost:3001',
      ],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Configuration */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Docker Configuration</h3>
          <p className="mt-1 text-sm text-gray-500">
            Configure your Docker deployment settings
          </p>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="label">Port</label>
              <input
                type="text"
                value={config.port}
                onChange={(e) => setConfig({ ...config, port: e.target.value })}
                className="input"
                placeholder="3001"
              />
            </div>
            <div>
              <label className="label">Environment</label>
              <select
                value={config.environment}
                onChange={(e) => setConfig({ ...config, environment: e.target.value })}
                className="input"
              >
                <option value="development">Development</option>
                <option value="production">Production</option>
                <option value="staging">Staging</option>
              </select>
            </div>
            <div>
              <label className="label">Log Level</label>
              <select
                value={config.logLevel}
                onChange={(e) => setConfig({ ...config, logLevel: e.target.value })}
                className="input"
              >
                <option value="error">Error</option>
                <option value="warn">Warn</option>
                <option value="info">Info</option>
                <option value="debug">Debug</option>
              </select>
            </div>
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.enableAuth}
                  onChange={(e) => setConfig({ ...config, enableAuth: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Enable Authentication</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.enableTLS}
                  onChange={(e) => setConfig({ ...config, enableTLS: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Enable TLS</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Docker Compose */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Docker Compose Configuration</h3>
              <p className="mt-1 text-sm text-gray-500">
                Copy this configuration to your docker-compose.yml file
              </p>
            </div>
            <button
              onClick={() => copyToClipboard(dockerCompose, 'Docker Compose')}
              className="btn btn-secondary"
            >
              {copied === 'Docker Compose' ? (
                <CheckIcon className="h-4 w-4 mr-2" />
              ) : (
                <CopyIcon className="h-4 w-4 mr-2" />
              )}
              {copied === 'Docker Compose' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
        <div className="card-body">
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{dockerCompose}</code>
          </pre>
        </div>
      </div>

      {/* Dockerfile */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Dockerfile</h3>
              <p className="mt-1 text-sm text-gray-500">
                Dockerfile for building the MCP server image
              </p>
            </div>
            <button
              onClick={() => copyToClipboard(dockerfile, 'Dockerfile')}
              className="btn btn-secondary"
            >
              {copied === 'Dockerfile' ? (
                <CheckIcon className="h-4 w-4 mr-2" />
              ) : (
                <CopyIcon className="h-4 w-4 mr-2" />
              )}
              {copied === 'Dockerfile' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
        <div className="card-body">
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{dockerfile}</code>
          </pre>
        </div>
      </div>

      {/* Deployment Steps */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Deployment Steps</h3>
          <p className="mt-1 text-sm text-gray-500">
            Follow these steps to deploy your Hera Red Teaming Server
          </p>
        </div>
        <div className="card-body">
          <div className="space-y-6">
            {deploymentSteps.map((step, index) => (
              <div key={index} className="border-l-4 border-primary-200 pl-4">
                <h4 className="text-sm font-medium text-gray-900">{step.title}</h4>
                <p className="mt-1 text-sm text-gray-600">{step.description}</p>
                <div className="mt-3">
                  <pre className="bg-gray-50 p-3 rounded-md text-sm text-gray-800 overflow-x-auto">
                    {step.commands.join('\n')}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Deploy Button */}
      <div className="flex justify-center">
        <button className="btn btn-primary px-8 py-3 text-lg">
          Deploy Now
        </button>
      </div>
    </div>
  );
}
