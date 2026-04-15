import { pgTable, uuid, boolean, timestamp } from 'drizzle-orm/pg-core';
import { userLogin } from '../auth/auth.schema';
import { institution } from '../institution/institution.schema';

export const userInstMap = pgTable('user_inst_map', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .references(() => userLogin.id, { onDelete: 'cascade' })
    .notNull(),
  institutionId: uuid('institution_id')
    .references(() => institution.id, { onDelete: 'cascade' })
    .notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  mappedAt: timestamp('mapped_at').defaultNow().notNull(),
});

export type UserInstitutionMap = typeof userInstMap.$inferSelect;
export type NewUserInstitutionMap = typeof userInstMap.$inferInsert;