import { FastifyInstance } from 'fastify';
import { pingRoutes } from '../../ping/ping.route';

export async function registerRoutes(fastify: FastifyInstance) {
  // Health check routes (public)
  await fastify.register(pingRoutes);
  
  // API routes will be registered here
  // await fastify.register(authRoutes, { prefix: '/api/auth' });
  // await fastify.register(institutionRoutes, { prefix: '/api/institutions' });
  // await fastify.register(userRoutes, { prefix: '/api/users' });
}