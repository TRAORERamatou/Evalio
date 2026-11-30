import { Router } from 'express';
import { errorHandler } from '../../core/errors.js';
import {
  loginController,
  logoutController,
  meController,
  refreshController,
  registerController,
} from './auth.controller.js';
import { authenticate } from './auth.middleware.js';

export const authRouter = Router();

authRouter.post('/auth/register', registerController);
authRouter.post('/auth/login', loginController);
authRouter.post('/auth/refresh', refreshController);
authRouter.post('/auth/logout', authenticate, logoutController);
authRouter.get('/me', authenticate, meController);

authRouter.use(errorHandler);
