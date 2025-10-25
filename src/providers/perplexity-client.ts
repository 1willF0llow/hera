import axios from 'axios';
import { AIProviderConfig, AIAnalysis, RedTeamError } from '../types';
import { AuditLogger } from '../audit/logger';

export class PerplexityClient {
  private apiKey: string;
  private baseUrl: string;
  private auditLogger: AuditLogger;

  constructor(config: AIProviderConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.perplexity.ai';
    this.auditLogger = AuditLogger.getInstance();
  }

  public async researchCVE(
    cveId: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Research the latest information about CVE-${cveId}. Include:
      1. Vulnerability details and CVSS score
      2. Affected software versions
      3. Known exploits and proof-of-concepts
      4. Mitigation strategies
      5. Recent news or updates`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('perplexity', response, userId, cveId, confidence);

      return {
        provider: 'perplexity',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Perplexity CVE research',
        userId,
        cveId 
      });
      throw new RedTeamError('Failed to research CVE with Perplexity', 'AI_RESEARCH_ERROR', 500);
    }
  }

  public async researchExploit(
    vulnerability: string,
    target: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Research exploitation techniques for ${vulnerability} against ${target}. Include:
      1. Known exploit methods
      2. Required tools and techniques
      3. Step-by-step exploitation process
      4. Detection and prevention methods
      5. Recent case studies or examples`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('perplexity', response, userId, target, confidence);

      return {
        provider: 'perplexity',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Perplexity exploit research',
        userId,
        vulnerability,
        target 
      });
      throw new RedTeamError('Failed to research exploit with Perplexity', 'AI_RESEARCH_ERROR', 500);
    }
  }

  public async researchSecurityTrends(
    topic: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Research the latest security trends and threats related to ${topic}. Include:
      1. Current threat landscape
      2. Emerging attack vectors
      3. Industry best practices
      4. Regulatory requirements
      5. Future predictions`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('perplexity', response, userId, topic, confidence);

      return {
        provider: 'perplexity',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Perplexity security trends research',
        userId,
        topic 
      });
      throw new RedTeamError('Failed to research security trends with Perplexity', 'AI_RESEARCH_ERROR', 500);
    }
  }

  public async researchToolUsage(
    tool: string,
    scenario: string,
    userId: string
  ): Promise<AIAnalysis> {
    try {
      const prompt = `Research best practices for using ${tool} in ${scenario}. Include:
      1. Tool capabilities and features
      2. Optimal configuration settings
      3. Common use cases and examples
      4. Troubleshooting tips
      5. Integration with other tools`;

      const response = await this.makeRequest(prompt);
      const confidence = this.calculateConfidence(response);

      this.auditLogger.logAIAnalysis('perplexity', response, userId, tool, confidence);

      return {
        provider: 'perplexity',
        analysis: response,
        recommendations: this.extractRecommendations(response),
        confidence,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Perplexity tool usage research',
        userId,
        tool,
        scenario 
      });
      throw new RedTeamError('Failed to research tool usage with Perplexity', 'AI_RESEARCH_ERROR', 500);
    }
  }

  private async makeRequest(prompt: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: 'llama-3.1-sonar-large-128k-online',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 4000,
          temperature: 0.2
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
          `Perplexity API error: ${error.response?.data?.error?.message || error.message}`,
          'PERPLEXITY_API_ERROR',
          500
        );
      }
      throw error;
    }
  }

  private calculateConfidence(analysis: string): number {
    // Confidence based on analysis quality indicators
    const hasReferences = /https?:\/\/|www\.|\.com|\.org|\.edu/.test(analysis);
    const hasStructure = /^\d+\.|^[A-Z][a-z]+:|^##|^###/.test(analysis);
    const lengthScore = Math.min(analysis.length / 2000, 1);
    const referenceScore = hasReferences ? 0.3 : 0;
    const structureScore = hasStructure ? 0.2 : 0;
    
    return Math.min((lengthScore + referenceScore + structureScore) * 100, 100);
  }

  private extractRecommendations(analysis: string): string[] {
    const recommendations: string[] = [];
    const lines = analysis.split('\n');
    
    for (const line of lines) {
      if (line.toLowerCase().includes('recommend') || 
          line.toLowerCase().includes('suggest') ||
          line.toLowerCase().includes('should') ||
          line.toLowerCase().includes('consider') ||
          line.toLowerCase().includes('best practice')) {
        recommendations.push(line.trim());
      }
    }
    
    return recommendations.slice(0, 5);
  }
}
