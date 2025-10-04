import { mysqlTable, varchar, timestamp, mysqlEnum, text, boolean } from 'drizzle-orm/mysql-core';
import { sql, relations } from 'drizzle-orm';
import { users } from './user.schema';
import { events } from './event.schema';

export const participations = mysqlTable('participations', {
  id: varchar('id', { length: 36 }).primaryKey().default(sql`(UUID())`),
  userId: varchar('user_id', { length: 36 }).notNull(),
  eventId: varchar('event_id', { length: 36 }).notNull(),
  status: mysqlEnum('status', ['pending', 'confirmed', 'cancelled', 'completed']).default('pending').notNull(),
  registrationDate: timestamp('registration_date').default(sql`CURRENT_TIMESTAMP`).notNull(),
  confirmationDate: timestamp('confirmation_date'),
  cancellationDate: timestamp('cancellation_date'),
  cancellationReason: text('cancellation_reason'),
  notes: text('notes'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`).notNull(),
});

export const participationRelations = relations(participations, ({ one }) => ({
  user: one(users, {
    fields: [participations.userId],
    references: [users.id],
  }),
  event: one(events, {
    fields: [participations.eventId],
    references: [events.id],
  }),
}));

export type Participation = typeof participations.$inferSelect;
export type NewParticipation = typeof participations.$inferInsert;