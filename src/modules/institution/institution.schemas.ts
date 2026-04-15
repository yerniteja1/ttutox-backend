export const institutionResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    code: { type: 'string' },
    description: { type: 'string', nullable: true },
    logoUrl: { type: 'string', nullable: true },
    isActive: { type: 'boolean' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const userInstitutionResponseSchema = {
  type: 'object',
  properties: {
    ...institutionResponseSchema.properties,
    isDefault: { type: 'boolean' },
  },
};

export const listInstitutionsSchema = {
  querystring: {
    type: 'object',
    properties: {
      activeOnly: { type: 'boolean', default: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: institutionResponseSchema,
        },
      },
    },
  },
};

export const getUserInstitutionsSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: userInstitutionResponseSchema,
        },
      },
    },
  },
};

export const selectInstitutionSchema = {
  body: {
    type: 'object',
    required: ['institutionId'],
    properties: {
      institutionId: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            institution: institutionResponseSchema,
          },
        },
      },
    },
  },
};

export const getDefaultInstitutionSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: institutionResponseSchema.properties,
          nullable: true,
        },
      },
    },
  },
};

export const searchInstitutionsSchema = {
  querystring: {
    type: 'object',
    required: ['q'],
    properties: {
      q: { type: 'string', minLength: 1 },
      activeOnly: { type: 'boolean', default: true },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: institutionResponseSchema,
        },
      },
    },
  },
};