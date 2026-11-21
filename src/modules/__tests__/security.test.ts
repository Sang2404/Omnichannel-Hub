import { describe, it, expect } from 'vitest';
import { securityHeaders } from '../../shared/middlewares/security.middleware';

describe('SUPERPOWERS VERIFICATION: Security Headers Middleware', () => {
  it('should set essential OWASP HTTP security headers', () => {
    const headers: Record<string, string> = {};
    const mockReq: any = {};
    const mockRes: any = {
      setHeader: (key: string, value: string) => {
        headers[key] = value;
      },
    };
    let nextCalled = false;
    const mockNext = () => {
      nextCalled = true;
    };

    securityHeaders(mockReq, mockRes, mockNext);

    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(headers['X-XSS-Protection']).toBe('1; mode=block');
    expect(headers['Strict-Transport-Security']).toContain('max-age=31536000');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(nextCalled).toBe(true);
  });
});

