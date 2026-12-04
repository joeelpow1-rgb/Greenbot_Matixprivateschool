import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';

export const avatarWallets = pgTable('avatar_wallets', {
  id: uuid('id').primaryKey(),
  earnedPoints: integer('earned_points').notNull(),
  spentPoints: integer('spent_points').notNull().default(0),
  ownedItems: text('owned_items').array().notNull().default(sql`ARRAY[]::text[]`),
  hat: text('hat'),
  shirt: text('shirt'),
}, (wallet) => [
  check('avatar_wallet_points_valid', sql`${wallet.spentPoints} >= 0 AND ${wallet.earnedPoints} >= ${wallet.spentPoints}`),
]);
