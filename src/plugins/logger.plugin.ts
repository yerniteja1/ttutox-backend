import fp from 'fastify-plugin';

export default fp(async (fastify) => {
  fastify.addHook('onRequest', async (request) => {
    request.log.info({
      req: {
        method: request.method,
        url: request.url,
        ip: request.ip,
        userAgent: request.headers['user-agent'],
      },
    }, 'Incoming request');
  });

  fastify.addHook('onResponse', async (request, reply) => {
    request.log.info({
      res: {
        statusCode: reply.statusCode,
      },
      responseTime: reply.elapsedTime,
    }, 'Request completed');
  });
});