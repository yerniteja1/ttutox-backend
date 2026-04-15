import { FastifyInstance } from 'fastify';
import { InstitutionController } from './institution.controller';
import { InstitutionService } from './institution.service';
import { createAuthMiddleware, createRoleMiddleware } from '../auth/auth.middleware';
import { AuthService } from '../auth/auth.service';
import {
  listInstitutionsSchema,
  getUserInstitutionsSchema,
  selectInstitutionSchema,
  getDefaultInstitutionSchema,
  searchInstitutionsSchema,
} from './institution.schemas';

export async function institutionRoutes(fastify: FastifyInstance) {
  const authService = new AuthService(fastify);
  const institutionService = new InstitutionService(fastify);
  const institutionController = new InstitutionController(institutionService);
  
  const authMiddleware = createAuthMiddleware(authService);
  const adminMiddleware = createRoleMiddleware(['admin']);

  // Public routes (still require auth but any role can access)
  fastify.get(
    '/',
    {
      preHandler: authMiddleware,
      schema: listInstitutionsSchema,
    },
    institutionController.listInstitutions.bind(institutionController)
  );

  fastify.get(
    '/search',
    {
      preHandler: authMiddleware,
      schema: searchInstitutionsSchema,
    },
    institutionController.searchInstitutions.bind(institutionController)
  );

  fastify.get(
    '/my',
    {
      preHandler: authMiddleware,
      schema: getUserInstitutionsSchema,
    },
    institutionController.getUserInstitutions.bind(institutionController)
  );

  fastify.get(
    '/default',
    {
      preHandler: authMiddleware,
      schema: getDefaultInstitutionSchema,
    },
    institutionController.getDefaultInstitution.bind(institutionController)
  );

  fastify.get(
    '/:id',
    {
      preHandler: authMiddleware,
    },
    institutionController.getInstitution.bind(institutionController)
  );

  fastify.post(
    '/select',
    {
      preHandler: authMiddleware,
      schema: selectInstitutionSchema,
    },
    institutionController.selectInstitution.bind(institutionController)
  );

  // Admin-only routes
  fastify.post(
    '/',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    institutionController.createInstitution.bind(institutionController)
  );

  fastify.put(
    '/:id',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    institutionController.updateInstitution.bind(institutionController)
  );

  fastify.delete(
    '/:id',
    {
      preHandler: [authMiddleware, adminMiddleware],
    },
    institutionController.deleteInstitution.bind(institutionController)
  );
}