// Core types for the MCP Red Teaming Server

export interface RedTeamTarget {
  id: string;
  type: 'domain' | 'ip' | 'cidr';
  value: string;
  description?: string;
  approved: boolean;
  approvedBy: string;
  approvedAt: Date;
}

export interface Vulnerability {
  id: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  cvss?: number;
  cve?: string;
  affectedUrl?: string;
  evidence?: string;
  remediation?: string;
  discoveredAt: Date;
  discoveredBy: string;
  tool: string;
}

export interface ScanResult {
  id: string;
  target: string;
  scanType: 'web' | 'network' | 'api' | 'social';
  status: 'pending' | 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
  vulnerabilities: Vulnerability[];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
}

export interface AIAnalysis {
  provider: 'openai' | 'perplexity' | 'manus';
  analysis: string;
  recommendations: string[];
  confidence: number;
  timestamp: Date;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  target?: string;
  details: Record<string, unknown>;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthToken {
  userId: string;
  permissions: string[];
  scope: string[];
  expiresAt: Date;
}

export interface BurpScanConfig {
  target: string;
  scanType: 'active' | 'passive';
  scope: string[];
  options?: Record<string, unknown>;
}

export interface SecurityToolResult {
  tool: string;
  command: string;
  output: string;
  exitCode: number;
  duration: number;
  timestamp: Date;
}

export interface RedTeamReport {
  id: string;
  title: string;
  executiveSummary: string;
  methodology: string[];
  findings: Vulnerability[];
  recommendations: string[];
  riskAssessment: {
    overall: 'critical' | 'high' | 'medium' | 'low';
    businessImpact: string;
    technicalImpact: string;
  };
  generatedAt: Date;
  generatedBy: string;
}

// MCP Tool definitions
export interface MCPTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Promise<unknown>;
}

// AI Provider configurations
export interface AIProviderConfig {
  name: string;
  apiKey: string;
  baseUrl?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

// Error types
export class RedTeamError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'RedTeamError';
  }
}

export class AuthError extends RedTeamError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'AUTH_ERROR', 401, details);
    this.name = 'AuthError';
  }
}

export class ScopeError extends RedTeamError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'SCOPE_ERROR', 403, details);
    this.name = 'ScopeError';
  }
}

export class ValidationError extends RedTeamError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}
