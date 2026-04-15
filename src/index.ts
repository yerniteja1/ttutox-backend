import Fastify from 'fastify';
import { ENV } from './config/env';
import corsPlugin from './plugins/cors.plugin';
import jwtPlugin from './plugins/jwt.plugin';
import dbPlugin from './plugins/db.plugin';
import swaggerPlugin from './plugins/swagger.plugin';
import { registerRoutes } from './routes';

async function buildApp() {
  const fastify = Fastify({
    logger: {
      level: ENV.NODE_ENV === 'development' ? 'info' : 'error',
    },
  });

  // Register plugins
  await fastify.register(corsPlugin);
  await fastify.register(jwtPlugin);
  await fastify.register(dbPlugin);
  
  // Register Swagger in development only
  if (ENV.NODE_ENV === 'development') {
    await fastify.register(swaggerPlugin);
  }

  // Register routes
  await registerRoutes(fastify);

  // Global error handler
  fastify.setErrorHandler((error, _request, reply) => {
    fastify.log.error(error);

    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    reply.status(statusCode).send({
      success: false,
      error: error.name,
      message,
      ...(ENV.NODE_ENV === 'development' && { stack: error.stack }),
    });
  });

  return fastify;
}

async function start() {
  try {
    const app = await buildApp();
    
    await app.listen({ port: ENV.PORT, host: '0.0.0.0' });
    
    console.log(`🚀 Server running at http://localhost:${ENV.PORT}`);
    console.log(`📚 Environment: ${ENV.NODE_ENV}`);
    if (ENV.NODE_ENV === 'development') {
      console.log(`📖 API Documentation: http://localhost:${ENV.PORT}/docs`);
    }
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();