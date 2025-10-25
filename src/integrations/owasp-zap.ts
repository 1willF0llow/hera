import axios from 'axios';
import { Vulnerability, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class OWASPZAPClient {
  private apiUrl: string;
  private apiKey: string;
  private auditLogger: AuditLogger;

  constructor() {
    this.apiUrl = process.env['ZAP_API_URL'] || 'http://localhost:8080';
    this.apiKey = process.env['ZAP_API_KEY'] || '';
    this.auditLogger = AuditLogger.getInstance();
  }

  public async startSpider(target: string): Promise<string> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/JSON/spider/action/scan/`,
        {
          params: {
            url: target,
            apikey: this.apiKey
          },
          timeout: 30000
        }
      );

      const scanId = response.data.scan;
      
      this.auditLogger.logToolExecution(
        'owasp-zap',
        'start_spider',
        'system',
        target,
        'success',
        { scanId }
      );

      return scanId;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP spider start',
        target 
      });
      throw new RedTeamError('Failed to start OWASP ZAP spider', 'ZAP_SPIDER_ERROR', 500);
    }
  }

  public async startActiveScan(target: string): Promise<string> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/JSON/ascan/action/scan/`,
        {
          params: {
            url: target,
            apikey: this.apiKey
          },
          timeout: 30000
        }
      );

      const scanId = response.data.scan;
      
      this.auditLogger.logToolExecution(
        'owasp-zap',
        'start_active_scan',
        'system',
        target,
        'success',
        { scanId }
      );

      return scanId;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP active scan start',
        target 
      });
      throw new RedTeamError('Failed to start OWASP ZAP active scan', 'ZAP_ACTIVE_SCAN_ERROR', 500);
    }
  }

  public async getScanStatus(scanId: string, scanType: 'spider' | 'ascan'): Promise<{
    status: 'pending' | 'running' | 'completed' | 'failed';
    progress: number;
  }> {
    try {
      const endpoint = scanType === 'spider' 
        ? `${this.apiUrl}/JSON/spider/view/status/`
        : `${this.apiUrl}/JSON/ascan/view/status/`;
      
      const response = await axios.get(endpoint, {
        params: {
          scanId,
          apikey: this.apiKey
        },
        timeout: 10000
      });

      const progress = parseInt(response.data.status) || 0;
      
      return {
        status: progress === 100 ? 'completed' : progress > 0 ? 'running' : 'pending',
        progress
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP scan status',
        scanId,
        scanType 
      });
      throw new RedTeamError('Failed to get scan status', 'ZAP_STATUS_ERROR', 500);
    }
  }

  public async getAlerts(): Promise<Vulnerability[]> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/JSON/core/view/alerts/`,
        {
          params: {
            apikey: this.apiKey
          },
          timeout: 30000
        }
      );

      return this.parseAlerts(response.data.alerts || []);
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP alerts retrieval' 
      });
      throw new RedTeamError('Failed to get alerts', 'ZAP_ALERTS_ERROR', 500);
    }
  }

  public async generateReport(format: 'html' | 'json' | 'xml' = 'json'): Promise<string> {
    try {
      const endpoint = format === 'html' 
        ? `${this.apiUrl}/OTHER/core/other/htmlreport/`
        : format === 'xml'
        ? `${this.apiUrl}/OTHER/core/other/xmlreport/`
        : `${this.apiUrl}/JSON/core/view/alerts/`;

      const response = await axios.get(endpoint, {
        params: {
          apikey: this.apiKey
        },
        timeout: 60000
      });

      return format === 'json' 
        ? JSON.stringify(response.data, null, 2)
        : response.data;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP report generation',
        format 
      });
      throw new RedTeamError('Failed to generate report', 'ZAP_REPORT_ERROR', 500);
    }
  }

  public async configureContext(contextName: string, target: string): Promise<void> {
    try {
      // Create context
      await axios.get(`${this.apiUrl}/JSON/context/action/newContext/`, {
        params: {
          contextName,
          apikey: this.apiKey
        },
        timeout: 10000
      });

      // Add target to context
      await axios.get(`${this.apiUrl}/JSON/context/action/includeInContext/`, {
        params: {
          contextName,
          regex: `.*${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*`,
          apikey: this.apiKey
        },
        timeout: 10000
      });

      this.auditLogger.logToolExecution(
        'owasp-zap',
        'configure_context',
        'system',
        target,
        'success',
        { contextName }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP context configuration',
        contextName,
        target 
      });
      throw new RedTeamError('Failed to configure context', 'ZAP_CONTEXT_ERROR', 500);
    }
  }

  public async setAuthentication(
    contextName: string,
    authType: 'form' | 'script' | 'manual',
    authData: Record<string, unknown>
  ): Promise<void> {
    try {
      if (authType === 'form') {
        await axios.get(`${this.apiUrl}/JSON/authentication/action/setAuthenticationMethod/`, {
          params: {
            contextId: contextName,
            authMethodName: 'formBasedAuthentication',
            authMethodConfigParams: JSON.stringify(authData),
            apikey: this.apiKey
          },
          timeout: 10000
        });
      }

      this.auditLogger.logToolExecution(
        'owasp-zap',
        'set_authentication',
        'system',
        'unknown',
        'success',
        { contextName, authType }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP authentication setup',
        contextName,
        authType 
      });
      throw new RedTeamError('Failed to set authentication', 'ZAP_AUTH_ERROR', 500);
    }
  }

  public async runScript(scriptName: string, scriptType: string, scriptEngine: string): Promise<void> {
    try {
      await axios.get(`${this.apiUrl}/JSON/script/action/run/`, {
        params: {
          scriptName,
          scriptType,
          scriptEngine,
          apikey: this.apiKey
        },
        timeout: 30000
      });

      this.auditLogger.logToolExecution(
        'owasp-zap',
        'run_script',
        'system',
        'unknown',
        'success',
        { scriptName, scriptType, scriptEngine }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OWASP ZAP script execution',
        scriptName,
        scriptType,
        scriptEngine 
      });
      throw new RedTeamError('Failed to run script', 'ZAP_SCRIPT_ERROR', 500);
    }
  }

  private parseAlerts(alerts: any[]): Vulnerability[] {
    return alerts.map((alert, index) => ({
      id: `zap_${alert.id || index}`,
      title: alert.name || 'Unknown Alert',
      description: alert.description || '',
      severity: this.mapSeverity(alert.risk),
      cvss: this.calculateCVSS(alert.risk),
      affectedUrl: alert.url,
      evidence: alert.evidence,
      remediation: alert.solution,
      discoveredAt: new Date(),
      discoveredBy: 'owasp-zap',
      tool: 'owasp-zap'
    }));
  }

  private mapSeverity(risk: string): 'critical' | 'high' | 'medium' | 'low' | 'info' {
    const riskMap: Record<string, 'critical' | 'high' | 'medium' | 'low' | 'info'> = {
      'High': 'high',
      'Medium': 'medium',
      'Low': 'low',
      'Informational': 'info',
      'Critical': 'critical'
    };

    return riskMap[risk] || 'info';
  }

  private calculateCVSS(risk: string): number {
    const cvssMap: Record<string, number> = {
      'Critical': 9.0,
      'High': 7.0,
      'Medium': 5.0,
      'Low': 3.0,
      'Informational': 0.0
    };

    return cvssMap[risk] || 0.0;
  }

  public async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/JSON/core/view/version/`,
        {
          params: {
            apikey: this.apiKey
          },
          timeout: 5000
        }
      );

      return response.status === 200;
    } catch {
      return false;
    }
  }
}
