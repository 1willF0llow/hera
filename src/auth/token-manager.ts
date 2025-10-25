import jwt from 'jsonwebtoken';
import { AuthToken, AuthError } from '../types';

export class TokenManager {
  private static instance: TokenManager;
  private readonly secret: string;
  private readonly expiry: string;

  private constructor() {
    this.secret = process.env['AUTH_SECRET'] || 'default-secret-change-in-production';
    this.expiry = process.env['JWT_EXPIRY'] || '24h';
  }

  public static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  public generateToken(userId: string, permissions: string[], scope: string[]): string {
    const payload: AuthToken = {
      userId,
      permissions,
      scope,
      expiresAt: new Date(Date.now() + this.parseExpiry(this.expiry))
    };

    return jwt.sign(payload, this.secret, { expiresIn: this.expiry } as any);
  }

  public verifyToken(token: string): AuthToken {
    try {
      const decoded = jwt.verify(token, this.secret) as AuthToken;
      
      if (new Date() > decoded.expiresAt) {
        throw new AuthError('Token has expired');
      }

      return decoded;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthError('Invalid token');
      }
      throw error;
    }
  }

  public refreshToken(token: string): string {
    const decoded = this.verifyToken(token);
    return this.generateToken(decoded.userId, decoded.permissions, decoded.scope);
  }

  public hasPermission(token: string, permission: string): boolean {
    try {
      const decoded = this.verifyToken(token);
      return decoded.permissions.includes(permission) || decoded.permissions.includes('*');
    } catch {
      return false;
    }
  }

  public hasScope(token: string, target: string): boolean {
    try {
      const decoded = this.verifyToken(token);
      return decoded.scope.includes(target) || decoded.scope.includes('*');
    } catch {
      return false;
    }
  }

  public extractUserId(token: string): string {
    const decoded = this.verifyToken(token);
    return decoded.userId;
  }

  private parseExpiry(expiry: string): number {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1));

    switch (unit) {
      case 's': return value * 1000;
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      default: return 24 * 60 * 60 * 1000; // Default to 24 hours
    }
  }
}
