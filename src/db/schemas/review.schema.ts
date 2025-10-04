import { mysqlTable, varchar, int, text, timestamp, boolean } from 'drizzle-orm/mysql-core';
import { sql, relations } from 'drizzle-orm';
import { users } from './user.schema';
import { events } from './event.schema';

export const reviews = mysqlTable('reviews', {
  id: varchar('id', { length: 36 }).primaryKey().default(sql`(UUID())`),
  userId: varchar('user_id', { length: 36 }).notNull(),
  eventId: varchar('event_id', { length: 36 }).notNull(),
  rating: int('rating').notNull(), // 1-5 stars
  comment: text('comment'),
  isVerified: boolean('is_verified').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`).notNull(),
});

export const reviewRelations = relations(reviews, ({ one }) => ({
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [reviews.eventId],
    references: [events.id],
  }),
}));

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;