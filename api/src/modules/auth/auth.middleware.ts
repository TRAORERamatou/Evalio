import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    _id: string;
    email: string;
    role: string;
    isActive: boolean;
    /** Session id carried by the access token; used by logout. */
    sid?: string;
  };
}

/**
 * Same error shape as core/errors.ts. Responding directly (instead of
 * `next(error)`) keeps the 401 valid for routers that mount their own
 * catch-all handler, such as the legacy api.routes.ts.
 */
function sendError(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({
    error: { code, message, details: [], requestId: randomUUID() },
  });
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authorization = req.headers['authorization'];

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return sendError(res, 401, 'AUTH_ERROR', 'Access denied. No token provided.');
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) {
    return sendError(res, 401, 'AUTH_ERROR', 'Access denied. Invalid token format.');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET as string) as {
      _id: string;
      email: string;
      role: string;
      sid?: string;
      iat: number;
      exp: number;
    };

    req.user = {
      _id: decoded._id,
      email: decoded.email,
      role: decoded.role,
      isActive: true, // Default - can be enhanced with DB lookup
      sid: decoded.sid,
    };

    next();
  } catch (error: unknown) {
    const name = (error as { name?: string })?.name;
    if (name === 'TokenExpiredError') {
      return sendError(res, 401, 'AUTH_ERROR', 'Token expired.');
    }
    if (name === 'JsonWebTokenError' || name === 'NotBeforeError') {
      return sendError(res, 401, 'AUTH_ERROR', 'Invalid token.');
    }
    return sendError(res, 500, 'INTERNAL_ERROR', 'Unexpected authentication error.');
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 401, 'AUTH_ERROR', 'Unauthorized. No user context.');
    }

    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        'AUTH_ERROR',
        `Access denied. Role [${req.user.role}] is not authorized to perform this action.`,
      );
    }

    next();
  };
};

export default { authenticate, authorize };
