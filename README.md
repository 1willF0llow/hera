# Hera - MCP Red Teaming Server

A comprehensive Model Context Protocol (MCP) server for conducting red teaming exercises with AI-powered vulnerability analysis and multi-tool integration.

## Features

- **Multi-Provider AI Integration**: OpenAI, Perplexity, and Manus for intelligent vulnerability analysis
- **Burp Suite Professional Integration**: Full REST API support for automated scanning
- **Open Source Security Tools**: Nmap, OWASP ZAP, Metasploit integration
- **Comprehensive Red Teaming Modules**:
  - Web Application Security (OWASP Top 10, API testing)
  - Network Infrastructure Reconnaissance
  - Social Engineering Simulation
- **Security Controls**: Token-based authentication, scope validation, audit logging
- **AI-Powered Analysis**: Vulnerability assessment, attack vector suggestions, report generation

## Architecture

```
hera/
├── src/
│   ├── server.ts                 # MCP server entry point
│   ├── tools/                    # Red teaming modules
│   │   ├── web-security.ts       # Web app security testing
│   │   ├── network-recon.ts      # Network enumeration
│   │   └── social-engineering.ts # Social engineering simulation
│   ├── providers/                # AI provider clients
│   │   ├── openai-client.ts
│   │   ├── perplexity-client.ts
│   │   ├── manus-client.ts
│   │   └── ai-router.ts          # Smart provider selection
│   ├── integrations/             # External tool integrations
│   │   ├── burp-suite.ts         # Burp REST API client
│   │   ├── nmap.ts
│   │   └── owasp-zap.ts
│   ├── auth/                     # Authentication & authorization
│   │   ├── token-manager.ts
│   │   └── scope-validator.ts
│   ├── audit/                    # Audit logging
│   │   └── logger.ts
│   └── types/                    # TypeScript definitions
├── config/                       # Configuration files
├── tests/                        # Test suite
└── logs/                         # Audit and error logs
```

## Installation

1. **Clone the repository**:
```bash
git clone <repository-url>
cd hera
```

2. **Install dependencies**:
```bash
npm install
```

3. **Configure environment variables**:
```bash
cp env.example .env
```

Edit `.env` with your API keys and configuration:

```env
# AI Provider API Keys
OPENAI_API_KEY=your_openai_api_key_here
PERPLEXITY_API_KEY=your_perplexity_api_key_here
MANUS_API_KEY=your_manus_api_key_here

# Burp Suite Professional Configuration
BURP_API_URL=http://localhost:8090
BURP_API_KEY=your_burp_api_key_here

# Authentication & Security
AUTH_SECRET=your_jwt_secret_here
JWT_EXPIRY=24h

# Logging Configuration
LOG_LEVEL=info
AUDIT_LOG_PATH=./logs/audit.log
ERROR_LOG_PATH=./logs/error.log
```

4. **Configure approved targets**:
Edit `config/approved-targets.json` to define your testing scope:

```json
{
  "domains": [
    {
      "domain": "example.com",
      "description": "Test domain for red teaming exercises",
      "approvedBy": "security-team",
      "approvedAt": "2024-01-01T00:00:00Z",
      "scope": ["*.example.com", "api.example.com"]
    }
  ],
  "ipRanges": [
    {
      "range": "192.168.1.0/24",
      "description": "Internal test network",
      "approvedBy": "security-team",
      "approvedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

## Setup Requirements

### Burp Suite Professional
1. Install Burp Suite Professional
2. Download and install the [Burp REST API extension](https://github.com/vmware/burp-rest-api)
3. Start Burp Suite with REST API enabled:
```bash
java --add-opens=java.desktop/javax.swing=ALL-UNNAMED \
     --add-opens=java.base/java.lang=ALL-UNNAMED \
     -cp "burpsuite_pro.jar:burp-rest-api-2.3.2.jar" \
     org.springframework.boot.loader.launch.JarLauncher
```

### OWASP ZAP
1. Download and install OWASP ZAP
2. Start ZAP with API enabled:
```bash
zap.sh -daemon -host 0.0.0.0 -port 8080 -config api.key=your-api-key
```

### Security Tools
Install required security tools:
```bash
# Nmap
sudo apt install nmap  # Ubuntu/Debian
brew install nmap      # macOS

# Other tools (optional)
sudo apt install nikto sqlmap
```

## Usage

### Starting the Server

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

### MCP Tools

The server provides the following MCP tools:

#### 1. Web Application Security Scanning
```json
{
  "name": "scan_web_app",
  "arguments": {
    "target": "https://example.com",
    "scanType": "active",
    "options": {
      "includeSubdomains": true,
      "authentication": {
        "type": "bearer",
        "credentials": "your-token"
      }
    }
  }
}
```

#### 2. Network Reconnaissance
```json
{
  "name": "enumerate_network",
  "arguments": {
    "target": "192.168.1.0/24",
    "scanType": "vulnerability",
    "options": {
      "ports": "1-1000",
      "timing": "T3",
      "scripts": ["vuln", "safe"]
    }
  }
}
```

#### 3. API Security Testing
```json
{
  "name": "test_api_security",
  "arguments": {
    "target": "https://api.example.com",
    "apiType": "rest",
    "endpoints": ["/users", "/posts"],
    "options": {
      "authentication": {
        "type": "api-key",
        "credentials": "your-api-key"
      }
    }
  }
}
```

#### 4. Phishing Simulation
```json
{
  "name": "simulate_phishing",
  "arguments": {
    "target": "example.com",
    "campaignType": "email",
    "template": "security-alert",
    "options": {
      "recipients": ["user@example.com"],
      "tracking": true
    }
  }
}
```

#### 5. Burp Suite Results Analysis
```json
{
  "name": "analyze_burp_results",
  "arguments": {
    "scanId": "scan-123",
    "analysisType": "vulnerabilities",
    "options": {
      "severityFilter": ["high", "critical"],
      "generateReport": true
    }
  }
}
```

#### 6. Report Generation
```json
{
  "name": "generate_report",
  "arguments": {
    "scanResults": ["scan-123", "scan-456"],
    "reportType": "executive",
    "options": {
      "includeRecommendations": true,
      "format": "html"
    }
  }
}
```

## Security Features

### Authentication & Authorization
- JWT-based token authentication
- Role-based permissions
- Scope validation for targets
- Rate limiting

### Audit Logging
- Comprehensive audit trail
- Security event logging
- Tool execution tracking
- AI analysis logging

### Safety Controls
- Approved targets whitelist
- Tool permission validation
- Time window restrictions
- Emergency stop capabilities

## Testing

Run the test suite:

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run linting
npm run lint
```

## Configuration

### AI Provider Configuration
Edit `config/tool-configs.json` to customize AI provider settings:

```json
{
  "aiProviders": {
    "openai": {
      "model": "gpt-4-turbo-preview",
      "maxTokens": 4000,
      "temperature": 0.3
    },
    "perplexity": {
      "model": "llama-3.1-sonar-large-128k-online",
      "maxTokens": 4000,
      "temperature": 0.2
    }
  }
}
```

### Tool Configuration
Configure security tool settings:

```json
{
  "burpSuite": {
    "apiUrl": "http://localhost:8090",
    "timeout": 300000,
    "scanOptions": {
      "maxScanTime": 3600000,
      "scanSpeed": "thorough"
    }
  },
  "nmap": {
    "defaultTiming": "T3",
    "maxHosts": 1000,
    "timeout": 300
  }
}
```

## API Documentation

### MCP Protocol
This server implements the Model Context Protocol (MCP) specification. All tools are exposed through the standard MCP interface.

### Tool Discovery
Use the `list_tools` MCP method to discover available tools and their schemas.

### Tool Execution
Use the `call_tool` MCP method to execute tools with the provided arguments.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
1. Check the documentation
2. Review the test cases
3. Open an issue on GitHub
4. Contact the security team

## Disclaimer

This tool is designed for authorized security testing only. Ensure you have proper authorization before conducting any red teaming activities. The authors are not responsible for any misuse of this tool.
