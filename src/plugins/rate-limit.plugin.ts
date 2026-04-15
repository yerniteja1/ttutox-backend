import fp from 'fastify-plugin';
import { RateLimitError } from '../utils/errors';

interface RateLimitOptions {
  max: number;
  timeWindow: number; // in milliseconds
}

const ipRequests = new Map<string, { count: number; resetTime: number }>();

export default fp(async (fastify, opts: RateLimitOptions = { max: 100, timeWindow: 60000 }) => {
  fastify.addHook('onRequest', async (request) => {
    const ip = request.ip;
    
    if (!ip) return;

    const now = Date.now();
    const record = ipRequests.get(ip);

    if (!record) {
      ipRequests.set(ip, { count: 1, resetTime: now + opts.timeWindow });
      return;
    }

    if (now > record.resetTime) {
      ipRequests.set(ip, { count: 1, resetTime: now + opts.timeWindow });
      return;
    }

    if (record.count >= opts.max) {
      throw new RateLimitError(`Rate limit exceeded. Try again in ${Math.ceil((record.resetTime - now) / 1000)} seconds`);
    }

    record.count++;
  });

  // Clean up old entries periodically
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of ipRequests.entries()) {
      if (now > record.resetTime) {
        ipRequests.delete(ip);
      }
    }
  }, opts.timeWindow);
});