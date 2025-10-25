import axios from 'axios';
import { BurpScanConfig, ScanResult, Vulnerability, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class BurpSuiteClient {
  private apiUrl: string;
  private apiKey: string;
  private auditLogger: AuditLogger;

  constructor() {
    this.apiUrl = process.env['BURP_API_URL'] || 'http://localhost:8090';
    this.apiKey = process.env['BURP_API_KEY'] || '';
    this.auditLogger = AuditLogger.getInstance();
  }

  public async startScan(config: BurpScanConfig): Promise<string> {
    try {
      const scanData = {
        url: config.target,
        scanType: config.scanType,
        scope: config.scope,
        options: config.options || {}
      };

      const response = await axios.post(
        `${this.apiUrl}/scan`,
        scanData,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const scanId = response.data.scanId;
      
      this.auditLogger.logToolExecution(
        'burp-suite',
        `start_scan_${config.scanType}`,
        'system',
        config.target,
        'success',
        { scanId, scanType: config.scanType }
      );

      return scanId;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite scan start',
        target: config.target 
      });
      throw new RedTeamError('Failed to start Burp Suite scan', 'BURP_SCAN_ERROR', 500);
    }
  }

  public async getScanStatus(scanId: string): Promise<{
    status: 'pending' | 'running' | 'completed' | 'failed';
    progress: number;
    issues: number;
  }> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/scan/${scanId}/status`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 10000
        }
      );

      return {
        status: response.data.status,
        progress: response.data.progress || 0,
        issues: response.data.issues || 0
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite scan status',
        scanId 
      });
      throw new RedTeamError('Failed to get scan status', 'BURP_STATUS_ERROR', 500);
    }
  }

  public async getScanResults(scanId: string): Promise<ScanResult> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/scan/${scanId}/results`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 30000
        }
      );

      const vulnerabilities = this.parseBurpIssues(response.data.issues || []);
      const summary = this.calculateSummary(vulnerabilities);

      const scanResult: ScanResult = {
        id: scanId,
        target: response.data.target || 'unknown',
        scanType: 'web',
        status: 'completed',
        startTime: new Date(response.data.startTime),
        endTime: new Date(response.data.endTime),
        vulnerabilities,
        summary
      };

      this.auditLogger.logToolExecution(
        'burp-suite',
        'get_scan_results',
        'system',
        scanResult.target,
        'success',
        { scanId, vulnerabilityCount: vulnerabilities.length }
      );

      return scanResult;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite scan results',
        scanId 
      });
      throw new RedTeamError('Failed to get scan results', 'BURP_RESULTS_ERROR', 500);
    }
  }

  public async stopScan(scanId: string): Promise<void> {
    try {
      await axios.post(
        `${this.apiUrl}/scan/${scanId}/stop`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 10000
        }
      );

      this.auditLogger.logToolExecution(
        'burp-suite',
        'stop_scan',
        'system',
        'unknown',
        'success',
        { scanId }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite scan stop',
        scanId 
      });
      throw new RedTeamError('Failed to stop scan', 'BURP_STOP_ERROR', 500);
    }
  }

  public async exportProject(projectName: string): Promise<string> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/project/export`,
        {
          params: { name: projectName },
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 60000
        }
      );

      return response.data.projectData;
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite project export',
        projectName 
      });
      throw new RedTeamError('Failed to export project', 'BURP_EXPORT_ERROR', 500);
    }
  }

  public async importProject(projectData: string, projectName: string): Promise<void> {
    try {
      await axios.post(
        `${this.apiUrl}/project/import`,
        {
          name: projectName,
          data: projectData
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite project import',
        projectName 
      });
      throw new RedTeamError('Failed to import project', 'BURP_IMPORT_ERROR', 500);
    }
  }

  public async getProxyHistory(): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/proxy/history`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
          },
          timeout: 30000
        }
      );

      return response.data.history || [];
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite proxy history' 
      });
      throw new RedTeamError('Failed to get proxy history', 'BURP_HISTORY_ERROR', 500);
    }
  }

  public async configureProxy(host: string, port: number): Promise<void> {
    try {
      await axios.post(
        `${this.apiUrl}/proxy/configure`,
        {
          host,
          port
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Burp Suite proxy configuration',
        host,
        port 
      });
      throw new RedTeamError('Failed to configure proxy', 'BURP_PROXY_ERROR', 500);
    }
  }

  private parseBurpIssues(issues: any[]): Vulnerability[] {
    return issues.map((issue, index) => ({
      id: `burp_${issue.id || index}`,
      title: issue.name || 'Unknown Issue',
      description: issue.description || '',
      severity: this.mapSeverity(issue.severity),
      cvss: issue.cvss,
      cve: issue.cve,
      affectedUrl: issue.url,
      evidence: issue.evidence,
      remediation: issue.remediation,
      discoveredAt: new Date(issue.timestamp || Date.now()),
      discoveredBy: 'burp-suite',
      tool: 'burp-suite'
    }));
  }

  private mapSeverity(burpSeverity: string): 'critical' | 'high' | 'medium' | 'low' | 'info' {
    const severityMap: Record<string, 'critical' | 'high' | 'medium' | 'low' | 'info'> = {
      'High': 'high',
      'Medium': 'medium',
      'Low': 'low',
      'Information': 'info',
      'Critical': 'critical'
    };

    return severityMap[burpSeverity] || 'info';
  }

  private calculateSummary(vulnerabilities: Vulnerability[]): {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  } {
    const summary = {
      total: vulnerabilities.length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0
    };

    vulnerabilities.forEach(vuln => {
      switch (vuln.severity) {
        case 'critical':
          summary.critical++;
          break;
        case 'high':
          summary.high++;
          break;
        case 'medium':
          summary.medium++;
          break;
        case 'low':
          summary.low++;
          break;
        case 'info':
          summary.info++;
          break;
      }
    });

    return summary;
  }

  public async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.apiUrl}/health`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`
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
