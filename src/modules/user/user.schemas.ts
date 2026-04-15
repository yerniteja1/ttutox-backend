export const userResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    email: { type: 'string', format: 'email' },
    fullName: { type: 'string' },
    role: { type: 'string', enum: ['admin', 'user'] },
    platform: { type: 'string', enum: ['web', 'mobile'] },
    isActive: { type: 'boolean' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const userWithInstitutionsResponseSchema = {
  type: 'object',
  properties: {
    ...userResponseSchema.properties,
    institutions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          code: { type: 'string' },
          isDefault: { type: 'boolean' },
        },
      },
    },
  },
};

export const listUsersSchema = {
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
      search: { type: 'string' },
      role: { type: 'string', enum: ['admin', 'user'] },
      isActive: { type: 'boolean' },
      sortBy: { 
        type: 'string', 
        enum: ['email', 'fullName', 'createdAt', 'role'],
        default: 'createdAt'
      },
      sortOrder: { 
        type: 'string', 
        enum: ['asc', 'desc'],
        default: 'desc'
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: userResponseSchema,
        },
        pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
      },
    },
  },
};

export const createUserSchema = {
  body: {
    type: 'object',
    required: ['email', 'password', 'fullName', 'platform'],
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
      fullName: { 
        type: 'string',
        minLength: 1,
        maxLength: 255,
      },
      role: { 
        type: 'string', 
        enum: ['admin', 'user'],
        default: 'user'
      },
      platform: { 
        type: 'string', 
        enum: ['web', 'mobile'],
      },
      isActive: {
        type: 'boolean',
        default: true,
      },
      institutionIds: {
        type: 'array',
        items: { type: 'string', format: 'uuid' },
      },
      defaultInstitutionId: {
        type: 'string', 
        format: 'uuid',
      },
    },
  },
  response: {
    201: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: userResponseSchema,
      },
    },
  },
};

export const updateUserSchema = {
  body: {
    type: 'object',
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
      fullName: { 
        type: 'string',
        minLength: 1,
        maxLength: 255,
      },
      role: { 
        type: 'string', 
        enum: ['admin', 'user'],
      },
      platform: { 
        type: 'string', 
        enum: ['web', 'mobile'],
      },
      isActive: {
        type: 'boolean',
      },
      institutionIds: {
        type: 'array',
        items: { type: 'string', format: 'uuid' },
      },
      defaultInstitutionId: {
        type: 'string', 
        format: 'uuid',
      },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: userResponseSchema,
      },
    },
  },
};

export const userStatsSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            active: { type: 'integer' },
            inactive: { type: 'integer' },
            byRole: {
              type: 'object',
              additionalProperties: { type: 'integer' },
            },
            byPlatform: {
              type: 'object',
              additionalProperties: { type: 'integer' },
            },
          },
        },
      },
    },
  },
};