import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import { ENV } from '../config/env';

export default fp(async (fastify) => {
  await fastify.register(jwt, {
    secret: ENV.JWT_SECRET,
    sign: {
      expiresIn: ENV.JWT_EXPIRES_IN,
    },
  });
});