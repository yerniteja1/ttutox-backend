import { FastifyInstance } from 'fastify';
import { pingRoutes } from '../../ping/ping.route';
import { authRoutes } from '../modules/auth/auth.route';
import { institutionRoutes } from '../modules/institution/institution.route';

export async function registerRoutes(fastify: FastifyInstance) {
  // Health check routes (public)
  await fastify.register(pingRoutes);
  
  // Auth routes
  await fastify.register(authRoutes, { prefix: '/api/auth' });
  
  // Institution routes
  await fastify.register(institutionRoutes, { prefix: '/api/institutions' });
  
  // User routes will be registered here
  // await fastify.register(userRoutes, { prefix: '/api/users' });
}