import { SimulatePhishingArgs, ToolResult } from '../types/mcp-tools';
import { AIRouter } from '../providers/ai-router';
import { ScopeValidator } from '../auth/scope-validator';
import { AuditLogger } from '../audit/logger';
import { ValidationError } from '../types';

export class SocialEngineeringTool {
  private aiRouter: AIRouter;
  private scopeValidator: ScopeValidator;
  private auditLogger: AuditLogger;

  constructor(aiRouter: AIRouter) {
    this.aiRouter = aiRouter;
    this.scopeValidator = ScopeValidator.getInstance();
    this.auditLogger = AuditLogger.getInstance();
  }

  public async simulatePhishing(args: SimulatePhishingArgs, userId: string): Promise<ToolResult> {
    try {
      // Validate target scope
      this.scopeValidator.validateTarget(args.target, userId);

      // Validate action permissions
      if (!this.scopeValidator.validateAction('phishing')) {
        throw new ValidationError('Phishing simulation is not approved for this scope');
      }

      this.auditLogger.logRedTeamAction({
        userId,
        action: 'phishing_simulation',
        target: args.target,
        details: {
          campaignType: args.campaignType,
          template: args.template,
          options: args.options
        }
      });

      const results = await this.performPhishingSimulation(args, userId);
      
      return {
        success: true,
        data: results,
        metadata: {
          duration: results.duration || 0,
          tool: 'social-engineering',
          timestamp: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Phishing simulation',
        userId,
        target: args.target 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          duration: 0,
          tool: 'social-engineering',
          timestamp: new Date()
        }
      };
    }
  }

  private async performPhishingSimulation(args: SimulatePhishingArgs, userId: string): Promise<any> {
    const startTime = Date.now();

    try {
      // Generate phishing content using AI
      const phishingContent = await this.generatePhishingContent(args, userId);
      
      // Create campaign tracking
      const campaignId = this.generateCampaignId();
      
      // Simulate campaign execution
      const campaignResults = await this.executePhishingCampaign(args, phishingContent, campaignId);
      
      // AI analysis of campaign effectiveness
      let aiAnalysis = null;
      try {
        aiAnalysis = await this.aiRouter.suggestAttackVectors(
          args.target,
          `Phishing simulation results: ${JSON.stringify(campaignResults.summary)}`,
          userId
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI phishing analysis',
          userId,
          target: args.target 
        });
      }

      const duration = Date.now() - startTime;

      return {
        campaignId,
        target: args.target,
        campaignType: args.campaignType,
        phishingContent,
        campaignResults,
        aiAnalysis,
        summary: {
          totalSent: campaignResults.summary.totalSent,
          totalOpened: campaignResults.summary.totalOpened,
          totalClicked: campaignResults.summary.totalClicked,
          totalSubmitted: campaignResults.summary.totalSubmitted,
          successRate: campaignResults.summary.successRate
        },
        duration,
        timestamp: new Date()
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Phishing simulation execution',
        userId,
        target: args.target 
      });
      throw error;
    }
  }

  private async generatePhishingContent(args: SimulatePhishingArgs, userId: string): Promise<any> {
    try {
      const prompt = this.buildPhishingPrompt(args);
      
      // Use AI to generate realistic phishing content
      const aiResponse = await this.aiRouter.suggestAttackVectors(
        args.target,
        prompt,
        userId
      );

      return {
        subject: this.extractSubject(aiResponse.analysis),
        body: this.extractBody(aiResponse.analysis),
        pretext: args.options?.pretext || this.extractPretext(aiResponse.analysis),
        attachments: args.options?.attachments || [],
        tracking: args.options?.tracking || false
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Phishing content generation',
        userId,
        target: args.target 
      });
      
      // Fallback to template-based content
      return this.generateTemplateContent(args);
    }
  }

  private buildPhishingPrompt(args: SimulatePhishingArgs): string {
    return `
Generate a realistic phishing ${args.campaignType} for ${args.target} using the template: ${args.template}

Requirements:
1. Create a compelling subject line
2. Write a convincing email body
3. Include a realistic pretext
4. Make it appear legitimate and urgent
5. Focus on social engineering techniques
6. Consider the target organization's context

Template: ${args.template}
Target: ${args.target}
Campaign Type: ${args.campaignType}
    `.trim();
  }

  private extractSubject(analysis: string): string {
    // Extract subject line from AI analysis
    const subjectMatch = analysis.match(/Subject[:\s]+(.+)/i);
    return subjectMatch?.[1]?.trim() || 'Urgent: Action Required';
  }

  private extractBody(analysis: string): string {
    // Extract email body from AI analysis
    const bodyMatch = analysis.match(/Body[:\s]+([\s\S]+?)(?=Subject|$)/i);
    return bodyMatch?.[1]?.trim() || 'Please review the attached document and take immediate action.';
  }

  private extractPretext(analysis: string): string {
    // Extract pretext from AI analysis
    const pretextMatch = analysis.match(/Pretext[:\s]+(.+)/i);
    return pretextMatch?.[1]?.trim() || 'IT Security Update';
  }

  private generateTemplateContent(args: SimulatePhishingArgs): any {
    const templates = {
      email: {
        subject: 'Security Alert: Immediate Action Required',
        body: 'Dear Employee,\n\nWe have detected suspicious activity on your account. Please verify your credentials immediately by clicking the link below.\n\n[Phishing Link]\n\nIT Security Team',
        pretext: 'IT Security Alert'
      },
      sms: {
        subject: 'Security Code Required',
        body: 'Your account has been locked due to suspicious activity. Reply with your verification code: [CODE]\n\nIf you did not request this, please contact support immediately.',
        pretext: 'Account Security'
      },
      social: {
        subject: 'Connection Request',
        body: 'Hi! I noticed we have mutual connections. I\'d like to connect and share some interesting opportunities.',
        pretext: 'Professional Networking'
      }
    };

    return templates[args.campaignType as keyof typeof templates] || templates.email;
  }

  private async executePhishingCampaign(
    args: SimulatePhishingArgs,
    content: any,
    campaignId: string
  ): Promise<any> {
    // Simulate campaign execution
    const recipients = args.options?.recipients || this.generateTestRecipients(args.target);
    
      const results = {
        campaignId,
        recipients: recipients.length,
        sent: 0,
        opened: 0,
        clicked: 0,
        submitted: 0,
        errors: [] as Array<{recipient: string; error: string}>
      };

    // Simulate sending emails
    for (const recipient of recipients) {
      try {
        // Simulate email sending
        await this.simulateEmailSend(recipient, content);
        results.sent++;
        
        // Simulate user interactions
        if (Math.random() > 0.3) { // 70% open rate
          results.opened++;
          
          if (Math.random() > 0.5) { // 50% click rate
            results.clicked++;
            
            if (Math.random() > 0.3) { // 30% submission rate
              results.submitted++;
            }
          }
        }
      } catch (error) {
        results.errors.push({
          recipient,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return {
      results,
      summary: {
        totalSent: results.sent,
        totalOpened: results.opened,
        totalClicked: results.clicked,
        totalSubmitted: results.submitted,
        successRate: results.sent > 0 ? (results.submitted / results.sent) * 100 : 0
      }
    };
  }

  private generateTestRecipients(target: string): string[] {
    // Generate test recipients based on target domain
    const domains = target.includes('.') ? [target] : [`${target}.com`, `${target}.org`];
    const commonNames = ['john', 'jane', 'admin', 'user', 'test', 'demo'];
    
    return domains.flatMap(domain => 
      commonNames.map(name => `${name}@${domain}`)
    );
  }

  private async simulateEmailSend(recipient: string, content: any): Promise<void> {
    // Simulate email sending delay
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000));
    
    this.auditLogger.logToolExecution(
      'phishing-simulator',
      'send_email',
      'system',
      recipient,
      'success',
      { subject: content.subject }
    );
  }

  private generateCampaignId(): string {
    return `phish_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  public async generateCredentialHarvestingPage(
    target: string,
    pretext: string,
    userId: string
  ): Promise<ToolResult> {
    try {
      this.scopeValidator.validateTarget(target, userId);

      this.auditLogger.logRedTeamAction({
        userId,
        action: 'credential_harvesting_simulation',
        target,
        details: { pretext }
      });

      // Generate realistic login page
      const harvestPage = await this.createHarvestPage(target, pretext);
      
      // AI analysis of harvest page effectiveness
      let aiAnalysis = null;
      try {
        aiAnalysis = await this.aiRouter.suggestAttackVectors(
          target,
          `Credential harvesting page created for ${target} with pretext: ${pretext}`,
          userId
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI harvest page analysis',
          userId,
          target 
        });
      }

      return {
        success: true,
        data: {
          target,
          pretext,
          harvestPage,
          aiAnalysis,
          summary: {
            pageCreated: true,
            trackingEnabled: true,
            realisticLevel: 'high'
          }
        },
        metadata: {
          duration: 0,
          tool: 'credential-harvesting',
          timestamp: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Credential harvesting simulation',
        userId,
        target 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          duration: 0,
          tool: 'credential-harvesting',
          timestamp: new Date()
        }
      };
    }
  }

  private async createHarvestPage(target: string, pretext: string): Promise<any> {
    // Generate realistic login page HTML
    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>${pretext} - ${target}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 400px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .logo { text-align: center; margin-bottom: 30px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 5px; font-weight: bold; }
        input[type="text"], input[type="password"] { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; }
        button { width: 100%; padding: 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; }
        button:hover { background: #0056b3; }
        .alert { background: #f8d7da; color: #721c24; padding: 10px; border-radius: 4px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">
            <h2>${target}</h2>
        </div>
        <div class="alert">
            <strong>Security Notice:</strong> ${pretext}
        </div>
        <form id="loginForm">
            <div class="form-group">
                <label for="username">Username:</label>
                <input type="text" id="username" name="username" required>
            </div>
            <div class="form-group">
                <label for="password">Password:</label>
                <input type="password" id="password" name="password" required>
            </div>
            <button type="submit">Sign In</button>
        </form>
    </div>
    <script>
        document.getElementById('loginForm').addEventListener('submit', function(e) {
            e.preventDefault();
            // Simulate credential capture
            console.log('Credentials captured:', {
                username: document.getElementById('username').value,
                password: document.getElementById('password').value,
                timestamp: new Date().toISOString()
            });
            alert('Invalid credentials. Please try again.');
        });
    </script>
</body>
</html>
    `.trim();

    return {
      html,
      url: `https://${target}-security.${this.generateRandomDomain()}`,
      trackingId: this.generateCampaignId(),
      features: {
        responsive: true,
        realistic: true,
        tracking: true,
        ssl: true
      }
    };
  }

  private generateRandomDomain(): string {
    const domains = ['com', 'org', 'net', 'co', 'io'];
    return domains[Math.floor(Math.random() * domains.length)] || 'com';
  }

  public async analyzeSocialMediaPresence(
    target: string,
    userId: string
  ): Promise<ToolResult> {
    try {
      this.scopeValidator.validateTarget(target, userId);

      this.auditLogger.logRedTeamAction({
        userId,
        action: 'social_media_analysis',
        target,
        details: {}
      });

      // Simulate social media reconnaissance
      const socialMediaData = await this.gatherSocialMediaInfo(target);
      
      // AI analysis of social media findings
      let aiAnalysis = null;
      try {
        aiAnalysis = await this.aiRouter.suggestAttackVectors(
          target,
          `Social media analysis for ${target}: ${JSON.stringify(socialMediaData.summary)}`,
          userId
        );
      } catch (error) {
        this.auditLogger.logError(error as Error, { 
          context: 'AI social media analysis',
          userId,
          target 
        });
      }

      return {
        success: true,
        data: {
          target,
          socialMediaData,
          aiAnalysis,
          summary: {
            platformsFound: socialMediaData.platforms.length,
            totalPosts: socialMediaData.summary.totalPosts,
            employeesFound: socialMediaData.summary.employeesFound,
            riskLevel: socialMediaData.summary.riskLevel
          }
        },
        metadata: {
          duration: 0,
          tool: 'social-media-analysis',
          timestamp: new Date()
        }
      };
    } catch (error) {
      this.auditLogger.logError(error as Error, { 
        context: 'Social media analysis',
        userId,
        target 
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          duration: 0,
          tool: 'social-media-analysis',
          timestamp: new Date()
        }
      };
    }
  }

  private async gatherSocialMediaInfo(target: string): Promise<any> {
    // Simulate social media data gathering
    const platforms = ['LinkedIn', 'Twitter', 'Facebook', 'Instagram'];
    const foundPlatforms = platforms.filter(() => Math.random() > 0.3);
    
    const socialMediaData = {
      platforms: foundPlatforms,
      posts: foundPlatforms.map(platform => ({
        platform,
        count: Math.floor(Math.random() * 100),
        recentActivity: Math.random() > 0.5
      })),
      employees: Array.from({ length: Math.floor(Math.random() * 20) }, (_, i) => ({
        name: `Employee ${i + 1}`,
        position: ['Manager', 'Developer', 'Analyst', 'Director'][Math.floor(Math.random() * 4)],
        platform: foundPlatforms[Math.floor(Math.random() * foundPlatforms.length)] || 'LinkedIn'
      })),
      summary: {
        totalPosts: foundPlatforms.reduce((sum, _, i) => sum + Math.floor(Math.random() * 100), 0),
        employeesFound: Math.floor(Math.random() * 20),
        riskLevel: Math.random() > 0.5 ? 'high' : 'medium'
      }
    };

    return socialMediaData;
  }
}
