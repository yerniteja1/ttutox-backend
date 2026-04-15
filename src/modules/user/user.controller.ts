import { FastifyRequest, FastifyReply } from 'fastify';
import { UserService, UserQueryParams } from './user.service';
import { AuthenticatedRequest } from '../auth/auth.middleware';

interface CreateUserBody {
  email: string;
  password: string;
  fullName: string;
  role?: 'admin' | 'user';
  platform: 'web' | 'mobile';
  isActive?: boolean;
  institutionIds?: string[];
  defaultInstitutionId?: string;
}

interface UpdateUserBody {
  email?: string;
  password?: string;
  fullName?: string;
  role?: 'admin' | 'user';
  platform?: 'web' | 'mobile';
  isActive?: boolean;
  institutionIds?: string[];
  defaultInstitutionId?: string;
}

export class UserController {
  constructor(private userService: UserService) {}

  async listUsers(
    request: FastifyRequest<{ Querystring: UserQueryParams }>,
    reply: FastifyReply
  ) {
    const result = await this.userService.findAll(request.query);

    return reply.send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }

  async getUser(
    request: AuthenticatedRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    const user = await this.userService.getUserWithInstitutions(id);

    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // Remove sensitive data
    const { passwordHash, ...userData } = user;

    return reply.send({
      success: true,
      data: userData,
    });
  }

  async createUser(
    request: AuthenticatedRequest<{ Body: CreateUserBody }>,
    reply: FastifyReply
  ) {
    const { institutionIds, defaultInstitutionId, ...userData } = request.body;

    // Check if email already exists
    const existingUser = await this.userService.findByEmail(userData.email);
    if (existingUser) {
      return reply.status(409).send({
        success: false,
        error: 'Conflict',
        message: 'User with this email already exists',
      });
    }

    // Create user
    const user = await this.userService.create(userData);

    // Assign institutions if provided
    if (institutionIds && institutionIds.length > 0) {
      for (const institutionId of institutionIds) {
        const isDefault = institutionId === defaultInstitutionId;
        await this.userService.assignInstitution(user.id, institutionId, isDefault);
      }
    }

    // Remove sensitive data from response
    const { passwordHash, ...userResponse } = user;

    return reply.status(201).send({
      success: true,
      data: userResponse,
    });
  }

  async updateUser(
    request: AuthenticatedRequest<{ 
      Params: { id: string };
      Body: UpdateUserBody;
    }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;
    const { institutionIds, defaultInstitutionId, ...userData } = request.body;

    // Check if user exists
    const existingUser = await this.userService.findById(id);
    if (!existingUser) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // If email is being updated, check for uniqueness
    if (userData.email && userData.email !== existingUser.email) {
      const emailExists = await this.userService.findByEmail(userData.email);
      if (emailExists) {
        return reply.status(409).send({
          success: false,
          error: 'Conflict',
          message: 'Email already in use',
        });
      }
    }

    // Prevent admins from demoting themselves
    const authUser = (request as AuthenticatedRequest).user;
    if (authUser.userId === id && userData.role && userData.role !== 'admin') {
      return reply.status(403).send({
        success: false,
        error: 'Forbidden',
        message: 'Cannot change your own admin role',
      });
    }

    // Update user
    const user = await this.userService.update(id, userData);

    if (!user) {
      return reply.status(500).send({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to update user',
      });
    }

    // Update institution assignments if provided
    if (institutionIds !== undefined) {
      // Remove existing institution mappings (simplified - in production, you'd want to be more precise)
      const userWithInst = await this.userService.getUserWithInstitutions(id);
      if (userWithInst) {
        for (const inst of userWithInst.institutions) {
          await this.userService.removeInstitution(id, inst.id);
        }
      }

      // Add new mappings
      for (const institutionId of institutionIds) {
        const isDefault = institutionId === defaultInstitutionId;
        await this.userService.assignInstitution(id, institutionId, isDefault);
      }
    }

    // Remove sensitive data
    const { passwordHash, ...userResponse } = user;

    return reply.send({
      success: true,
      data: userResponse,
    });
  }

  async deleteUser(
    request: AuthenticatedRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    // Prevent self-deletion
    if (request.user.userId === id) {
      return reply.status(403).send({
        success: false,
        error: 'Forbidden',
        message: 'Cannot delete your own account',
      });
    }

    const user = await this.userService.findById(id);
    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // Soft delete by default
    const deleted = await this.userService.delete(id, true);

    if (!deleted) {
      return reply.status(500).send({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to delete user',
      });
    }

    return reply.send({
      success: true,
      message: 'User deactivated successfully',
    });
  }

  async restoreUser(
    request: AuthenticatedRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    const user = await this.userService.restore(id);

    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    const { passwordHash, ...userResponse } = user;

    return reply.send({
      success: true,
      data: userResponse,
    });
  }

  async hardDeleteUser(
    request: AuthenticatedRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) {
    const { id } = request.params;

    // Prevent self-deletion
    if (request.user.userId === id) {
      return reply.status(403).send({
        success: false,
        error: 'Forbidden',
        message: 'Cannot delete your own account',
      });
    }

    const user = await this.userService.findById(id);
    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    const deleted = await this.userService.delete(id, false);

    if (!deleted) {
      return reply.status(500).send({
        success: false,
        error: 'Internal Server Error',
        message: 'Failed to delete user',
      });
    }

    return reply.send({
      success: true,
      message: 'User permanently deleted',
    });
  }

  async getUserStats(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ) {
    const stats = await this.userService.getStats();

    return reply.send({
      success: true,
      data: stats,
    });
  }

  async bulkCreateUsers(
    request: AuthenticatedRequest<{ Body: { users: CreateUserBody[] } }>,
    reply: FastifyReply
  ) {
    const { users } = request.body;
    const results = [];
    const errors = [];

    for (const userData of users) {
      try {
        // Check if email already exists
        const existingUser = await this.userService.findByEmail(userData.email);
        if (existingUser) {
          errors.push({
            email: userData.email,
            error: 'Email already exists',
          });
          continue;
        }

        const { institutionIds, defaultInstitutionId, ...createData } = userData;
        const user = await this.userService.create(createData);

        // Assign institutions
        if (institutionIds && institutionIds.length > 0) {
          for (const institutionId of institutionIds) {
            const isDefault = institutionId === defaultInstitutionId;
            await this.userService.assignInstitution(user.id, institutionId, isDefault);
          }
        }

        const { passwordHash, ...userResponse } = user;
        results.push(userResponse);
      } catch (error) {
        errors.push({
          email: userData.email,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return reply.status(207).send({
      success: true,
      data: {
        created: results,
        failed: errors,
        summary: {
          total: users.length,
          successful: results.length,
          failed: errors.length,
        },
      },
    });
  }
}