// MCP Tool definitions for red teaming operations

export interface ScanWebAppArgs {
  target: string;
  scanType: 'active' | 'passive';
  options?: {
    includeSubdomains?: boolean;
    customHeaders?: Record<string, string>;
    authentication?: {
      type: 'basic' | 'bearer' | 'cookie';
      credentials: string;
    };
  };
}

export interface EnumerateNetworkArgs {
  target: string;
  scanType: 'discovery' | 'port' | 'service' | 'vulnerability';
  options?: {
    ports?: string;
    timing?: 'T0' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5';
    scripts?: string[];
    outputFormat?: 'json' | 'xml' | 'text';
  };
}

export interface TestApiSecurityArgs {
  target: string;
  apiType: 'rest' | 'graphql' | 'soap';
  endpoints: string[];
  options?: {
    authentication?: {
      type: 'basic' | 'bearer' | 'api-key';
      credentials: string;
    };
    testCases?: string[];
    rateLimit?: boolean;
  };
}

export interface SimulatePhishingArgs {
  target: string;
  campaignType: 'email' | 'sms' | 'social';
  template: string;
  options?: {
    recipients?: string[];
    pretext?: string;
    attachments?: string[];
    tracking?: boolean;
  };
}

export interface AnalyzeBurpResultsArgs {
  projectFile?: string;
  scanId?: string;
  analysisType: 'vulnerabilities' | 'traffic' | 'issues';
  options?: {
    severityFilter?: string[];
    includeDetails?: boolean;
    generateReport?: boolean;
  };
}

export interface GenerateReportArgs {
  scanResults: string[];
  reportType: 'executive' | 'technical' | 'compliance';
  options?: {
    includeRecommendations?: boolean;
    includeRemediation?: boolean;
    format?: 'pdf' | 'html' | 'json';
    template?: string;
  };
}

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
  metadata?: {
    duration: number;
    tool: string;
    timestamp: Date;
  };
}
