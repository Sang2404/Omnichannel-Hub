import { Request, Response, NextFunction } from 'express';

/**
 * Enterprise HTTP Security Headers Middleware (OWASP Standards & Helmet parity)
 * Hardens Express app against XSS, Clickjacking, MIME-type sniffing, and clickjacking attacks.
 */
export const securityHeaders = (_req: Request, res: Response, next: NextFunction): void => {
  // Prevent MIME-sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Prevent clickjacking via iframes
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  // Cross-Site Scripting (XSS) filter activation
  res.setHeader('X-XSS-Protection', '1; mode=block');
  // HTTP Strict Transport Security
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  // Referrer header controls
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Prevent opening downloads directly in Internet Explorer
  res.setHeader('X-Download-Options', 'noopen');
  // Restrict Adobe Flash and PDF cross-domain policy
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
};

