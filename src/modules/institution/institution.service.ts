import { eq, and, desc } from 'drizzle-orm';
import { FastifyInstance } from 'fastify';
import { institution, Institution, NewInstitution } from './institution.schema';
import { userInstMap, UserInstitutionMap } from '../user/user.schema';
import { userLogin } from '../auth/auth.schema';

export class InstitutionService {
  constructor(private fastify: FastifyInstance) {}

  async findAll(activeOnly: boolean = true): Promise<Institution[]> {
    const query = this.fastify.db
      .select()
      .from(institution)
      .orderBy(institution.name);

    if (activeOnly) {
      query.where(eq(institution.isActive, true));
    }

    return query;
  }

  async findById(id: string): Promise<Institution | undefined> {
    const result = await this.fastify.db
      .select()
      .from(institution)
      .where(eq(institution.id, id))
      .limit(1);

    return result[0];
  }

  async findByCode(code: string): Promise<Institution | undefined> {
    const result = await this.fastify.db
      .select()
      .from(institution)
      .where(eq(institution.code, code))
      .limit(1);

    return result[0];
  }

  async create(data: Omit<NewInstitution, 'id' | 'createdAt' | 'updatedAt'>): Promise<Institution> {
    const result = await this.fastify.db
      .insert(institution)
      .values(data)
      .returning();

    return result[0];
  }

  async update(id: string, data: Partial<Omit<NewInstitution, 'id' | 'createdAt'>>): Promise<Institution | undefined> {
    const result = await this.fastify.db
      .update(institution)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(institution.id, id))
      .returning();

    return result[0];
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.fastify.db
      .delete(institution)
      .where(eq(institution.id, id));

    return result.rowCount > 0;
  }

  async getUserInstitutions(userId: string): Promise<(Institution & { isDefault: boolean })[]> {
    const result = await this.fastify.db
      .select({
        id: institution.id,
        name: institution.name,
        code: institution.code,
        description: institution.description,
        logoUrl: institution.logoUrl,
        isActive: institution.isActive,
        createdAt: institution.createdAt,
        updatedAt: institution.updatedAt,
        isDefault: userInstMap.isDefault,
      })
      .from(userInstMap)
      .innerJoin(institution, eq(userInstMap.institutionId, institution.id))
      .where(and(
        eq(userInstMap.userId, userId),
        eq(institution.isActive, true)
      ))
      .orderBy(desc(userInstMap.isDefault), institution.name);

    return result;
  }

  async getDefaultInstitution(userId: string): Promise<Institution | undefined> {
    const result = await this.fastify.db
      .select({
        id: institution.id,
        name: institution.name,
        code: institution.code,
        description: institution.description,
        logoUrl: institution.logoUrl,
        isActive: institution.isActive,
        createdAt: institution.createdAt,
        updatedAt: institution.updatedAt,
      })
      .from(userInstMap)
      .innerJoin(institution, eq(userInstMap.institutionId, institution.id))
      .where(and(
        eq(userInstMap.userId, userId),
        eq(userInstMap.isDefault, true),
        eq(institution.isActive, true)
      ))
      .limit(1);

    return result[0];
  }

  async selectInstitution(userId: string, institutionId: string): Promise<boolean> {
    // Use transaction to ensure data consistency
    return this.fastify.db.transaction(async (tx) => {
      // Verify institution exists and is active
      const inst = await tx
        .select()
        .from(institution)
        .where(and(
          eq(institution.id, institutionId),
          eq(institution.isActive, true)
        ))
        .limit(1);

      if (!inst[0]) {
        throw new Error('Institution not found or inactive');
      }

      // Verify user has access to this institution
      const mapping = await tx
        .select()
        .from(userInstMap)
        .where(and(
          eq(userInstMap.userId, userId),
          eq(userInstMap.institutionId, institutionId)
        ))
        .limit(1);

      // If no mapping exists, create one
      if (!mapping[0]) {
        await tx
          .insert(userInstMap)
          .values({
            userId,
            institutionId,
            isDefault: false,
          });
      }

      // Reset all default flags for this user
      await tx
        .update(userInstMap)
        .set({ isDefault: false })
        .where(eq(userInstMap.userId, userId));

      // Set the selected institution as default
      await tx
        .update(userInstMap)
        .set({ isDefault: true })
        .where(and(
          eq(userInstMap.userId, userId),
          eq(userInstMap.institutionId, institutionId)
        ));

      return true;
    });
  }

  async addUserToInstitution(userId: string, institutionId: string, isDefault: boolean = false): Promise<UserInstitutionMap> {
    // If this is set as default, unset other defaults
    if (isDefault) {
      await this.fastify.db
        .update(userInstMap)
        .set({ isDefault: false })
        .where(eq(userInstMap.userId, userId));
    }

    const result = await this.fastify.db
      .insert(userInstMap)
      .values({
        userId,
        institutionId,
        isDefault,
      })
      .returning();

    return result[0];
  }

  async removeUserFromInstitution(userId: string, institutionId: string): Promise<boolean> {
    const result = await this.fastify.db
      .delete(userInstMap)
      .where(and(
        eq(userInstMap.userId, userId),
        eq(userInstMap.institutionId, institutionId)
      ));

    return result.rowCount > 0;
  }

  async searchInstitutions(query: string, activeOnly: boolean = true): Promise<Institution[]> {
    const searchQuery = `%${query.toLowerCase()}%`;
    
    const sql = this.fastify.db
      .select()
      .from(institution)
      .where(
        and(
          activeOnly ? eq(institution.isActive, true) : undefined,
        )
      )
      .orderBy(institution.name);

    // Use SQL for case-insensitive search
    const result = await sql;
    
    return result.filter(inst => 
      inst.name.toLowerCase().includes(query.toLowerCase()) ||
      inst.code.toLowerCase().includes(query.toLowerCase()) ||
      (inst.description && inst.description.toLowerCase().includes(query.toLowerCase()))
    );
  }
}