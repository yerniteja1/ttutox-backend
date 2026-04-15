import { eq } from 'drizzle-orm';
import { FastifyInstance } from 'fastify';
import { userLogin, User, NewUser } from './auth.schema';
import { comparePassword, hashPassword, generateTokenPayload } from './auth.utils';

export class AuthService {
  constructor(private fastify: FastifyInstance) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const result = await this.fastify.db
      .select()
      .from(userLogin)
      .where(eq(userLogin.email, email))
      .limit(1);

    return result[0];
  }

  async findById(id: string): Promise<User | undefined> {
    const result = await this.fastify.db
      .select()
      .from(userLogin)
      .where(eq(userLogin.id, id))
      .limit(1);

    return result[0];
  }

  async createUser(data: Omit<NewUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const passwordHash = await hashPassword(data.passwordHash);
    
    const result = await this.fastify.db
      .insert(userLogin)
      .values({
        ...data,
        passwordHash,
      })
      .returning();

    return result[0];
  }

  async validateCredentials(
    email: string,
    password: string
  ): Promise<User | null> {
    const user = await this.findByEmail(email);

    if (!user || !user.isActive) {
      return null;
    }

    const isValid = await comparePassword(password, user.passwordHash);
    
    return isValid ? user : null;
  }

  async generateToken(user: User, platform: 'web' | 'mobile'): Promise<string> {
    const payload = generateTokenPayload({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      platform,
    });

    return this.fastify.jwt.sign(payload);
  }

  async verifyToken(token: string): Promise<any> {
    try {
      return this.fastify.jwt.verify(token);
    } catch (error) {
      return null;
    }
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.fastify.db
      .update(userLogin)
      .set({ updatedAt: new Date() })
      .where(eq(userLogin.id, userId));
  }
}