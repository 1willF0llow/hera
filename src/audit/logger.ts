import winston from 'winston';
import { AuditLog } from '../types';

export class AuditLogger {
  private logger: winston.Logger;
  private static instance: AuditLogger;

  private constructor() {
    this.logger = winston.createLogger({
      level: process.env['LOG_LEVEL'] || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({
          filename: process.env['AUDIT_LOG_PATH'] || './logs/audit.log',
          maxsize: 5242880, // 5MB
          maxFiles: 5,
        }),
        new winston.transports.File({
          filename: process.env['ERROR_LOG_PATH'] || './logs/error.log',
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 5,
        }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ]
    });
  }

  public static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  public logRedTeamAction(log: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const auditLog: AuditLog = {
      id: this.generateId(),
      timestamp: new Date(),
      ...log
    };

    this.logger.info('Red Team Action', auditLog);
  }

  public logSecurityEvent(event: string, details: Record<string, unknown>, userId?: string): void {
    this.logger.warn('Security Event', {
      id: this.generateId(),
      timestamp: new Date(),
      userId,
      event,
      details
    });
  }

  public logError(error: Error, context?: Record<string, unknown>): void {
    this.logger.error('Application Error', {
      id: this.generateId(),
      timestamp: new Date(),
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      context
    });
  }

  public logToolExecution(
    tool: string,
    command: string,
    userId: string,
    target: string,
    result: 'success' | 'failure',
    details?: Record<string, unknown>
  ): void {
    this.logger.info('Tool Execution', {
      id: this.generateId(),
      timestamp: new Date(),
      userId,
      tool,
      command,
      target,
      result,
      details
    });
  }

  public logAIAnalysis(
    provider: string,
    analysis: string,
    userId: string,
    target: string,
    confidence: number
  ): void {
    this.logger.info('AI Analysis', {
      id: this.generateId(),
      timestamp: new Date(),
      userId,
      provider,
      analysis: analysis.substring(0, 1000), // Truncate for logging
      target,
      confidence
    });
  }

  public logScopeViolation(
    userId: string,
    attemptedTarget: string,
    ipAddress?: string
  ): void {
    this.logger.error('Scope Violation', {
      id: this.generateId(),
      timestamp: new Date(),
      userId,
      attemptedTarget,
      ipAddress,
      severity: 'high'
    });
  }

  public logAuthentication(
    userId: string,
    action: 'login' | 'logout' | 'token_refresh',
    ipAddress?: string,
    userAgent?: string
  ): void {
    this.logger.info('Authentication', {
      id: this.generateId(),
      timestamp: new Date(),
      userId,
      action,
      ipAddress,
      userAgent
    });
  }

  private generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  public getLogger(): winston.Logger {
    return this.logger;
  }
}
