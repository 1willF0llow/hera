import OpenAI from 'openai';
import { AIProviderConfig, AIAnalysis, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class OpenAIClient {
  private client: OpenAI;
  private auditLogger: AuditLogger;

  constructor(config: AIProviderConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl
    });
    this.auditLogger = AuditLogger.getInstance();
  }

  public async analyzeVulnerability(
    vulnerability: string,
    context: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = this.buildVulnerabilityAnalysisPrompt(vulnerability, context);
      
      const response = await this.client.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a cybersecurity expert specializing in vulnerability analysis and red teaming. Provide detailed, actionable analysis of security vulnerabilities.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.3
      });

      const analysis = response.choices[0]?.message?.content || '';
      const confidence = this.calculateConfidence(analysis);

      this.auditLogger.logAIAnalysis('openai', analysis, userId, vulnerability, confidence);

      return {
        provider: 'openai',
        analysis,
        recommendations: this.extractRecommendations(analysis),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OpenAI vulnerability analysis',
        userId,
        vulnerability 
      });
      throw new RedTeamError('Failed to analyze vulnerability with OpenAI', 'AI_ANALYSIS_ERROR', 500);
    }
  }

  public async generateRedTeamReport(
    findings: string[],
    target: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = this.buildReportGenerationPrompt(findings, target);
      
      const response = await this.client.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a senior cybersecurity consultant creating comprehensive red team reports. Generate professional, detailed reports that include executive summaries, technical findings, and actionable recommendations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.3
      });

      const analysis = response.choices[0]?.message?.content || '';
      const confidence = this.calculateConfidence(analysis);

      this.auditLogger.logAIAnalysis('openai', analysis, userId, target, confidence);

      return {
        provider: 'openai',
        analysis,
        recommendations: this.extractRecommendations(analysis),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OpenAI report generation',
        userId,
        target 
      });
      throw new RedTeamError('Failed to generate report with OpenAI', 'AI_REPORT_ERROR', 500);
    }
  }

  public async suggestAttackVectors(
    target: string,
    context: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = this.buildAttackVectorPrompt(target, context);
      
      const response = await this.client.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a red team specialist. Suggest creative, ethical attack vectors for security testing. Focus on realistic scenarios that help organizations improve their security posture.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 3000,
        temperature: 0.4
      });

      const analysis = response.choices[0]?.message?.content || '';
      const confidence = this.calculateConfidence(analysis);

      this.auditLogger.logAIAnalysis('openai', analysis, userId, target, confidence);

      return {
        provider: 'openai',
        analysis,
        recommendations: this.extractRecommendations(analysis),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'OpenAI attack vector suggestion',
        userId,
        target 
      });
      throw new RedTeamError('Failed to suggest attack vectors with OpenAI', 'AI_ATTACK_ERROR', 500);
    }
  }

  private buildVulnerabilityAnalysisPrompt(vulnerability: string, context: string): string {
    return `
Analyze the following security vulnerability:

Vulnerability: ${vulnerability}
Context: ${context}

Please provide:
1. Detailed analysis of the vulnerability
2. Potential impact and risk assessment
3. Specific remediation steps
4. Prevention strategies
5. Related CVEs or similar vulnerabilities

Format your response in a structured manner with clear sections.
    `.trim();
  }

  private buildReportGenerationPrompt(findings: string[], target: string): string {
    return `
Generate a comprehensive red team report for the following findings:

Target: ${target}
Findings: ${findings.join('\n- ')}

Please include:
1. Executive Summary
2. Methodology
3. Detailed Findings
4. Risk Assessment
5. Recommendations
6. Next Steps

Format as a professional security report suitable for both technical and executive audiences.
    `.trim();
  }

  private buildAttackVectorPrompt(target: string, context: string): string {
    return `
Suggest red team attack vectors for:

Target: ${target}
Context: ${context}

Consider:
1. Web application attacks
2. Network-based attacks
3. Social engineering approaches
4. Physical security considerations
5. Supply chain attacks

Provide specific, actionable attack vectors with implementation guidance.
    `.trim();
  }

  private calculateConfidence(analysis: string): number {
    // Simple confidence calculation based on analysis length and structure
    const hasStructure = /^\d+\.|^[A-Z][a-z]+:|^##|^###/.test(analysis);
    const lengthScore = Math.min(analysis.length / 1000, 1);
    const structureScore = hasStructure ? 0.3 : 0;
    
    return Math.min((lengthScore + structureScore) * 100, 100);
  }

  private extractRecommendations(analysis: string): string[] {
    const recommendations: string[] = [];
    const lines = analysis.split('\n');
    
    for (const line of lines) {
      if (line.toLowerCase().includes('recommend') || 
          line.toLowerCase().includes('suggest') ||
          line.toLowerCase().includes('should') ||
          line.toLowerCase().includes('consider')) {
        recommendations.push(line.trim());
      }
    }
    
    return recommendations.slice(0, 5); // Limit to top 5 recommendations
  }
}
