import fp from 'fastify-plugin';
import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { ENV } from '../config/env';
import { AppError } from '../utils/errors';

export default fp(async (fastify) => {
  fastify.setErrorHandler((
    error: FastifyError,
    request: FastifyRequest,
    reply: FastifyReply
  ) => {
    // Log error
    fastify.log.error({
      err: error,
      req: {
        method: request.method,
        url: request.url,
        params: request.params,
        query: request.query,
        body: request.body,
      },
    });

    // Handle validation errors
    if (error.validation) {
      return reply.status(400).send({
        success: false,
        error: 'ValidationError',
        message: error.message,
        details: error.validation,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    // Handle JWT errors
    if (error.code === 'FST_JWT_NO_AUTHORIZATION_IN_HEADER') {
      return reply.status(401).send({
        success: false,
        error: 'AuthenticationError',
        message: 'No authorization token provided',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    if (error.code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED') {
      return reply.status(401).send({
        success: false,
        error: 'AuthenticationError',
        message: 'Token has expired',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    if (error.code === 'FST_JWT_AUTHORIZATION_TOKEN_INVALID') {
      return reply.status(401).send({
        success: false,
        error: 'AuthenticationError',
        message: 'Invalid token',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    // Handle custom AppError
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        error: error.name,
        message: error.message,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    // Handle database errors
    if (error.code === '23505') { // Unique violation
      return reply.status(409).send({
        success: false,
        error: 'ConflictError',
        message: 'Resource already exists',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    if (error.code === '23503') { // Foreign key violation
      return reply.status(400).send({
        success: false,
        error: 'ValidationError',
        message: 'Referenced resource does not exist',
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    // Default error response
    const statusCode = error.statusCode || 500;
    const response: any = {
      success: false,
      error: error.name || 'InternalServerError',
      message: error.message || 'An unexpected error occurred',
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    // Include stack trace in development
    if (ENV.NODE_ENV === 'development') {
      response.stack = error.stack;
    }

    reply.status(statusCode).send(response);
  });
});