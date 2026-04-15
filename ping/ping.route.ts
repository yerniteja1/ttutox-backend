import { FastifyInstance } from 'fastify';
import { PingController } from './ping.controller';
import { PingService } from './ping.service';

export async function pingRoutes(fastify: FastifyInstance) {
  const pingService = new PingService(fastify);
  const pingController = new PingController(pingService);

  fastify.get('/ping', pingController.ping.bind(pingController));
}