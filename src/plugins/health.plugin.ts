import fp from 'fastify-plugin';
import { db } from '../lib/db';
import { sql } from 'drizzle-orm';

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: {
      status: 'up' | 'down';
      latency?: number;
      error?: string;
    };
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
  };
}

export default fp(async (fastify) => {
  fastify.get('/health', async (): Promise<HealthStatus> => {
    const startTime = Date.now();
    let dbStatus: 'up' | 'down' = 'down';
    let dbLatency: number | undefined;
    let dbError: string | undefined;

    try {
      await db.execute(sql`SELECT 1`);
      dbStatus = 'up';
      dbLatency = Date.now() - startTime;
    } catch (error) {
      dbError = error instanceof Error ? error.message : 'Database connection failed';
    }

    const memoryUsage = process.memoryUsage();
    const totalMemory = memoryUsage.heapTotal;
    const usedMemory = memoryUsage.heapUsed;
    const memoryPercentage = (usedMemory / totalMemory) * 100;

    const isHealthy = dbStatus === 'up';

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: {
          status: dbStatus,
          latency: dbLatency,
          error: dbError,
        },
        memory: {
          used: Math.round(usedMemory / 1024 / 1024),
          total: Math.round(totalMemory / 1024 / 1024),
          percentage: Math.round(memoryPercentage * 100) / 100,
        },
      },
    };
  });

  fastify.get('/health/live', async () => {
    return { status: 'alive', timestamp: new Date().toISOString() };
  });

  fastify.get('/health/ready', async () => {
    try {
      await db.execute(sql`SELECT 1`);
      return { status: 'ready', timestamp: new Date().toISOString() };
    } catch (error) {
      throw new Error('Service not ready');
    }
  });
});