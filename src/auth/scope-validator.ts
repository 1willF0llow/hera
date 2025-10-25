import fs from 'fs';
import { RedTeamTarget, ScopeError } from '../types';
import { AuditLogger } from '../audit/logger';

interface ApprovedTargetsConfig {
  domains: Array<{
    domain: string;
    description?: string;
    approvedBy: string;
    approvedAt: string;
    scope?: string[];
  }>;
  ipRanges: Array<{
    range: string;
    description?: string;
    approvedBy: string;
    approvedAt: string;
  }>;
  restrictions: {
    maxConcurrentScans: number;
    allowedTools: string[];
    forbiddenActions: string[];
    timeWindows?: {
      start: string;
      end: string;
      timezone: string;
    };
  };
}

export class ScopeValidator {
  private static instance: ScopeValidator;
  private approvedTargets!: ApprovedTargetsConfig;
  private auditLogger: AuditLogger;

  private constructor() {
    this.auditLogger = AuditLogger.getInstance();
    this.loadApprovedTargets();
  }

  public static getInstance(): ScopeValidator {
    if (!ScopeValidator.instance) {
      ScopeValidator.instance = new ScopeValidator();
    }
    return ScopeValidator.instance;
  }

  private loadApprovedTargets(): void {
    try {
      const configPath = process.env['APPROVED_TARGETS_PATH'] || './config/approved-targets.json';
      const configData = fs.readFileSync(configPath, 'utf8');
      this.approvedTargets = JSON.parse(configData);
    } catch (error) {
      this.auditLogger.logError(error as Error, { context: 'loading approved targets' });
      throw new ScopeError('Failed to load approved targets configuration');
    }
  }

  public validateTarget(target: string, userId: string, ipAddress?: string): boolean {
    // Check if target is in approved domains
    const domainMatch = this.approvedTargets.domains.some(domain => {
      if (target.includes(domain.domain)) {
        return true;
      }
      // Check subdomains if scope is defined
      if (domain.scope) {
        return domain.scope.some(scope => {
          if (scope.startsWith('*.')) {
            const baseDomain = scope.substring(2);
            return target.endsWith(baseDomain);
          }
          return target === scope;
        });
      }
      return false;
    });

    // Check if target is in approved IP ranges
    const ipMatch = this.approvedTargets.ipRanges.some(range => {
      return this.isIpInRange(target, range.range);
    });

    if (!domainMatch && !ipMatch) {
      this.auditLogger.logScopeViolation(userId, target, ipAddress);
      throw new ScopeError(`Target '${target}' is not in approved scope`);
    }

    return true;
  }

  public validateTool(tool: string): boolean {
    return this.approvedTargets.restrictions.allowedTools.includes(tool);
  }

  public validateAction(action: string): boolean {
    return !this.approvedTargets.restrictions.forbiddenActions.includes(action);
  }

  public validateTimeWindow(): boolean {
    const timeWindows = this.approvedTargets.restrictions.timeWindows;
    if (!timeWindows) {
      return true; // No time restrictions
    }

    const now = new Date();
    const currentTime = now.toLocaleTimeString('en-US', { 
      hour12: false, 
      timeZone: timeWindows.timezone || 'UTC' 
    });

    return currentTime >= timeWindows.start && currentTime <= timeWindows.end;
  }

  public getMaxConcurrentScans(): number {
    return this.approvedTargets.restrictions.maxConcurrentScans;
  }

  public getAllowedTools(): string[] {
    return this.approvedTargets.restrictions.allowedTools;
  }

  public getForbiddenActions(): string[] {
    return this.approvedTargets.restrictions.forbiddenActions;
  }

  public addApprovedTarget(target: RedTeamTarget): void {
    // This would typically update the configuration file
    // For now, we'll just log the addition
        this.auditLogger.logRedTeamAction({
          userId: 'system',
          action: 'add_approved_target',
          target: target.value,
          details: {
            type: target.type,
            description: target.description || '',
            approvedBy: target.approvedBy
          }
        });
  }

  public removeApprovedTarget(target: string): void {
    this.auditLogger.logRedTeamAction({
      userId: 'system',
      action: 'remove_approved_target',
      target,
      details: {}
    });
  }

  private isIpInRange(ip: string, range: string): boolean {
    // Simple CIDR check - in production, use a proper IP range library
    if (range.includes('/')) {
      const [network, prefixLength] = range.split('/');
      const ipNum = this.ipToNumber(ip);
      const networkNum = this.ipToNumber(network!);
      const mask = (0xffffffff << (32 - parseInt(prefixLength!))) >>> 0;
      
      return (ipNum & mask) === (networkNum & mask);
    }
    
    return ip === range;
  }

  private ipToNumber(ip: string): number {
    return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
  }

  public reloadConfig(): void {
    this.loadApprovedTargets();
    this.auditLogger.logRedTeamAction({
      userId: 'system',
      action: 'reload_scope_config',
      details: {}
    });
  }
}
