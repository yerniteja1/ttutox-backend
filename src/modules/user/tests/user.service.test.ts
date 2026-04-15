import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import Fastify from 'fastify';
import { db } from '../../../lib/db';
import { userLogin } from '../../auth/auth.schema';
import { UserService } from '../user.service';
import { AuthService } from '../../auth/auth.service';
import { eq } from 'drizzle-orm';

describe('UserService', () => {
  const fastify = Fastify();
  let userService: UserService;
  let authService: AuthService;
  let testUserId: string;

  beforeAll(async () => {
    fastify.decorate('db', db);
    userService = new UserService(fastify);
    authService = new AuthService(fastify);
  });

  beforeEach(async () => {
    // Clean up test data
    await db.delete(userLogin).where(eq(userLogin.email, 'test-user@example.com'));
    
    // Create test user
    const user = await authService.createUser({
      email: 'test-user@example.com',
      passwordHash: 'password123',
      fullName: 'Test User',
      role: 'user',
      platform: 'web',
      isActive: true,
    });
    testUserId = user.id;
  });

  afterAll(async () => {
    await db.delete(userLogin).where(eq(userLogin.email, 'test-user@example.com'));
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      const result = await userService.findAll({ page: 1, limit: 10 });
      
      expect(result.data).toBeDefined();
      expect(result.pagination).toBeDefined();
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
    });

    it('should filter users by search term', async () => {
      const result = await userService.findAll({ search: 'Test User' });
      
      expect(result.data.some(u => u.fullName === 'Test User')).toBe(true);
    });
  });

  describe('update', () => {
    it('should update user details', async () => {
      const updated = await userService.update(testUserId, {
        fullName: 'Updated Name',
      });

      expect(updated).toBeDefined();
      expect(updated?.fullName).toBe('Updated Name');
    });
  });

  describe('delete', () => {
    it('should soft delete user', async () => {
      const deleted = await userService.delete(testUserId, true);
      
      expect(deleted).toBe(true);
      
      const user = await userService.findById(testUserId);
      expect(user?.isActive).toBe(false);
    });
  });
});