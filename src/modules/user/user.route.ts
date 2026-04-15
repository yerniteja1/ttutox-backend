import { FastifyInstance } from 'fastify';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { createAuthMiddleware, createRoleMiddleware } from '../auth/auth.middleware';
import { AuthService } from '../auth/auth.service';
import {
  listUsersSchema,
  createUserSchema,
  updateUserSchema,
  userStatsSchema,
} from './user.schemas';

export async function userRoutes(fastify: FastifyInstance) {
  const authService = new AuthService(fastify);
  const userService = new UserService(fastify);
  const userController = new UserController(userService);
  
  const authMiddleware = createAuthMiddleware(authService);
  const adminMiddleware = createRoleMiddleware(['admin']);

  // All user routes require admin access (web only)
  fastify.get(
    '/',
    {
      preHandler: [authMiddleware, adminMiddleware],
      schema: listUsersSchema,
    },
    userController.listUsers.bind(userController)
  );

  fastify.get(
    '/stats',
    {
      preHandler: [authMiddleware, adminMiddleware],
      schema: userStatsSchema,
    },
    userController.getUserStats.bind(userController)
  );

  fastify.get(
    '/:id',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    userController.getUser.bind(userController)
  );

  fastify.post(
    '/',
    {
      preHandler: [authMiddleware, adminMiddleware],
      schema: createUserSchema,
    },
    userController.createUser.bind(userController)
  );

  fastify.post(
    '/bulk',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    userController.bulkCreateUsers.bind(userController)
  );

  fastify.put(
    '/:id',
    {
      preHandler: [authMiddleware, adminMiddleware],
      schema: updateUserSchema,
    },
    userController.updateUser.bind(userController)
  );

  fastify.delete(
    '/:id',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    userController.deleteUser.bind(userController)
  );

  fastify.delete(
    '/:id/permanent',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    userController.hardDeleteUser.bind(userController)
  );

  fastify.post(
    '/:id/restore',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    userController.restoreUser.bind(userController)
  );
}