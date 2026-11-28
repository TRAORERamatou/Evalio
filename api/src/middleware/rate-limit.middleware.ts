import rateLimit from 'express-rate-limit';
import type { Express } from 'express';

// --- Rate Limiter Configurations ---

// General API rate limiter: 100 requests per 15 minutes
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: {
      code: 'RATE_LIMIT_ERROR',
      message: 'Too many requests from this IP, please try again after 15 minutes.',
    },
  },
  standardHeaders: true, // Return rate limit info in `X-RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-Remaining` header
});

// Auth route rate limiter: 10 requests per 15 minutes
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 auth requests per windowMs
  message: {
    error: {
      code: 'AUTH_RATE_LIMIT_ERROR',
      message: 'Too many auth attempts from this IP, please try again after 15 minutes.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Quiz route rate limiter: 50 requests per 15 minutes
export const quizLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit each IP to 50 quiz requests per windowMs
  message: {
    error: {
      code: 'QUIZ_RATE_LIMIT_ERROR',
      message: 'Too many quiz requests from this IP, please try again after 15 minutes.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Course route rate limiter: 100 requests per 15 minutes
export const courseLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 course requests per windowMs
  message: {
    error: {
      code: 'COURSE_RATE_LIMIT_ERROR',
      message: 'Too many course requests from this IP, please try again after 15 minutes.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiters to routes
export const applyRateLimiters = (app: Express) => {
  // General API limiter (applied to all routes)
  app.use('/api/v1/', generalLimiter);
  
  // Auth routes limiter
  app.use('/api/v1/auth/', authLimiter);
  
  // Course routes limiter
  app.use('/api/v1/courses/', courseLimiter);
  
  // Quiz routes limiter
  app.use('/api/v1/quizzes/', quizLimiter);
};