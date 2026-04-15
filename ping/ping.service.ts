import { FastifyInstance } from 'fastify';

export class PingService {
  constructor(private fastify: FastifyInstance) {}

  async checkHealth() {
    try {
      // Check database connection
      await this.fastify.db.execute('SELECT 1');
      
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: 'connected',
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}