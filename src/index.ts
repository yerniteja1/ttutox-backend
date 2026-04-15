import Fastify from 'fastify';
import { ENV } from './config/env';
import corsPlugin from './plugins/cors.plugin';
import jwtPlugin from './plugins/jwt.plugin';
import dbPlugin from './plugins/db.plugin';
import swaggerPlugin from './plugins/swagger.plugin';
import errorHandlerPlugin from './plugins/error-handler.plugin';
import validationPlugin from './plugins/validation.plugin';
import loggerPlugin from './plugins/logger.plugin';
import healthPlugin from './plugins/health.plugin';
import metricsPlugin from './plugins/metrics.plugin';
import rateLimitPlugin from './plugins/rate-limit.plugin';
import { registerRoutes } from './routes';

async function buildApp() {
  const fastify = Fastify({
    logger: {
      level: ENV.NODE_ENV === 'development' ? 'info' : 'error',
      serializers: {
        req: (request) => ({
          method: request.method,
          url: request.url,
          hostname: request.hostname,
          remoteAddress: request.ip,
          remotePort: request.socket?.remotePort, // Add optional chaining
        }),
        res: (reply) => ({
          statusCode: reply.statusCode,
        }),
        err: (error) => ({
          type: error.constructor?.name,
          message: error.message,
          stack: error.stack,
        }),
      },
    },
    requestIdHeader: 'x-request-id',
    disableRequestLogging: false,
  });

  // Register core plugins
  await fastify.register(corsPlugin);
  await fastify.register(jwtPlugin);
  await fastify.register(dbPlugin);
  await fastify.register(validationPlugin);
  await fastify.register(errorHandlerPlugin);
  
  // Register monitoring plugins
  await fastify.register(loggerPlugin);
  await fastify.register(healthPlugin);
  await fastify.register(metricsPlugin);
  
  // Rate limiting for production
  if (ENV.NODE_ENV === 'production') {
    await fastify.register(rateLimitPlugin, {
      max: 100,
      timeWindow: 60000, // 1 minute
    });
  }
  
  // Swagger in development only
  if (ENV.NODE_ENV === 'development') {
    await fastify.register(swaggerPlugin);
  }

  // Graceful shutdown
  fastify.addHook('onClose', async (instance) => {
    instance.log.info('Server is shutting down...');
  });

  // Register routes
  await registerRoutes(fastify);

  // 404 handler
  fastify.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      success: false,
      error: 'NotFoundError',
      message: `Route ${request.method}:${request.url} not found`,
      timestamp: new Date().toISOString(),
    });
  });

  // Root route
  fastify.get('/', async () => {
    return {
      success: true,
      message: 'Tutox Backend API',
      version: '1.0.0',
      documentation: ENV.NODE_ENV === 'development' ? '/docs' : undefined,
      timestamp: new Date().toISOString(),
    };
  });

  return fastify;
}

async function start() {
  try {
    const app = await buildApp();
    
    await app.listen({ port: ENV.PORT, host: '0.0.0.0' });                                                
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

start();