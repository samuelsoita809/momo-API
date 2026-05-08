import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  referenceId: text('reference_id').notNull().unique(), // UUID v4
  externalId: text('external_id'),
  phoneNumber: text('phone_number').notNull(),
  amount: real('amount').notNull(),
  currency: text('currency').notNull(),
  status: text('status').notNull().default('PENDING'), // PENDING, SUCCESSFUL, FAILED
  type: text('type').notNull(), // COLLECTION, DISBURSEMENT
  targetEnvironment: text('target_environment').notNull(),
  rawResponse: text('raw_response'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const momoCredentials = sqliteTable('momo_credentials', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  apiUser: text('api_user').notNull(),
  apiKey: text('api_key').notNull(),
  subscriptionKey: text('subscription_key').notNull(),
  targetEnvironment: text('target_environment').notNull().default('sandbox'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});
