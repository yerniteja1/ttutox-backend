import { FastifyInstance } from 'fastify';
import { pingRoutes } from '../../ping/ping.route';
import { authRoutes } from '../modules/auth/auth.route';
import { institutionRoutes } from '../modules/institution/institution.route';
import { userRoutes } from '../modules/user/user.route';

export async function registerRoutes(fastify: FastifyInstance) {
  // Health check routes (public)
  await fastify.register(pingRoutes);
  
  // Auth routes
  await fastify.register(authRoutes, { prefix: '/api/auth' });
  
  // Institution routes
  await fastify.register(institutionRoutes, { prefix: '/api/institutions' });
  
  // User management routes (admin only)
  await fastify.register(userRoutes, { prefix: '/api/users' });
}