import { exec } from 'child_process';
import { promisify } from 'util';
import { SecurityToolResult, Vulnerability } from '../types';
import { AuditLogger } from '../audit/logger';

const execAsync = promisify(exec);

export class NmapClient {
  private auditLogger: AuditLogger;

  constructor() {
    this.auditLogger = AuditLogger.getInstance();
  }

  public async scanPorts(
    target: string,
    options: {
      ports?: string;
      timing?: 'T0' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5';
      scripts?: string[];
      outputFormat?: 'json' | 'xml' | 'text';
    } = {}
  ): Promise<SecurityToolResult> {
    const startTime = Date.now();
    
    try {
      const command = this.buildNmapCommand(target, options);
      
      this.auditLogger.logToolExecution(
        'nmap',
        command,
        'system',
        target,
        'success',
        { options }
      );

      const { stdout, stderr } = await execAsync(command, { timeout: 300000 });
      const duration = Date.now() - startTime;

      const result: SecurityToolResult = {
        tool: 'nmap',
        command,
        output: stdout,
        exitCode: 0,
        duration,
        timestamp: new Date()
      };

      if (stderr) {
        this.auditLogger.logError(new Error(stderr), { 
          context: 'Nmap scan stderr',
          target,
          command 
        });
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.auditLogger.logError(error as Error, { 
        context: 'Nmap port scan',
        target,
        options 
      });

      return {
        tool: 'nmap',
        command: this.buildNmapCommand(target, options),
        output: error instanceof Error ? error.message : String(error),
        exitCode: 1,
        duration,
        timestamp: new Date()
      };
    }
  }

  public async scanServices(
    target: string,
    options: {
      ports?: string;
      versionDetection?: boolean;
      scriptScan?: boolean;
    } = {}
  ): Promise<SecurityToolResult> {
    const startTime = Date.now();
    
    try {
      const command = this.buildServiceScanCommand(target, options);
      
      this.auditLogger.logToolExecution(
        'nmap',
        command,
        'system',
        target,
        'success',
        { options }
      );

      const { stdout, stderr } = await execAsync(command, { timeout: 600000 });
      const duration = Date.now() - startTime;

      const result: SecurityToolResult = {
        tool: 'nmap',
        command,
        output: stdout,
        exitCode: 0,
        duration,
        timestamp: new Date()
      };

      if (stderr) {
        this.auditLogger.logError(new Error(stderr), { 
          context: 'Nmap service scan stderr',
          target,
          command 
        });
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.auditLogger.logError(error as Error, { 
        context: 'Nmap service scan',
        target,
        options 
      });

      return {
        tool: 'nmap',
        command: this.buildServiceScanCommand(target, options),
        output: error instanceof Error ? error.message : String(error),
        exitCode: 1,
        duration,
        timestamp: new Date()
      };
    }
  }

  public async vulnerabilityScan(
    target: string,
    options: {
      scripts?: string[];
      ports?: string;
    } = {}
  ): Promise<SecurityToolResult> {
    const startTime = Date.now();
    
    try {
      const command = this.buildVulnScanCommand(target, options);
      
      this.auditLogger.logToolExecution(
        'nmap',
        command,
        'system',
        target,
        'success',
        { options }
      );

      const { stdout, stderr } = await execAsync(command, { timeout: 900000 });
      const duration = Date.now() - startTime;

      const result: SecurityToolResult = {
        tool: 'nmap',
        command,
        output: stdout,
        exitCode: 0,
        duration,
        timestamp: new Date()
      };

      if (stderr) {
        this.auditLogger.logError(new Error(stderr), { 
          context: 'Nmap vulnerability scan stderr',
          target,
          command 
        });
      }

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.auditLogger.logError(error as Error, { 
        context: 'Nmap vulnerability scan',
        target,
        options 
      });

      return {
        tool: 'nmap',
        command: this.buildVulnScanCommand(target, options),
        output: error instanceof Error ? error.message : String(error),
        exitCode: 1,
        duration,
        timestamp: new Date()
      };
    }
  }

  public parseVulnerabilities(output: string): Vulnerability[] {
    const vulnerabilities: Vulnerability[] = [];
    const lines = output.split('\n');
    
    for (const line of lines) {
      if (line.includes('VULNERABLE') || line.includes('CVE-')) {
        const vuln = this.parseVulnerabilityLine(line);
        if (vuln) {
          vulnerabilities.push(vuln);
        }
      }
    }

    return vulnerabilities;
  }

  private buildNmapCommand(target: string, options: any): string {
    let command = 'nmap';
    
    if (options.timing) {
      command += ` -${options.timing}`;
    }
    
    if (options.ports) {
      command += ` -p ${options.ports}`;
    }
    
    if (options.scripts && options.scripts.length > 0) {
      command += ` --script ${options.scripts.join(',')}`;
    }
    
    if (options.outputFormat === 'xml') {
      command += ' -oX -';
    } else if (options.outputFormat === 'json') {
      command += ' -oJ -';
    }
    
    command += ` ${target}`;
    
    return command;
  }

  private buildServiceScanCommand(target: string, options: any): string {
    let command = 'nmap -sV -sC';
    
    if (options.ports) {
      command += ` -p ${options.ports}`;
    }
    
    if (options.versionDetection) {
      command += ' -sV';
    }
    
    if (options.scriptScan) {
      command += ' -sC';
    }
    
    command += ` ${target}`;
    
    return command;
  }

  private buildVulnScanCommand(target: string, options: any): string {
    let command = 'nmap --script vuln';
    
    if (options.ports) {
      command += ` -p ${options.ports}`;
    }
    
    if (options.scripts && options.scripts.length > 0) {
      command += ` --script ${options.scripts.join(',')}`;
    }
    
    command += ` ${target}`;
    
    return command;
  }

  private parseVulnerabilityLine(line: string): Vulnerability | null {
    try {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 2) return null;

      const port = parts[0];
      const service: string = parts[1] || 'unknown';
      const state = parts[2];
      
      if (state !== 'open' || !service) return null;

      // Extract CVE if present
      const cveMatch = line.match(/CVE-\d{4}-\d{4,}/);
      const cve = cveMatch ? cveMatch[0] : undefined;

      return {
        id: `nmap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: `Open Port ${port} - ${service}`,
        description: `Port ${port} is open and running ${service}`,
        severity: this.determineSeverity(port, service as string),
        cve: cve || undefined,
        affectedUrl: port,
        evidence: line,
        discoveredAt: new Date(),
        discoveredBy: 'nmap',
        tool: 'nmap'
      };
    } catch {
      return null;
    }
  }

  private determineSeverity(port: string, service: string): 'critical' | 'high' | 'medium' | 'low' | 'info' {
    const portNum = parseInt(port);
    
    // Critical ports
    if ([22, 23, 3389, 5900, 5901].includes(portNum)) {
      return 'high';
    }
    
    // High risk services
    if (service.toLowerCase().includes('ssh') || 
        service.toLowerCase().includes('telnet') ||
        service.toLowerCase().includes('rdp')) {
      return 'high';
    }
    
    // Medium risk
    if ([80, 443, 8080, 8443].includes(portNum)) {
      return 'medium';
    }
    
    return 'info';
  }

  public async testConnection(): Promise<boolean> {
    try {
      const { stdout } = await execAsync('nmap --version', { timeout: 5000 });
      return stdout.includes('Nmap version');
    } catch {
      return false;
    }
  }
}
