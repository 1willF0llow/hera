import { ScanWebAppArgs, ToolResult } from '../types/mcp-tools';
import { BurpSuiteClient } from '../integrations/burp-suite';
import { OWASPZAPClient } from '../integrations/owasp-zap';
import { AIRouter } from '../providers/ai-router';
import { ScopeValidator } from '../auth/scope-validator';
import { AuditLogger } from '../audit/logger';
import { RedTeamError, ValidationError } from '../types';

export class WebSecurityTool {
  private burpClient: BurpSuiteClient;
  private zapClient: OWASPZAPClient;
  private aiRouter: AIRouter;
  private scopeValidator: ScopeValidator;
  private auditLogger: AuditLogger;

  constructor(aiRouter: AIRouter) {
    this.burpClient = new BurpSuiteClient();
    this.zapClient = new OWASPZAPClient();
    this.aiRouter = aiRouter;
    this.scopeValidator = ScopeValidator.getInstance();
    this.auditLogger = AuditLogger.getInstance();
  }

  public async scanWebApp(args: ScanWebAppArgs, userId: string): Promise<ToolResult> {
    try {
      // Validate target scope
      this.scopeValidator.validateTarget(args.target, userId);

      // Validate tool permissions
      if (!this.scopeValidator.validateTool('burp-suite') && !this.scopeValidator.validateTool('owasp-zap')) {
        throw new ValidationError('No web security tools are approved for use');
      }

      this.auditLogger.logRedTeamAction({
        userId,
        action: 'web_security_scan',
        target: args.target,
        details: {
          scanType: args.scanType,
          options: args.options
        }
      });

      const results = await this.performWebScan(args, userId);
      
      return {
        success: true,
        data: results,
        metadata: {
          duration: results.duration || 0,
          tool: 'web-security',
          timestamp: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Web security scan',
        userId,
        target: args.target 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          duration: 0,
          tool: 'web-security',
          timestamp: new Date()
        }
      };
    }
  }

  private async performWebScan(args: ScanWebAppArgs, userId: string): Promise<any> {
    const scanResults = [];
    const startTime = Date.now();

    // Burp Suite scan
    if (this.scopeValidator.validateTool('burp-suite')) {
      try {
        const burpScanId = await this.burpClient.startScan({
          target: args.target,
          scanType: args.scanType,
          scope: [args.target],
          options: args.options || {}
        });

        // Wait for scan completion
        await this.waitForScanCompletion(burpScanId, 'burp-suite');
        
        const burpResults = await this.burpClient.getScanResults(burpScanId);
        scanResults.push({
          tool: 'burp-suite',
          results: burpResults,
          vulnerabilities: burpResults.vulnerabilities
        });

        this.auditLogger.logToolExecution(
          'burp-suite',
          `scan_${args.scanType}`,
          userId,
          args.target,
          'success',
          { scanId: burpScanId, vulnerabilityCount: burpResults.vulnerabilities.length }
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'Burp Suite web scan',
          userId,
          target: args.target 
        });
      }
    }

    // OWASP ZAP scan
    if (this.scopeValidator.validateTool('owasp-zap')) {
      try {
        // Start spider scan first
        const spiderScanId = await this.zapClient.startSpider(args.target);
        await this.waitForZapScanCompletion(spiderScanId, 'spider');

        // Start active scan
        const activeScanId = await this.zapClient.startActiveScan(args.target);
        await this.waitForZapScanCompletion(activeScanId, 'ascan');

        const zapAlerts = await this.zapClient.getAlerts();
        scanResults.push({
          tool: 'owasp-zap',
          results: { alerts: zapAlerts },
          vulnerabilities: zapAlerts
        });

        this.auditLogger.logToolExecution(
          'owasp-zap',
          'full_scan',
          userId,
          args.target,
          'success',
          { vulnerabilityCount: zapAlerts.length }
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'OWASP ZAP web scan',
          userId,
          target: args.target 
        });
      }
    }

    // AI analysis of results
    const allVulnerabilities = scanResults.flatMap(result => result.vulnerabilities);
    let aiAnalysis = null;

    if (allVulnerabilities.length > 0) {
      try {
        const vulnerabilityDescriptions = allVulnerabilities.map(v => 
          `${v.title}: ${v.description} (Severity: ${v.severity})`
        );

        aiAnalysis = await this.aiRouter.analyzeVulnerability(
          vulnerabilityDescriptions.join('\n'),
          `Web application scan of ${args.target}`,
          userId
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI analysis of web scan results',
          userId,
          target: args.target 
        });
      }
    }

    const duration = Date.now() - startTime;

    return {
      target: args.target,
      scanType: args.scanType,
      scanResults,
      aiAnalysis,
      summary: {
        totalVulnerabilities: allVulnerabilities.length,
        criticalCount: allVulnerabilities.filter(v => v.severity === 'critical').length,
        highCount: allVulnerabilities.filter(v => v.severity === 'high').length,
        mediumCount: allVulnerabilities.filter(v => v.severity === 'medium').length,
        lowCount: allVulnerabilities.filter(v => v.severity === 'low').length,
        infoCount: allVulnerabilities.filter(v => v.severity === 'info').length
      },
      duration,
      timestamp: new Date()
    };
  }

  private async waitForScanCompletion(scanId: string, tool: string): Promise<void> {
    const maxWaitTime = 30 * 60 * 1000; // 30 minutes
    const checkInterval = 30 * 1000; // 30 seconds
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      try {
        const status = await this.burpClient.getScanStatus(scanId);
        
        if (status.status === 'completed') {
          return;
        }
        
        if (status.status === 'failed') {
          throw new RedTeamError(`Scan ${scanId} failed`, 'SCAN_FAILED', 500);
        }

        await new Promise(resolve => setTimeout(resolve, checkInterval));
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'Scan completion wait',
          scanId,
          tool 
        });
        throw error;
      }
    }

    throw new RedTeamError(`Scan ${scanId} timed out`, 'SCAN_TIMEOUT', 500);
  }

  private async waitForZapScanCompletion(scanId: string, scanType: 'spider' | 'ascan'): Promise<void> {
    const maxWaitTime = 20 * 60 * 1000; // 20 minutes
    const checkInterval = 15 * 1000; // 15 seconds
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      try {
        const status = await this.zapClient.getScanStatus(scanId, scanType);
        
        if (status.status === 'completed') {
          return;
        }

        await new Promise(resolve => setTimeout(resolve, checkInterval));
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'ZAP scan completion wait',
          scanId,
          scanType 
        });
        throw error;
      }
    }

    throw new RedTeamError(`ZAP scan ${scanId} timed out`, 'ZAP_SCAN_TIMEOUT', 500);
  }

  public async testApiSecurity(
    target: string,
    endpoints: string[],
    userId: string,
    options?: {
      authentication?: {
        type: 'basic' | 'bearer' | 'api-key';
        credentials: string;
      };
      testCases?: string[];
    }
  ): Promise<ToolResult> {
    try {
      this.scopeValidator.validateTarget(target, userId);

      this.auditLogger.logRedTeamAction({
        userId,
        action: 'api_security_test',
        target,
        details: {
          endpoints,
          options
        }
      });

      // Configure OWASP ZAP for API testing
      await this.zapClient.configureContext('api-test', target);
      
      if (options?.authentication) {
        await this.zapClient.setAuthentication('api-test', 'form', {
          loginUrl: `${target}/login`,
          usernameField: 'username',
          passwordField: 'password',
          ...options.authentication
        });
      }

      // Start API scan
      const scanId = await this.zapClient.startActiveScan(target);
      await this.waitForZapScanCompletion(scanId, 'ascan');

      const alerts = await this.zapClient.getAlerts();
      const apiVulnerabilities = alerts.filter(alert => 
        endpoints.some(endpoint => alert.affectedUrl?.includes(endpoint))
      );

      // AI analysis of API security findings
      let aiAnalysis = null;
      if (apiVulnerabilities.length > 0) {
        try {
          const vulnerabilityDescriptions = apiVulnerabilities.map(v => 
            `${v.title}: ${v.description} (Severity: ${v.severity})`
          );

          aiAnalysis = await this.aiRouter.analyzeVulnerability(
            vulnerabilityDescriptions.join('\n'),
            `API security test of ${target}`,
            userId
          );
        } catch (error) {
          this.auditLogger.logError(error as Error, { 
            context: 'AI analysis of API security results',
            userId,
            target 
          });
        }
      }

      return {
        success: true,
        data: {
          target,
          endpoints,
          vulnerabilities: apiVulnerabilities,
          aiAnalysis,
          summary: {
            totalVulnerabilities: apiVulnerabilities.length,
            criticalCount: apiVulnerabilities.filter(v => v.severity === 'critical').length,
            highCount: apiVulnerabilities.filter(v => v.severity === 'high').length,
            mediumCount: apiVulnerabilities.filter(v => v.severity === 'medium').length,
            lowCount: apiVulnerabilities.filter(v => v.severity === 'low').length
          }
        },
        metadata: {
          duration: 0,
          tool: 'api-security',
          timestamp: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'API security test',
        userId,
        target 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          duration: 0,
          tool: 'api-security',
          timestamp: new Date()
        }
      };
    }
  }
}
