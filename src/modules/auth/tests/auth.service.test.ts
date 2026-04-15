import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import Fastify from 'fastify';
import { db } from '../../../lib/db';
import { userLogin } from '../auth.schema';
import { AuthService } from '../auth.service';
import { hashPassword } from '../auth.utils';
import { eq } from 'drizzle-orm';

describe('AuthService', () => {
  const fastify = Fastify();
  let authService: AuthService;

  beforeAll(async () => {
    fastify.decorate('db', db);
    authService = new AuthService(fastify);
  });

  beforeEach(async () => {
    // Clean up test data
    await db.delete(userLogin).where(eq(userLogin.email, 'test@example.com'));
  });

  afterAll(async () => {
    await db.delete(userLogin).where(eq(userLogin.email, 'test@example.com'));
  });

  describe('createUser', () => {
    it('should create a new user', async () => {
      const user = await authService.createUser({
        email: 'test@example.com',
        passwordHash: 'password123',
        fullName: 'Test User',
        role: 'user',
        platform: 'web',
        isActive: true,
      });

      expect(user.email).toBe('test@example.com');
      expect(user.fullName).toBe('Test User');
      expect(user.passwordHash).not.toBe('password123'); // Should be hashed
    });
  });

  describe('validateCredentials', () => {
    it('should return user for valid credentials', async () => {
      const password = 'validPassword123';
      
      await authService.createUser({
        email: 'test@example.com',
        passwordHash: password,
        fullName: 'Test User',
        role: 'user',
        platform: 'web',
        isActive: true,
      });

      const user = await authService.validateCredentials('test@example.com', password);
      
      expect(user).toBeDefined();
      expect(user?.email).toBe('test@example.com');
    });

    it('should return null for invalid password', async () => {
      await authService.createUser({
        email: 'test@example.com',
        passwordHash: 'correctPassword',
        fullName: 'Test User',
        role: 'user',
        platform: 'web',
        isActive: true,
      });

      const user = await authService.validateCredentials('test@example.com', 'wrongPassword');
      
      expect(user).toBeNull();
    });

    it('should return null for non-existent user', async () => {
      const user = await authService.validateCredentials('nonexistent@example.com', 'password');
      
      expect(user).toBeNull();
    });
  });
});