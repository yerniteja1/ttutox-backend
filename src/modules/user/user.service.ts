import { eq, like, or, and, desc, asc, SQL, sql } from 'drizzle-orm';
import { FastifyInstance } from 'fastify';
import { userLogin, User, NewUser } from '../auth/auth.schema';
import { institution } from '../institution/institution.schema';
import { userInstMap } from './user.schema';
import { hashPassword } from '../auth/auth.utils';

export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
  sortBy?: 'email' | 'fullName' | 'createdAt' | 'role';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedUsers {
  data: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class UserService {
  constructor(private fastify: FastifyInstance) {}

  async findAll(params: UserQueryParams = {}): Promise<PaginatedUsers> {
    const {
      page = 1,
      limit = 10,
      search,
      role,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = params;

    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions: SQL[] = [];
    
    if (search) {
      conditions.push(
        or(
          like(userLogin.email, `%${search}%`),
          like(userLogin.fullName, `%${search}%`)
        )!
      );
    }
    
    if (role) {
      conditions.push(eq(userLogin.role, role));
    }
    
    if (isActive !== undefined) {
      conditions.push(eq(userLogin.isActive, isActive));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const countResult = await this.fastify.db
      .select({ count: sql<number>`count(*)` })
      .from(userLogin)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);
    const totalPages = Math.ceil(total / limit);

    // Build order by
    let orderByClause;
    const orderDirection = sortOrder === 'asc' ? asc : desc;
    
    switch (sortBy) {
      case 'email':
        orderByClause = orderDirection(userLogin.email);
        break;
      case 'fullName':
        orderByClause = orderDirection(userLogin.fullName);
        break;
      case 'role':
        orderByClause = orderDirection(userLogin.role);
        break;
      default:
        orderByClause = orderDirection(userLogin.createdAt);
    }

    // Get paginated data
    const data = await this.fastify.db
      .select()
      .from(userLogin)
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async findById(id: string): Promise<User | undefined> {
    const result = await this.fastify.db
      .select()
      .from(userLogin)
      .where(eq(userLogin.id, id))
      .limit(1);

    return result[0];
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const result = await this.fastify.db
      .select()
      .from(userLogin)
      .where(eq(userLogin.email, email))
      .limit(1);

    return result[0];
  }

  async create(data: Omit<NewUser, 'id' | 'createdAt' | 'updatedAt' | 'passwordHash'> & { password: string }): Promise<User> {
    const passwordHash = await hashPassword(data.password);
    
    const result = await this.fastify.db
      .insert(userLogin)
      .values({
        email: data.email,
        passwordHash,
        fullName: data.fullName,
        role: data.role || 'user',
        platform: data.platform,
        isActive: data.isActive ?? true,
      })
      .returning();

    return result[0];
  }

  async update(id: string, data: Partial<Omit<NewUser, 'id' | 'createdAt' | 'updatedAt' | 'passwordHash'> & { password?: string }>): Promise<User | undefined> {
    const updateData: any = {
      ...data,
      updatedAt: new Date(),
    };

    // Hash password if provided
    if (data.password) {
      updateData.passwordHash = await hashPassword(data.password);
      delete updateData.password;
    }

    const result = await this.fastify.db
      .update(userLogin)
      .set(updateData)
      .where(eq(userLogin.id, id))
      .returning();

    return result[0];
  }

  async delete(id: string, softDelete: boolean = true): Promise<boolean> {
    if (softDelete) {
      // Soft delete - just deactivate
      const result = await this.fastify.db
        .update(userLogin)
        .set({ 
          isActive: false,
          updatedAt: new Date(),
        })
        .where(eq(userLogin.id, id));

      return result.rowCount > 0;
    } else {
      // Hard delete - remove from database
      const result = await this.fastify.db
        .delete(userLogin)
        .where(eq(userLogin.id, id));

      return result.rowCount > 0;
    }
  }

  async restore(id: string): Promise<User | undefined> {
    const result = await this.fastify.db
      .update(userLogin)
      .set({ 
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(userLogin.id, id))
      .returning();

    return result[0];
  }

  async getUserWithInstitutions(userId: string): Promise<(User & { institutions: any[] }) | undefined> {
    const user = await this.findById(userId);
    
    if (!user) return undefined;

    const institutions = await this.fastify.db
      .select({
        id: institution.id,
        name: institution.name,
        code: institution.code,
        isDefault: userInstMap.isDefault,
      })
      .from(userInstMap)
      .innerJoin(institution, eq(userInstMap.institutionId, institution.id))
      .where(eq(userInstMap.userId, userId));

    return {
      ...user,
      institutions,
    };
  }

  async assignInstitution(userId: string, institutionId: string, isDefault: boolean = false): Promise<void> {
    // Check if mapping already exists
    const existing = await this.fastify.db
      .select()
      .from(userInstMap)
      .where(and(
        eq(userInstMap.userId, userId),
        eq(userInstMap.institutionId, institutionId)
      ))
      .limit(1);

    if (existing[0]) {
      // Update existing mapping
      if (isDefault) {
        // Reset other defaults
        await this.fastify.db
          .update(userInstMap)
          .set({ isDefault: false })
          .where(eq(userInstMap.userId, userId));
      }

      await this.fastify.db
        .update(userInstMap)
        .set({ isDefault })
        .where(and(
          eq(userInstMap.userId, userId),
          eq(userInstMap.institutionId, institutionId)
        ));
    } else {
      // Create new mapping
      if (isDefault) {
        await this.fastify.db
          .update(userInstMap)
          .set({ isDefault: false })
          .where(eq(userInstMap.userId, userId));
      }

      await this.fastify.db
        .insert(userInstMap)
        .values({
          userId,
          institutionId,
          isDefault,
        });
    }
  }

  async removeInstitution(userId: string, institutionId: string): Promise<boolean> {
    const result = await this.fastify.db
      .delete(userInstMap)
      .where(and(
        eq(userInstMap.userId, userId),
        eq(userInstMap.institutionId, institutionId)
      ));

    return result.rowCount > 0;
  }

  async getStats() {
    const totalUsers = await this.fastify.db
      .select({ count: sql<number>`count(*)` })
      .from(userLogin);

    const activeUsers = await this.fastify.db
      .select({ count: sql<number>`count(*)` })
      .from(userLogin)
      .where(eq(userLogin.isActive, true));

    const usersByRole = await this.fastify.db
      .select({
        role: userLogin.role,
        count: sql<number>`count(*)`,
      })
      .from(userLogin)
      .groupBy(userLogin.role);

    const usersByPlatform = await this.fastify.db
      .select({
        platform: userLogin.platform,
        count: sql<number>`count(*)`,
      })
      .from(userLogin)
      .groupBy(userLogin.platform);

    return {
      total: Number(totalUsers[0]?.count || 0),
      active: Number(activeUsers[0]?.count || 0),
      inactive: Number(totalUsers[0]?.count || 0) - Number(activeUsers[0]?.count || 0),
      byRole: usersByRole.reduce((acc, curr) => {
        acc[curr.role] = Number(curr.count);
        return acc;
      }, {} as Record<string, number>),
      byPlatform: usersByPlatform.reduce((acc, curr) => {
        acc[curr.platform] = Number(curr.count);
        return acc;
      }, {} as Record<string, number>),
    };
  }
}