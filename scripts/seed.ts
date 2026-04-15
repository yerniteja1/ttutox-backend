import { config } from 'dotenv';
import { db } from '../src/lib/db';
import { userLogin } from '../src/modules/auth/auth.schema';
import { institution } from '../src/modules/institution/institution.schema';
import { userInstMap } from '../src/modules/user/user.schema';
import { hashPassword } from '../src/modules/auth/auth.utils';

config();

async function seed() {
  console.log('🌱 Starting database seed...');

  try {
    // Create default admin user
    const adminPassword = await hashPassword('Admin@123');
    const [admin] = await db
      .insert(userLogin)
      .values({
        email: 'admin@tutox.com',
        passwordHash: adminPassword,
        fullName: 'System Administrator',
        role: 'admin',
        platform: 'web',
        isActive: true,
      })
      .returning();

    console.log('✅ Admin user created:', admin.email);

    // Create default regular user
    const userPassword = await hashPassword('User@123');
    const [regularUser] = await db
      .insert(userLogin)
      .values({
        email: 'user@tutox.com',
        passwordHash: userPassword,
        fullName: 'John Doe',
        role: 'user',
        platform: 'web',
        isActive: true,
      })
      .returning();

    console.log('✅ Regular user created:', regularUser.email);

    // Create mobile user
    const mobilePassword = await hashPassword('Mobile@123');
    const [mobileUser] = await db
      .insert(userLogin)
      .values({
        email: 'mobile@tutox.com',
        passwordHash: mobilePassword,
        fullName: 'Jane Smith',
        role: 'user',
        platform: 'mobile',
        isActive: true,
      })
      .returning();

    console.log('✅ Mobile user created:', mobileUser.email);

    // Create sample institutions
    const institutions = await db
      .insert(institution)
      .values([
        {
          name: 'Tutox Main Campus',
          code: 'TUTOX001',
          description: 'Main educational institution',
          isActive: true,
        },
        {
          name: 'Tutox Online Academy',
          code: 'TUTOX002',
          description: 'Online learning platform',
          isActive: true,
        },
        {
          name: 'Tutox Research Center',
          code: 'TUTOX003',
          description: 'Advanced research facility',
          isActive: true,
        },
      ])
      .returning();

    console.log(`✅ Created ${institutions.length} institutions`);

    // Map users to institutions
    await db.insert(userInstMap).values([
      {
        userId: admin.id,
        institutionId: institutions[0].id,
        isDefault: true,
      },
      {
        userId: regularUser.id,
        institutionId: institutions[0].id,
        isDefault: true,
      },
      {
        userId: regularUser.id,
        institutionId: institutions[1].id,
        isDefault: false,
      },
      {
        userId: mobileUser.id,
        institutionId: institutions[1].id,
        isDefault: true,
      },
    ]);

    console.log('✅ User-institution mappings created');
    console.log('✨ Database seed completed successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('  Admin: admin@tutox.com / Admin@123');
    console.log('  Web User: user@tutox.com / User@123');
    console.log('  Mobile User: mobile@tutox.com / Mobile@123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();