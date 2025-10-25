import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { WebSecurityTool } from './tools/web-security';
import { NetworkReconTool } from './tools/network-recon';
import { SocialEngineeringTool } from './tools/social-engineering';
import { AIRouter } from './providers/ai-router';
import { TokenManager } from './auth/token-manager';
import { ScopeValidator } from './auth/scope-validator';
import { AuditLogger } from './audit/logger';
import { ValidationError } from './types';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

class RedTeamMCPServer {
  private server: Server;
  private webSecurityTool!: WebSecurityTool;
  private networkReconTool!: NetworkReconTool;
  private socialEngineeringTool!: SocialEngineeringTool;
  private aiRouter!: AIRouter;
  private tokenManager!: TokenManager;
  private auditLogger!: AuditLogger;

  constructor() {
    this.server = new Server(
      {
        name: 'hera-red-teaming-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.initializeComponents();
    this.setupHandlers();
  }

  private initializeComponents(): void {
    // Initialize AI router with provider configurations
    this.aiRouter = new AIRouter({
      openai: {
        name: 'openai',
        apiKey: process.env['OPENAI_API_KEY'] || '',
        baseUrl: process.env['OPENAI_BASE_URL'] || undefined,
        model: process.env['OPENAI_MODEL'] || 'gpt-4-turbo-preview'
      },
      perplexity: {
        name: 'perplexity',
        apiKey: process.env['PERPLEXITY_API_KEY'] || '',
        baseUrl: process.env['PERPLEXITY_BASE_URL'] || undefined,
        model: process.env['PERPLEXITY_MODEL'] || 'llama-3.1-sonar-large-128k-online'
      },
      manus: {
        name: 'manus',
        apiKey: process.env['MANUS_API_KEY'] || '',
        baseUrl: process.env['MANUS_BASE_URL'] || undefined,
        model: process.env['MANUS_MODEL'] || 'gpt-4'
      }
    });

    // Initialize tools
    this.webSecurityTool = new WebSecurityTool(this.aiRouter);
    this.networkReconTool = new NetworkReconTool(this.aiRouter);
    this.socialEngineeringTool = new SocialEngineeringTool(this.aiRouter);

    // Initialize auth components
    this.tokenManager = TokenManager.getInstance();
    this.auditLogger = AuditLogger.getInstance();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'scan_web_app',
            description: 'Perform comprehensive web application security scanning using Burp Suite and OWASP ZAP',
            inputSchema: {
              type: 'object',
              properties: {
                target: {
                  type: 'string',
                  description: 'Target URL or domain to scan'
                },
                scanType: {
                  type: 'string',
                  enum: ['active', 'passive'],
                  description: 'Type of scan to perform'
                },
                options: {
                  type: 'object',
                  properties: {
                    includeSubdomains: { type: 'boolean' },
                    customHeaders: { type: 'object' },
                    authentication: {
                      type: 'object',
                      properties: {
                        type: { type: 'string', enum: ['basic', 'bearer', 'cookie'] },
                        credentials: { type: 'string' }
                      }
                    }
                  }
                }
              },
              required: ['target', 'scanType']
            }
          },
          {
            name: 'enumerate_network',
            description: 'Perform network reconnaissance and vulnerability scanning using Nmap',
            inputSchema: {
              type: 'object',
              properties: {
                target: {
                  type: 'string',
                  description: 'Target IP address, range, or hostname'
                },
                scanType: {
                  type: 'string',
                  enum: ['discovery', 'port', 'service', 'vulnerability'],
                  description: 'Type of network scan to perform'
                },
                options: {
                  type: 'object',
                  properties: {
                    ports: { type: 'string' },
                    timing: { type: 'string', enum: ['T0', 'T1', 'T2', 'T3', 'T4', 'T5'] },
                    scripts: { type: 'array', items: { type: 'string' } },
                    outputFormat: { type: 'string', enum: ['json', 'xml', 'text'] }
                  }
                }
              },
              required: ['target', 'scanType']
            }
          },
          {
            name: 'test_api_security',
            description: 'Test API endpoints for security vulnerabilities',
            inputSchema: {
              type: 'object',
              properties: {
                target: {
                  type: 'string',
                  description: 'Base URL of the API'
                },
                apiType: {
                  type: 'string',
                  enum: ['rest', 'graphql', 'soap'],
                  description: 'Type of API to test'
                },
                endpoints: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'List of API endpoints to test'
                },
                options: {
                  type: 'object',
                  properties: {
                    authentication: {
                      type: 'object',
                      properties: {
                        type: { type: 'string', enum: ['basic', 'bearer', 'api-key'] },
                        credentials: { type: 'string' }
                      }
                    },
                    testCases: { type: 'array', items: { type: 'string' } },
                    rateLimit: { type: 'boolean' }
                  }
                }
              },
              required: ['target', 'apiType', 'endpoints']
            }
          },
          {
            name: 'simulate_phishing',
            description: 'Simulate phishing campaigns for security awareness testing',
            inputSchema: {
              type: 'object',
              properties: {
                target: {
                  type: 'string',
                  description: 'Target organization or domain'
                },
                campaignType: {
                  type: 'string',
                  enum: ['email', 'sms', 'social'],
                  description: 'Type of phishing campaign'
                },
                template: {
                  type: 'string',
                  description: 'Phishing template to use'
                },
                options: {
                  type: 'object',
                  properties: {
                    recipients: { type: 'array', items: { type: 'string' } },
                    pretext: { type: 'string' },
                    attachments: { type: 'array', items: { type: 'string' } },
                    tracking: { type: 'boolean' }
                  }
                }
              },
              required: ['target', 'campaignType', 'template']
            }
          },
          {
            name: 'analyze_burp_results',
            description: 'Analyze Burp Suite scan results and generate security insights',
            inputSchema: {
              type: 'object',
              properties: {
                projectFile: {
                  type: 'string',
                  description: 'Path to Burp Suite project file'
                },
                scanId: {
                  type: 'string',
                  description: 'Burp Suite scan ID'
                },
                analysisType: {
                  type: 'string',
                  enum: ['vulnerabilities', 'traffic', 'issues'],
                  description: 'Type of analysis to perform'
                },
                options: {
                  type: 'object',
                  properties: {
                    severityFilter: { type: 'array', items: { type: 'string' } },
                    includeDetails: { type: 'boolean' },
                    generateReport: { type: 'boolean' }
                  }
                }
              },
              required: ['analysisType']
            }
          },
          {
            name: 'generate_report',
            description: 'Generate comprehensive security assessment reports',
            inputSchema: {
              type: 'object',
              properties: {
                scanResults: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'List of scan result IDs to include in report'
                },
                reportType: {
                  type: 'string',
                  enum: ['executive', 'technical', 'compliance'],
                  description: 'Type of report to generate'
                },
                options: {
                  type: 'object',
                  properties: {
                    includeRecommendations: { type: 'boolean' },
                    includeRemediation: { type: 'boolean' },
                    format: { type: 'string', enum: ['pdf', 'html', 'json'] },
                    template: { type: 'string' }
                  }
                }
              },
              required: ['scanResults', 'reportType']
            }
          }
        ]
      };
    });

    // Handle tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        const { name, arguments: args } = request.params;
        
        // Extract authentication token from request context
        const authToken = this.extractAuthToken(request);
        const userId = authToken ? this.tokenManager.extractUserId(authToken) : 'anonymous';

        // Log tool execution
        this.auditLogger.logRedTeamAction({
          userId,
          action: `mcp_tool_${name}`,
          details: { tool: name, arguments: args }
        });

        let result;

        switch (name) {
          case 'scan_web_app':
            result = await this.webSecurityTool.scanWebApp(args as any, userId);
            break;

          case 'enumerate_network':
            result = await this.networkReconTool.enumerateNetwork(args as any, userId);
            break;

          case 'test_api_security':
            result = await this.webSecurityTool.testApiSecurity(
              (args as any).target,
              (args as any).endpoints,
              userId,
              (args as any).options
            );
            break;

          case 'simulate_phishing':
            result = await this.socialEngineeringTool.simulatePhishing(args as any, userId);
            break;

          case 'analyze_burp_results':
            result = await this.analyzeBurpResults(args, userId);
            break;

          case 'generate_report':
            result = await this.generateReport(args, userId);
            break;

          default:
            throw new ValidationError(`Unknown tool: ${name}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'MCP tool execution',
          tool: request.params.name,
          arguments: request.params.arguments 
        });

        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ]
        };
      }
    });
  }

  private extractAuthToken(request: any): string | null {
    // Extract token from request headers or context
    // This is a simplified implementation
    return request.headers?.authorization?.replace('Bearer ', '') || null;
  }

  private async analyzeBurpResults(args: any, _userId: string): Promise<any> {
    // Implementation for Burp results analysis
    const { analysisType } = args;
    
    // This would integrate with Burp Suite client
    // For now, return a placeholder response
    return {
      success: true,
      data: {
        analysisType,
        findings: [],
        summary: {
          totalIssues: 0,
          criticalCount: 0,
          highCount: 0,
          mediumCount: 0,
          lowCount: 0
        }
      }
    };
  }

  private async generateReport(args: any, userId: string): Promise<any> {
    // Implementation for report generation
    const { scanResults, reportType } = args;
    
    // This would use AI to generate comprehensive reports
    try {
      const report = await this.aiRouter.generateReport(
        scanResults,
        'Security Assessment Report',
        userId,
        reportType
      );

      return {
        success: true,
        data: {
          reportType,
          report: report.analysis,
          recommendations: report.recommendations,
          confidence: report.confidence,
          generatedAt: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Report generation',
        userId,
        reportType 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Report generation failed'
      };
    }
  }

  public async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    
    this.auditLogger.logRedTeamAction({
      userId: 'system',
      action: 'mcp_server_start',
      details: { version: '1.0.0' }
    });

    console.error('Hera Red Teaming MCP Server started');
  }
}

// Start the server
const server = new RedTeamMCPServer();
server.start().catch(console.error);
