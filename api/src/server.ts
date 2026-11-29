import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import { createServer as createHTTPServer } from 'http';
import { connectDB } from './config/db.js';
import { loadEnv } from './config/env.js';
import { errorHandler } from './modules/api-validation.js';
import { applyRateLimiters } from './middleware/rate-limit.middleware.js';
import { gradingRouter } from './modules/grading/grading.routes.js';
import apiRoutes from './routes/api.routes.js';
import { initLiveSocket } from './modules/live/live.service.js';

const app = express();

// --- Middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// --- Rate Limiting ---
applyRateLimiters(app);

// --- Routes ---
app.use('/api/v1', gradingRouter);
app.use('/api/v1', apiRoutes);

// --- WebSocket Gateway ---
const httpServer = createHTTPServer(app);
initLiveSocket(httpServer);

// --- Global error handler ---
app.use(errorHandler);

// --- 404 handler ---
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  });
});

// --- Start Server ---
async function start() {
  const env = loadEnv();
  await connectDB(env.MONGODB_URI);

  httpServer.listen(env.PORT, () => {
    console.log(`API running on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    httpServer.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

if (process.env.NODE_ENV !== 'test') {
  void start();
}

export { app, httpServer };