import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import Fastify from 'fastify';
import { db } from '../../../lib/db';
import { institution } from '../institution.schema';
import { userLogin } from '../../auth/auth.schema';
import { userInstMap } from '../../user/user.schema';
import { InstitutionService } from '../institution.service';
import { AuthService } from '../../auth/auth.service';
import { eq } from 'drizzle-orm';

describe('InstitutionService', () => {
  const fastify = Fastify();
  let institutionService: InstitutionService;
  let authService: AuthService;
  let testUserId: string;
  let testInstitutionId: string;

  beforeAll(async () => {
    fastify.decorate('db', db);
    institutionService = new InstitutionService(fastify);
    authService = new AuthService(fastify);

    // Create test user
    const user = await authService.createUser({
      email: 'institution-test@example.com',
      passwordHash: 'password123',
      fullName: 'Test User',
      role: 'user',
      platform: 'web',
      isActive: true,
    });
    testUserId = user.id;

    // Create test institution
    const inst = await institutionService.create({
      name: 'Test Institution',
      code: 'TEST001',
      description: 'Test Description',
      isActive: true,
    });
    testInstitutionId = inst.id;
  });

  afterAll(async () => {
    // Clean up
    await db.delete(userInstMap).where(eq(userInstMap.userId, testUserId));
    await db.delete(institution).where(eq(institution.code, 'TEST001'));
    await db.delete(userLogin).where(eq(userLogin.id, testUserId));
  });

  describe('findAll', () => {
    it('should return all active institutions', async () => {
      const institutions = await institutionService.findAll();
      expect(institutions.length).toBeGreaterThan(0);
      expect(institutions.every(i => i.isActive)).toBe(true);
    });
  });

  describe('getUserInstitutions', () => {
    it('should return empty array for user with no institutions', async () => {
      const institutions = await institutionService.getUserInstitutions(testUserId);
      expect(institutions).toEqual([]);
    });

    it('should return institutions after mapping', async () => {
      await institutionService.addUserToInstitution(testUserId, testInstitutionId, true);
      
      const institutions = await institutionService.getUserInstitutions(testUserId);
      expect(institutions.length).toBe(1);
      expect(institutions[0].id).toBe(testInstitutionId);
      expect(institutions[0].isDefault).toBe(true);
    });
  });

  describe('selectInstitution', () => {
    it('should set institution as default', async () => {
      // Create another institution
      const inst2 = await institutionService.create({
        name: 'Test Institution 2',
        code: 'TEST002',
        isActive: true,
      });

      // Map both to user
      await institutionService.addUserToInstitution(testUserId, testInstitutionId, true);
      await institutionService.addUserToInstitution(testUserId, inst2.id, false);

      // Switch default
      await institutionService.selectInstitution(testUserId, inst2.id);

      const defaultInst = await institutionService.getDefaultInstitution(testUserId);
      expect(defaultInst?.id).toBe(inst2.id);

      // Clean up
      await institutionService.delete(inst2.id);
    });
  });
});