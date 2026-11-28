import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    _id: string;
    email: string;
    role: string;
    isActive: boolean;
  };
};

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authorization = req.headers['authorization'] as string | undefined;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Access denied. No token provided.',
        },
      });
    }

    const token = authorization.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Access denied. Invalid token format.',
        },
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET as string
    ) as {
      _id: string;
      email: string;
      role: string;
      iat: number;
      exp: number;
    };

    req.user = {
      _id: decoded._id,
      email: decoded.email,
      role: decoded.role,
      isActive: true, // Default - can be enhanced with DB lookup
    };

    next();
  } catch (error: unknown) {
    const errName = (error as { name?: string })?.name;
    if (errName === 'JsonWebTokenError') {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Invalid token.',
        },
      });
    }

    const errName2 = (error as { name?: string })?.name;
    if (errName2 === 'TokenExpiredError') {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Token expired.',
        },
      });
    }

    return res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: (error as { message?: string })?.message ?? 'Invalid token.',
      },
    });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'AUTH_ERROR',
          message: 'Unauthorized. No user context.',
        },
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: 'AUTH_ERROR',
          message: `Access denied. Role [${req.user.role}] is not authorized to perform this action.`,
        },
      });
    }

    next();
  };
};

export default { authenticate, authorize };