import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { ENV } from '../config/env';

export default fp(async (fastify) => {
  await fastify.register(swagger, {
    openapi: {
      openapi: '3.0.0',
      info: {
        title: 'Tutox API',
        description: `Tutox Backend API Documentation

## Authentication
Most endpoints require JWT authentication. Include the token in the Authorization header:
\`\`\`
Authorization: Bearer <your_jwt_token>
\`\`\`

## Platform Support
- **Web & Mobile**: Auth and Institution endpoints
- **Web Only**: User management endpoints (admin access required)

## Roles
- **admin**: Full access to all endpoints
- **user**: Limited access (auth and institution endpoints only)`,
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${ENV.PORT}`,
          description: 'Development server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      tags: [
        { name: 'Auth', description: 'Authentication endpoints' },
        { name: 'Institutions', description: 'Institution management' },
        { name: 'Users', description: 'User management (Admin only)' },
        { name: 'System', description: 'System health and monitoring' },
      ],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
    staticCSP: true,
  });
});