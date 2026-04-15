import fp from 'fastify-plugin';
import { z } from 'zod';
import { ValidationError } from '../utils/errors';

export default fp(async (fastify) => {
  fastify.setValidatorCompiler(({ schema }) => {
    return (data) => {
      try {
        if (schema instanceof z.ZodSchema) {
          schema.parse(data);
          return { value: data };
        }
        return { value: data };
      } catch (error) {
        if (error instanceof z.ZodError) {
          const message = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
          return { error: new ValidationError(message) };
        }
        return { error };
      }
    };
  });
});