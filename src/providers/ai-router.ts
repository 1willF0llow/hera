import { OpenAIClient } from './openai-client';
import { PerplexityClient } from './perplexity-client';
import { ManusClient } from './manus-client';
import { AIProviderConfig, AIAnalysis, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class AIRouter {
  private openaiClient: OpenAIClient;
  private perplexityClient: PerplexityClient;
  private manusClient: ManusClient;
  private auditLogger: AuditLogger;

  constructor(configs: {
    openai: AIProviderConfig;
    perplexity: AIProviderConfig;
    manus: AIProviderConfig;
  }) {
    this.openaiClient = new OpenAIClient(configs.openai);
    this.perplexityClient = new PerplexityClient(configs.perplexity);
    this.manusClient = new ManusClient(configs.manus);
    this.auditLogger = AuditLogger.getInstance();
  }

  public async analyzeVulnerability(
    vulnerability: string,
    context: string,
    userId: string,
    preferredProvider?: 'openai' | 'perplexity' | 'manus'
  ): Promise<AIAnalysis> {
    const providers = this.getProviderOrder(preferredProvider, 'analysis');
    
    for (const provider of providers) {
      try {
        switch (provider) {
          case 'openai':
            return await this.openaiClient.analyzeVulnerability(vulnerability, context, userId);
          case 'perplexity':
            return await this.perplexityClient.researchExploit(vulnerability, context, userId);
          case 'manus':
            return await this.manusClient.analyzeSecurityPosture(context, [vulnerability], userId);
          default:
            throw new RedTeamError(`Unknown provider: ${provider}`, 'INVALID_PROVIDER', 400);
        }
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI provider analysis',
          provider,
          userId,
          vulnerability 
        });
        
        // Try next provider if current one fails
        if (providers.indexOf(provider) === providers.length - 1) {
          throw error; // Last provider failed
        }
      }
    }
    
    throw new RedTeamError('All AI providers failed', 'ALL_PROVIDERS_FAILED', 500);
  }

  public async generateReport(
    findings: string[],
    target: string,
    userId: string,
    reportType: 'technical' | 'executive' | 'compliance' = 'technical'
  ): Promise<AIAnalysis> {
    const providers = this.getProviderOrderForReport(reportType);
    
    for (const provider of providers) {
      try {
        switch (provider) {
          case 'openai':
            return await this.openaiClient.generateRedTeamReport(findings, target, userId);
          case 'manus':
            if (reportType === 'compliance') {
              return await this.manusClient.generateComplianceReport(findings, 'ISO27001', userId);
            } else if (reportType === 'executive') {
              return await this.manusClient.generateExecutiveSummary(findings, target, userId);
            }
            return await this.manusClient.analyzeSecurityPosture(target, findings, userId);
          case 'perplexity':
            return await this.perplexityClient.researchSecurityTrends(`security report for ${target}`, userId);
          default:
            throw new RedTeamError(`Unknown provider: ${provider}`, 'INVALID_PROVIDER', 400);
        }
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI provider report generation',
          provider,
          userId,
          target,
          reportType 
        });
        
        if (providers.indexOf(provider) === providers.length - 1) {
          throw error;
        }
      }
    }
    
    throw new RedTeamError('All AI providers failed', 'ALL_PROVIDERS_FAILED', 500);
  }

  public async researchCVE(
    cveId: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      return await this.perplexityClient.researchCVE(cveId, userId);
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'CVE research',
        userId,
        cveId 
      });
      throw error;
    }
  }

  public async suggestAttackVectors(
    target: string,
    context: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      return await this.openaiClient.suggestAttackVectors(target, context, userId);
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Attack vector suggestion',
        userId,
        target 
      });
      throw error;
    }
  }

  public async assessBusinessImpact(
    vulnerabilities: string[],
    businessContext: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      return await this.manusClient.assessBusinessImpact(vulnerabilities, businessContext, userId);
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Business impact assessment',
        userId,
        businessContext 
      });
      throw error;
    }
  }

  public async researchSecurityTrends(
    topic: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      return await this.perplexityClient.researchSecurityTrends(topic, userId);
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Security trends research',
        userId,
        topic 
      });
      throw error;
    }
  }

  private getProviderOrder(
    preferred?: string,
    taskType: 'analysis' | 'research' | 'report' = 'analysis'
  ): string[] {
    const defaultOrder = {
      analysis: ['openai', 'manus', 'perplexity'],
      research: ['perplexity', 'openai', 'manus'],
      report: ['manus', 'openai', 'perplexity']
    };

    const order = defaultOrder[taskType];
    
    if (preferred && order.includes(preferred)) {
      return [preferred, ...order.filter(p => p !== preferred)];
    }
    
    return order;
  }

  private getProviderOrderForReport(reportType: string): string[] {
    switch (reportType) {
      case 'executive':
        return ['manus', 'openai', 'perplexity'];
      case 'compliance':
        return ['manus', 'openai', 'perplexity'];
      case 'technical':
      default:
        return ['openai', 'manus', 'perplexity'];
    }
  }

  public async getProviderStatus(): Promise<{
    openai: boolean;
    perplexity: boolean;
    manus: boolean;
  }> {
    const status = {
      openai: false,
      perplexity: false,
      manus: false
    };

    // Test each provider with a simple request
    try {
      await this.openaiClient.analyzeVulnerability('test', 'test', 'system');
      status.openai = true;
    } catch {
      status.openai = false;
    }

    try {
      await this.perplexityClient.researchCVE('CVE-2023-0001', 'system');
      status.perplexity = true;
    } catch {
      status.perplexity = false;
    }

    try {
      await this.manusClient.analyzeSecurityPosture('test', ['test'], 'system');
      status.manus = true;
    } catch {
      status.manus = false;
    }

    return status;
  }
}
