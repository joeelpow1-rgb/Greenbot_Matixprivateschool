import { sql } from 'drizzle-orm';
import { check, integer, jsonb, pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';

export const avatarWallets = pgTable('avatar_wallets', {
  id: uuid('id').primaryKey(),
  earnedPoints: integer('earned_points').notNull(),
  spentPoints: integer('spent_points').notNull().default(0),
  ownedItems: text('owned_items').array().notNull().default(sql`ARRAY[]::text[]`),
  hat: text('hat'),
  shirt: text('shirt'),
  glasses: text('glasses'),
  coat: text('coat'),
  cape: text('cape'),
  booster: text('booster'),
  accountId: uuid('account_id').unique(),
  progress: jsonb('progress'),
}, (wallet) => [
  check('avatar_wallet_points_valid', sql`${wallet.spentPoints} >= 0 AND ${wallet.earnedPoints} >= ${wallet.spentPoints}`),
]);

export const progressEvents = pgTable('progress_events', {
  walletId: uuid('wallet_id').notNull().references(() => avatarWallets.id, { onDelete: 'cascade' }),
  eventId: uuid('event_id').notNull(),
}, (event) => [primaryKey({ columns: [event.walletId, event.eventId] })]);
