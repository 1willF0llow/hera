import { WebSecurityTool } from '../../src/tools/web-security';
import { AIRouter } from '../../src/providers/ai-router';
import { ScopeValidator } from '../../src/auth/scope-validator';
import { ValidationError } from '../../src/types';

// Mock dependencies
jest.mock('../../src/integrations/burp-suite');
jest.mock('../../src/integrations/owasp-zap');
jest.mock('../../src/providers/ai-router');
jest.mock('../../src/auth/scope-validator');
jest.mock('../../src/audit/logger');

describe('WebSecurityTool', () => {
  let webSecurityTool: WebSecurityTool;
  let mockAIRouter: jest.Mocked<AIRouter>;
  let mockScopeValidator: jest.Mocked<ScopeValidator>;

  beforeEach(() => {
    mockAIRouter = {
      analyzeVulnerability: jest.fn(),
      generateReport: jest.fn(),
      suggestAttackVectors: jest.fn()
    } as any;

    mockScopeValidator = {
      validateTarget: jest.fn(),
      validateTool: jest.fn().mockReturnValue(true),
      validateAction: jest.fn().mockReturnValue(true)
    } as any;

    // Mock ScopeValidator.getInstance
    (ScopeValidator.getInstance as jest.Mock).mockReturnValue(mockScopeValidator);

    webSecurityTool = new WebSecurityTool(mockAIRouter);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('scanWebApp', () => {
    const validArgs = {
      target: 'https://example.com',
      scanType: 'active' as const,
      options: {
        includeSubdomains: true,
        customHeaders: { 'User-Agent': 'Test-Scanner' }
      }
    };

    it('should successfully scan a web application', async () => {
      const userId = 'test-user';
      
      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(true);

      const result = await webSecurityTool.scanWebApp(validArgs, userId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.metadata.tool).toBe('web-security');
    });

    it('should validate target scope before scanning', async () => {
      const userId = 'test-user';
      
      mockScopeValidator.validateTarget.mockImplementation(() => {
        throw new ValidationError('Target not in approved scope');
      });

      const result = await webSecurityTool.scanWebApp(validArgs, userId);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Target not in approved scope');
    });

    it('should validate tool permissions', async () => {
      const userId = 'test-user';
      
      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(false);

      const result = await webSecurityTool.scanWebApp(validArgs, userId);

      expect(result.success).toBe(false);
      expect(result.error).toContain('No web security tools are approved');
    });

    it('should handle scan errors gracefully', async () => {
      const userId = 'test-user';
      
      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(true);

      // Mock Burp Suite client to throw error
      const { BurpSuiteClient } = require('../../src/integrations/burp-suite');
      BurpSuiteClient.prototype.startScan = jest.fn().mockRejectedValue(new Error('Scan failed'));

      const result = await webSecurityTool.scanWebApp(validArgs, userId);

      expect(result.success).toBe(true); // Should still return success but with error details
    });
  });

  describe('testApiSecurity', () => {
    const validArgs = {
      target: 'https://api.example.com',
      endpoints: ['/users', '/posts', '/comments'],
      userId: 'test-user',
      options: {
        authentication: {
          type: 'bearer' as const,
          credentials: 'test-token'
        }
      }
    };

    it('should successfully test API security', async () => {
      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(true);

      const result = await webSecurityTool.testApiSecurity(
        validArgs.target,
        validArgs.endpoints,
        validArgs.userId,
        validArgs.options
      );

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.target).toBe(validArgs.target);
      expect(result.data.endpoints).toEqual(validArgs.endpoints);
    });

    it('should validate target scope before testing', async () => {
      mockScopeValidator.validateTarget.mockImplementation(() => {
        throw new ValidationError('Target not in approved scope');
      });

      const result = await webSecurityTool.testApiSecurity(
        validArgs.target,
        validArgs.endpoints,
        validArgs.userId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Target not in approved scope');
    });

    it('should include AI analysis in results', async () => {
      const mockAnalysis = {
        provider: 'openai' as const,
        analysis: 'API security analysis results',
        recommendations: ['Implement rate limiting', 'Add input validation'],
        confidence: 85,
        timestamp: new Date()
      };

      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(true);
      mockAIRouter.analyzeVulnerability.mockResolvedValue(mockAnalysis);

      const result = await webSecurityTool.testApiSecurity(
        validArgs.target,
        validArgs.endpoints,
        validArgs.userId
      );

      expect(result.success).toBe(true);
      expect(result.data.aiAnalysis).toEqual(mockAnalysis);
    });
  });

  describe('error handling', () => {
    it('should handle network errors gracefully', async () => {
      const userId = 'test-user';
      const args = {
        target: 'https://example.com',
        scanType: 'active' as const
      };

      mockScopeValidator.validateTarget.mockResolvedValue(true);
      mockScopeValidator.validateTool.mockReturnValue(true);

      // Mock network error
      const { BurpSuiteClient } = require('../../src/integrations/burp-suite');
      BurpSuiteClient.prototype.startScan = jest.fn().mockRejectedValue(
        new Error('Network connection failed')
      );

      const result = await webSecurityTool.scanWebApp(args, userId);

      expect(result.success).toBe(true); // Should handle error gracefully
    });

    it('should log errors for debugging', async () => {
      const userId = 'test-user';
      const args = {
        target: 'https://example.com',
        scanType: 'active' as const
      };

      mockScopeValidator.validateTarget.mockImplementation(() => {
        throw new Error('Unexpected error');
      });

      const result = await webSecurityTool.scanWebApp(args, userId);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unexpected error');
    });
  });
});
