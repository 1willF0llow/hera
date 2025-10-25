// Test setup file
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Mock external dependencies
jest.mock('axios');
jest.mock('child_process');

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error';
process.env.AUDIT_LOG_PATH = './tests/logs/audit.log';
process.env.ERROR_LOG_PATH = './tests/logs/error.log';

// Global test timeout
jest.setTimeout(30000);
