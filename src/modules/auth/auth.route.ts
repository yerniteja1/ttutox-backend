import { FastifyInstance } from 'fastify';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { createAuthMiddleware } from './auth.middleware';
import { loginSchema, logoutSchema } from './auth.schemas';

export async function authRoutes(fastify: FastifyInstance) {
  const authService = new AuthService(fastify);
  const authController = new AuthController(authService);
  const authMiddleware = createAuthMiddleware(authService);

  // Public routes
  fastify.post(
    '/login',
    {
      schema: loginSchema,
    },
    authController.login.bind(authController)
  );

  // Protected routes
  fastify.post(
    '/logout',
    {
      preHandler: authMiddleware,
      schema: logoutSchema,
    },
    authController.logout.bind(authController)
  );

  fastify.get(
    '/me',
    {
      preHandler: authMiddleware,
    },
    authController.getCurrentUser.bind(authController)
  );
}