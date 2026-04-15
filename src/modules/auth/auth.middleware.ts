import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from './auth.service';

export interface AuthenticatedRequest extends FastifyRequest {
  user: {
    userId: string;
    email: string;
    role: string;
    fullName: string;
    platform: string;
  };
}

export function createAuthMiddleware(authService: AuthService) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({
          success: false,
          error: 'Unauthorized',
          message: 'Missing or invalid authorization header',
        });
      }

      const token = authHeader.substring(7);
      const decoded = await authService.verifyToken(token);

      if (!decoded) {
        return reply.status(401).send({
          success: false,
          error: 'Unauthorized',
          message: 'Invalid or expired token',
        });
      }

      // Verify user still exists and is active
      const user = await authService.findById(decoded.userId);
      
      if (!user || !user.isActive) {
        return reply.status(401).send({
          success: false,
          error: 'Unauthorized',
          message: 'User not found or inactive',
        });
      }

      // Attach user to request
      (request as AuthenticatedRequest).user = decoded;
    } catch (error) {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication failed',
      });
    }
  };
}

export function createRoleMiddleware(allowedRoles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const authRequest = request as AuthenticatedRequest;
    
    if (!authRequest.user) {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(authRequest.user.role)) {
      return reply.status(403).send({
        success: false,
        error: 'Forbidden',
        message: 'Insufficient permissions',
      });
    }
  };
}