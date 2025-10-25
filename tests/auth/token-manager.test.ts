import { TokenManager } from '../../src/auth/token-manager';
import { AuthError } from '../../src/types';

describe('TokenManager', () => {
  let tokenManager: TokenManager;

  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-secret';
    process.env.JWT_EXPIRY = '1h';
    tokenManager = TokenManager.getInstance();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const token = tokenManager.generateToken('user123', ['read', 'write'], ['target1', 'target2']);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should include user ID, permissions, and scope in token', () => {
      const userId = 'user123';
      const permissions = ['read', 'write'];
      const scope = ['target1', 'target2'];
      
      const token = tokenManager.generateToken(userId, permissions, scope);
      const decoded = tokenManager.verifyToken(token);
      
      expect(decoded.userId).toBe(userId);
      expect(decoded.permissions).toEqual(permissions);
      expect(decoded.scope).toEqual(scope);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['target1']);
      const decoded = tokenManager.verifyToken(token);
      
      expect(decoded.userId).toBe('user123');
      expect(decoded.permissions).toEqual(['read']);
      expect(decoded.scope).toEqual(['target1']);
    });

    it('should throw AuthError for invalid token', () => {
      expect(() => {
        tokenManager.verifyToken('invalid-token');
      }).toThrow(AuthError);
    });

    it('should throw AuthError for expired token', () => {
      // Mock Date.now to simulate expired token
      const originalDateNow = Date.now;
      Date.now = jest.fn(() => Date.now() + 2 * 60 * 60 * 1000); // 2 hours later
      
      const token = tokenManager.generateToken('user123', ['read'], ['target1']);
      
      expect(() => {
        tokenManager.verifyToken(token);
      }).toThrow(AuthError);
      
      Date.now = originalDateNow;
    });
  });

  describe('hasPermission', () => {
    it('should return true for valid permission', () => {
      const token = tokenManager.generateToken('user123', ['read', 'write'], ['target1']);
      
      expect(tokenManager.hasPermission(token, 'read')).toBe(true);
      expect(tokenManager.hasPermission(token, 'write')).toBe(true);
    });

    it('should return false for invalid permission', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['target1']);
      
      expect(tokenManager.hasPermission(token, 'admin')).toBe(false);
    });

    it('should return true for wildcard permission', () => {
      const token = tokenManager.generateToken('user123', ['*'], ['target1']);
      
      expect(tokenManager.hasPermission(token, 'any-permission')).toBe(true);
    });
  });

  describe('hasScope', () => {
    it('should return true for valid scope', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['target1', 'target2']);
      
      expect(tokenManager.hasScope(token, 'target1')).toBe(true);
      expect(tokenManager.hasScope(token, 'target2')).toBe(true);
    });

    it('should return false for invalid scope', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['target1']);
      
      expect(tokenManager.hasScope(token, 'target2')).toBe(false);
    });

    it('should return true for wildcard scope', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['*']);
      
      expect(tokenManager.hasScope(token, 'any-target')).toBe(true);
    });
  });

  describe('extractUserId', () => {
    it('should extract user ID from valid token', () => {
      const token = tokenManager.generateToken('user123', ['read'], ['target1']);
      
      expect(tokenManager.extractUserId(token)).toBe('user123');
    });

    it('should throw error for invalid token', () => {
      expect(() => {
        tokenManager.extractUserId('invalid-token');
      }).toThrow();
    });
  });

  describe('refreshToken', () => {
    it('should generate new token with same permissions and scope', () => {
      const originalToken = tokenManager.generateToken('user123', ['read', 'write'], ['target1']);
      const newToken = tokenManager.refreshToken(originalToken);
      
      expect(newToken).toBeDefined();
      expect(newToken).not.toBe(originalToken);
      
      const originalDecoded = tokenManager.verifyToken(originalToken);
      const newDecoded = tokenManager.verifyToken(newToken);
      
      expect(newDecoded.userId).toBe(originalDecoded.userId);
      expect(newDecoded.permissions).toEqual(originalDecoded.permissions);
      expect(newDecoded.scope).toEqual(originalDecoded.scope);
    });
  });
});
