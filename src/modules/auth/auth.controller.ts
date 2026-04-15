import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from './auth.service';
import { AuthenticatedRequest } from './auth.middleware';

interface LoginRequest {
  email: string;
  password: string;
  platform: 'web' | 'mobile';
}

export class AuthController {
  constructor(private authService: AuthService) {}

  async login(
    request: FastifyRequest<{ Body: LoginRequest }>,
    reply: FastifyReply
  ) {
    const { email, password, platform } = request.body;

    // Validate credentials
    const user = await this.authService.validateCredentials(email, password);

    if (!user) {
      return reply.status(401).send({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid email or password',
      });
    }

    // Generate token
    const token = await this.authService.generateToken(user, platform);

    // Update last login
    await this.authService.updateLastLogin(user.id);

    // Return response
    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      },
    });
  }

  async logout(request: AuthenticatedRequest, reply: FastifyReply) {
    // Stateless JWT - client just needs to discard the token
    // Optional: Could implement token blacklist here if needed
    
    request.log.info(`User ${request.user.userId} logged out`);
    
    return reply.send({
      success: true,
      message: 'Successfully logged out',
    });
  }

  async getCurrentUser(request: AuthenticatedRequest, reply: FastifyReply) {
    const user = await this.authService.findById(request.user.userId);

    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'User not found',
      });
    }

    return reply.send({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        platform: user.platform,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  }
}