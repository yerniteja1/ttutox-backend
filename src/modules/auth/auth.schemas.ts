export const loginSchema = {
  body: {
    type: 'object',
    required: ['email', 'password', 'platform'],
    properties: {
      email: {
        type: 'string',
        format: 'email',
        minLength: 1,
        maxLength: 255,
      },
      password: {
        type: 'string',
        minLength: 6,
        maxLength: 100,
      },
      platform: {
        type: 'string',
        enum: ['web', 'mobile'],
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                email: { type: 'string', format: 'email' },
                fullName: { type: 'string' },
                role: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
};

export const logoutSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
      },
    },
  },
};