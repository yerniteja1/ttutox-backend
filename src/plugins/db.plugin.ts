import fp from 'fastify-plugin';
import { db } from '../lib/db';

export default fp(async (fastify) => {
  fastify.decorate('db', db);
});

declare module 'fastify' {
  interface FastifyInstance {
    db: typeof db;
  }
}