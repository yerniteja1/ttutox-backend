import fp from 'fastify-plugin';
import cors from '@fastify/cors';
import { ENV } from '../config/env';

export default fp(async (fastify) => {
  await fastify.register(cors, {
    origin: ENV.CORS_ORIGIN.split(','),
    credentials: true,
  });
});