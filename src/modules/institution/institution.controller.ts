import { FastifyRequest, FastifyReply } from 'fastify';
import { InstitutionService } from './institution.service';
import { AuthenticatedRequest } from '../auth/auth.middleware';

interface ListInstitutionsQuery {
  activeOnly?: boolean;
}

interface SearchInstitutionsQuery {
  q: string;
  activeOnly?: boolean;
}

interface SelectInstitutionBody {
  institutionId: string;
}

export class InstitutionController {
  constructor(private institutionService: InstitutionService) {}

  async listInstitutions(
    request: FastifyRequest<{ Querystring: ListInstitutionsQuery }>,
    reply: FastifyReply
  ) {
    const { activeOnly = true } = request.query;
    
    const institutions = await this.institutionService.findAll(activeOnly);

    return reply.send({
      success: true,
      data: institutions,
    });
  }

  async getInstitution(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    const institution = await this.institutionService.findById(id);

    if (!institution) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'Institution not found',
      });
    }

    return reply.send({
      success: true,
      data: institution,
    });
  }

  async getUserInstitutions(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    const userId = request.user.userId;
    
    const institutions = await this.institutionService.getUserInstitutions(userId);

    return reply.send({
      success: true,
      data: institutions,
    });
  }

  async getDefaultInstitution(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    const userId = request.user.userId;
    
    const institution = await this.institutionService.getDefaultInstitution(userId);

    return reply.send({
      success: true,
      data: institution || null,
    });
  }

  async selectInstitution(
    request: AuthenticatedRequest<{ Body: SelectInstitutionBody }>,
    reply: FastifyReply
  ) {
    const userId = request.user.userId;
    const { institutionId } = request.body;

    try {
      await this.institutionService.selectInstitution(userId, institutionId);
      
      const institution = await this.institutionService.findById(institutionId);

      return reply.send({
        success: true,
        message: 'Institution selected successfully',
        data: {
          institution,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Institution not found or inactive') {
        return reply.status(404).send({
          success: false,
          error: 'Not Found',
          message: error.message,
        });
      }
      
      throw error;
    }
  }

  async searchInstitutions(
    request: FastifyRequest<{ Querystring: SearchInstitutionsQuery }>,
    reply: FastifyReply
  ) {
    const { q, activeOnly = true } = request.query;
    
    const institutions = await this.institutionService.searchInstitutions(q, activeOnly);

    return reply.send({
      success: true,
      data: institutions,
    });
  }

  // Admin-only methods
  async createInstitution(
    request: AuthenticatedRequest<{
      Body: {
        name: string;
        code: string;
        description?: string;
        logoUrl?: string;
        isActive?: boolean;
      };
    }>,
    reply: FastifyReply
  ) {
    const data = request.body;

    // Check if institution with code already exists
    const existing = await this.institutionService.findByCode(data.code);
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: 'Conflict',
        message: 'Institution with this code already exists',
      });
    }

    const institution = await this.institutionService.create({
      name: data.name,
      code: data.code,
      description: data.description,
      logoUrl: data.logoUrl,
      isActive: data.isActive ?? true,
    });

    return reply.status(201).send({
      success: true,
      data: institution,
    });
  }

  async updateInstitution(
    request: AuthenticatedRequest<{
      Params: { id: string };
      Body: {
        name?: string;
        code?: string;
        description?: string;
        logoUrl?: string;
        isActive?: boolean;
      };
    }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;
    const data = request.body;

    // If code is being updated, check for uniqueness
    if (data.code) {
      const existing = await this.institutionService.findByCode(data.code);
      if (existing && existing.id !== id) {
        return reply.status(409).send({
          success: false,
          error: 'Conflict',
          message: 'Institution with this code already exists',
        });
      }
    }

    const institution = await this.institutionService.update(id, data);

    if (!institution) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'Institution not found',
      });
    }

    return reply.send({
      success: true,
      data: institution,
    });
  }

  async deleteInstitution(
    request: AuthenticatedRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    const deleted = await this.institutionService.delete(id);

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'Institution not found',
      });
    }

    return reply.send({
      success: true,
      message: 'Institution deleted successfully',
    });
  }
}