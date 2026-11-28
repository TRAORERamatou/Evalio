import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { errorHandler } from './modules/api-validation.js';
import { applyRateLimiters } from './middleware/rate-limit.middleware.js';
import { gradingRouter } from './modules/grading/grading.routes.js';
import apiRoutes from './routes/api.routes.js';

const app = express();

// --- Middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// --- Rate Limiting ---
applyRateLimiters(app);

// --- Database ---
connectDB();

// --- Routes ---
app.use('/api/v1', gradingRouter);
app.use('/api/v1', apiRoutes);

// --- Global error handler ---
app.use(errorHandler);

// --- 404 handler ---
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
    },
  });
});

// --- Start Server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});

export { app };