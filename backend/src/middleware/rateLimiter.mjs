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
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI rate limit exceeded. Please wait before generating more content.' },
});
