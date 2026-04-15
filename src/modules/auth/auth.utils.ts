import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateTokenPayload(user: {
  id: string;
  email: string;
  role: string;
  fullName: string;
  platform: string;
}) {
  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    platform: user.platform,
  };
}