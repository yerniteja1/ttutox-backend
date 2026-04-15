import fp from 'fastify-plugin';

interface Metrics {
  requests: {
    total: number;
    byMethod: Record<string, number>;
    byStatus: Record<string, number>;
  };
  responses: {
    total: number;
    avgResponseTime: number;
  };
}

const metrics: Metrics = {
  requests: {
    total: 0,
    byMethod: {},
    byStatus: {},
  },
  responses: {
    total: 0,
    avgResponseTime: 0,
  },
};

let totalResponseTime = 0;

export default fp(async (fastify) => {
  fastify.addHook('onRequest', async (request) => {
    metrics.requests.total++;
    metrics.requests.byMethod[request.method] = 
      (metrics.requests.byMethod[request.method] || 0) + 1;
  });

  fastify.addHook('onResponse', async (request, reply) => {
    metrics.responses.total++;
    metrics.requests.byStatus[reply.statusCode] = 
      (metrics.requests.byStatus[reply.statusCode] || 0) + 1;
    
    totalResponseTime += reply.elapsedTime;
    metrics.responses.avgResponseTime = totalResponseTime / metrics.responses.total;
  });

  fastify.get('/metrics', async () => {
    return {
      ...metrics,
      timestamp: new Date().toISOString(),
    };
  });
});