/**
 * Rate Limiter Middleware
 * Protects against DDoS and API quota exhaustion.
 * 
 * - Global: 100 requests per 15 min per IP
 * - AI Endpoints: 5 requests per minute per IP (Gemini free tier safety)
 */
import rateLimit from 'express-rate-limit';

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Raised: admin dashboards make many legitimate requests
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

// Only for endpoints that actually trigger AI generation
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 AI triggers per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI rate limit exceeded. Please wait before generating more content.' },
});

// For admin dashboard read endpoints — generous limits
export const adminReadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // 2 per second — fine for polling
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Dashboard rate limit exceeded.' },
});
