import { FastifyRequest, FastifyReply } from 'fastify';
import { PingService } from './ping.service';

export class PingController {
  constructor(private pingService: PingService) {}

  async ping(_request: FastifyRequest, reply: FastifyReply) {
    const health = await this.pingService.checkHealth();
    return reply.send(health);
  }
}