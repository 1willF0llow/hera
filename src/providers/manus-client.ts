import axios from 'axios';
import { AIProviderConfig, AIAnalysis, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class ManusClient {
  private apiKey: string;
  private baseUrl: string;
  private auditLogger: AuditLogger;

  constructor(config: AIProviderConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.manus.ai';
    this.auditLogger = AuditLogger.getInstance();
  }

  public async analyzeSecurityPosture(
    target: string,
    findings: string[],
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Analyze the security posture of ${target} based on these findings:
      
Findings:
${findings.map(f => `- ${f}`).join('\n')}

Provide:
1. Overall security risk assessment
2. Critical vulnerabilities prioritization
3. Attack surface analysis
4. Defense recommendations
5. Compliance considerations`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('manus', response, userId, target, confidence);

      return {
        provider: 'manus',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Manus security posture analysis',
        userId,
        target 
      });
      throw new RedTeamError('Failed to analyze security posture with Manus', 'AI_ANALYSIS_ERROR', 500);
    }
  }

  public async generateComplianceReport(
    findings: string[],
    framework: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Generate a compliance report for ${framework} based on these security findings:
      
Findings:
${findings.map(f => `- ${f}`).join('\n')}

Include:
1. Compliance gap analysis
2. Required controls mapping
3. Risk assessment
4. Remediation roadmap
5. Evidence documentation`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('manus', response, userId, framework, confidence);

      return {
        provider: 'manus',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Manus compliance report generation',
        userId,
        framework 
      });
      throw new RedTeamError('Failed to generate compliance report with Manus', 'AI_REPORT_ERROR', 500);
    }
  }

  public async assessBusinessImpact(
    vulnerabilities: string[],
    businessContext: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Assess the business impact of these vulnerabilities:
      
Vulnerabilities:
${vulnerabilities.map(v => `- ${v}`).join('\n')}

Business Context: ${businessContext}

Evaluate:
1. Financial impact potential
2. Operational disruption risk
3. Reputation damage assessment
4. Regulatory compliance impact
5. Customer trust implications
6. Recovery cost estimation`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('manus', response, userId, businessContext, confidence);

      return {
        provider: 'manus',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Manus business impact assessment',
        userId,
        businessContext 
      });
      throw new RedTeamError('Failed to assess business impact with Manus', 'AI_ASSESSMENT_ERROR', 500);
    }
  }

  public async generateExecutiveSummary(
    technicalFindings: string[],
    target: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Generate an executive summary for security findings on ${target}:
      
Technical Findings:
${technicalFindings.map(f => `- ${f}`).join('\n')}

Create:
1. Executive summary (2-3 paragraphs)
2. Key risk indicators
3. Business impact summary
4. Strategic recommendations
5. Resource requirements
6. Timeline for remediation`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('manus', response, userId, target, confidence);

      return {
        provider: 'manus',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Manus executive summary generation',
        userId,
        target 
      });
      throw new RedTeamError('Failed to generate executive summary with Manus', 'AI_SUMMARY_ERROR', 500);
    }
  }

  private async makeRequest(prompt: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/v1/chat/completions`,
        {
          model: 'gpt-4',
          messages: [
            {
              role: 'system',
              content: 'You are a senior cybersecurity consultant with expertise in risk assessment, compliance, and business impact analysis. Provide professional, actionable insights for security teams and executives.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 4000,
          temperature: 0.3
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      return response.data.choices[0]?.message?.content || '';
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new RedTeamError(
          `Manus API error: ${error.response?.data?.error?.message || error.message}`,
          'MANUS_API_ERROR',
          500
        );
      }
      throw error;
    }
  }

  private calculateConfidence(analysis: string): number {
    // Confidence based on business-focused analysis quality
    const hasBusinessTerms = /business|financial|operational|reputation|compliance|risk/.test(analysis.toLowerCase());
    const hasStructure = /^\d+\.|^[A-Z][a-z]+:|^##|^###/.test(analysis);
    const lengthScore = Math.min(analysis.length / 1500, 1);
    const businessScore = hasBusinessTerms ? 0.4 : 0;
    const structureScore = hasStructure ? 0.3 : 0;
    
    return Math.min((lengthScore + businessScore + structureScore) * 100, 100);
  }

  private extractRecommendations(analysis: string): string[] {
    const recommendations: string[] = [];
    const lines = analysis.split('\n');
    
    for (const line of lines) {
      if (line.toLowerCase().includes('recommend') || 
          line.toLowerCase().includes('suggest') ||
          line.toLowerCase().includes('should') ||
          line.toLowerCase().includes('consider') ||
          line.toLowerCase().includes('implement') ||
          line.toLowerCase().includes('establish')) {
        recommendations.push(line.trim());
      }
    }
    
    return recommendations.slice(0, 5);
  }
}
