// src/db/schemas/events.schema.ts
import { mysqlTable, varchar, text, int, decimal, datetime, timestamp, boolean, json } from 'drizzle-orm/mysql-core';
import { users } from './user.schema';
import { category } from './category.schema';

export const events = mysqlTable('events', {
  id: int('id').primaryKey().autoincrement(),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description').notNull(),
  shortDescription: varchar('short_description', { length: 500 }),
  
  // Relations
  categoryId: int('category_id').references(() => category.id).notNull(),
  organizerId: int('organizer_id').references(() => users.id).notNull(),
  
  // Location
  location: varchar('location', { length: 255 }).notNull(),
  address: varchar('address', { length: 255 }).notNull(),
  latitude: decimal('latitude', { precision: 10, scale: 8 }),
  longitude: decimal('longitude', { precision: 11, scale: 8 }),
  
  // Dates
  startDate: datetime('start_date').notNull(),
  endDate: datetime('end_date').notNull(),
  
  // Capacity & Pricing
  capacity: int('capacity').notNull(),
  availableTickets: int('available_tickets').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull().default('0.00'),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  
  // Status & Visibility
  status: varchar('status', { length: 20 }).notNull().default('draft'), // 'draft', 'published', 'cancelled'
  isFeatured: boolean('is_featured').default(false).notNull(),
  
  // Media
  imageUrl: varchar('image_url', { length: 500 }),
  
  // Additional Info
  tags: json('tags'), // Array de tags
  metadata: json('metadata'), // Données additionnelles
  
  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;