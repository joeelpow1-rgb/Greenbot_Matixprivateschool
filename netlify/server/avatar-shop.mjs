import { randomUUID } from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { avatarWallets } from '../../db/schema.ts';
import { avatarCatalog, avatarSlots } from '../../public/avatar-catalog.mjs';
import { MAX_POINTS } from '../../public/progress-state.mjs';
import { HISTORY_REQUEST_BYTES, mergeWasteHistory } from '../../public/waste-history.mjs';
import { ACCOUNT_HEADER, isUuid, readCookie, verifyAccount } from './account-identity.mjs';
import { getDatabase as openDatabase } from './database.mjs';

const COOKIE_NAME = 'mr_green_avatar';
export const profileFields = {
  earnedPoints: avatarWallets.earnedPoints,
  spentPoints: avatarWallets.spentPoints,
  ownedItems: avatarWallets.ownedItems,
  hat: avatarWallets.hat,
  shirt: avatarWallets.shirt,
  glasses: avatarWallets.glasses,
  coat: avatarWallets.coat,
  cape: avatarWallets.cape,
  booster: avatarWallets.booster,
};
const guestProfileFields = { ...profileFields, wasteHistory: sql`${avatarWallets.progress}->'wasteHistory'` };

export function getGuestSession(request) {
  const id = readCookie(request, COOKIE_NAME);
  return isUuid(id) ? id : null;
}

export function profileCookie(request, id) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE_NAME}=${id ?? ''}; Path=/; Max-Age=${id ? 31536000 : 0}; HttpOnly; SameSite=Strict${secure}`;
}

export async function handleAvatarShop(request, { json, readJson, getDatabase = openDatabase }) {
  const accountRequest = request.headers.has(ACCOUNT_HEADER);
  const session = accountRequest ? null : getGuestSession(request);
  if (request.method === 'GET' && !accountRequest && !session) return json({ profile: null });

  let action;
  let item;
  let slot;
  let earnedPoints;
  let wasteHistory = [];
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return json({ error: 'Open the shop from Mr. Green.' }, 403);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json({ error: 'Send a JSON request.' }, 415);
    }

    let body;
    try {
      body = await readJson(request, HISTORY_REQUEST_BYTES);
    } catch (error) {
      return json({ error: 'Invalid shop request.' }, error instanceof RangeError ? 413 : 400);
    }
    action = body?.action;
    earnedPoints = body?.earnedPoints;
    if (!accountRequest && action === 'sync') wasteHistory = mergeWasteHistory([], body?.wasteHistory);
    item = avatarCatalog.find(({ id }) => id === body?.itemId);
    slot = body?.slot;
    if (!accountRequest && (action === 'sync' || action === 'buy') &&
        (!Number.isSafeInteger(earnedPoints) || earnedPoints < 0 || earnedPoints > MAX_POINTS)) {
      return json({ error: 'The points balance could not be read.' }, 400);
    }
    if (!['sync', 'buy', 'equip', 'remove'].includes(action) ||
        (['buy', 'equip'].includes(action) && !item) || (action === 'remove' && !avatarSlots.includes(slot))) {
      return json({ error: 'Choose an item from the shop.' }, 400);
    }
    if (action !== 'sync' && !accountRequest && !session) return json({ error: 'Reconnect to the shop and try again.' }, 409);
  } else if (request.method !== 'GET') {
    return json({ error: 'Use GET or POST.' }, 405, { Allow: 'GET, POST' });
  }

  try {
    const account = accountRequest ? await verifyAccount(request) : null;
    if (accountRequest && !account) return json({ error: 'Sign in again to open your account’s closet.' }, 401);
    const db = getDatabase();
    const forSession = account ? eq(avatarWallets.accountId, account)
      : and(eq(avatarWallets.id, session), isNull(avatarWallets.accountId));
    const fields = account ? profileFields : guestProfileFields;
    const findProfile = async () => (await db.select(fields).from(avatarWallets).where(forSession))[0] ?? null;

    if (request.method === 'GET' || (account && action === 'sync')) return json({ profile: await findProfile() });

    if (action === 'sync') {
      const { id, profile } = await db.transaction(async (tx) => {
        if (session) {
          const [wallet] = await tx.select({ progress: avatarWallets.progress }).from(avatarWallets).where(forSession).for('update');
          if (wallet) {
            const [profile] = await tx.update(avatarWallets).set({
              earnedPoints: sql`greatest(${avatarWallets.earnedPoints}, ${earnedPoints})`,
              ...(wasteHistory.length && { progress: {
                ...wallet.progress, wasteHistory: mergeWasteHistory(wallet.progress?.wasteHistory, wasteHistory),
              } }),
            }).where(forSession).returning(guestProfileFields);
            return { id: session, profile };
          }
        }
        const id = randomUUID();
        const [profile] = await tx.insert(avatarWallets).values({
          id, earnedPoints, ...(wasteHistory.length && { progress: { wasteHistory } }),
        }).returning(guestProfileFields);
        return { id, profile };
      });
      return json({ profile }, 200, { 'Set-Cookie': profileCookie(request, id) });
    }

    if (action === 'buy') {
      const earned = account ? avatarWallets.earnedPoints : sql`greatest(${avatarWallets.earnedPoints}, ${earnedPoints})`;
      const [profile] = await db.update(avatarWallets).set({
        ...(!account && { earnedPoints: earned }),
        spentPoints: sql`${avatarWallets.spentPoints} + ${item.price}`,
        ownedItems: sql`array_append(${avatarWallets.ownedItems}, ${item.id})`,
        [item.slot]: item.id,
      }).where(and(forSession, sql`NOT (${item.id} = ANY(${avatarWallets.ownedItems}))`,
        sql`${earned} - ${avatarWallets.spentPoints} >= ${item.price}`)).returning(profileFields);
      if (profile) return json({ profile });
      const current = await findProfile();
      if (current?.ownedItems.includes(item.id)) return json({ profile: current, alreadyOwned: true });
      return json({ profile: current, error: current ? 'Not enough Eco Points yet.' : 'Reconnect to the shop and try again.' }, 409);
    }

    const [profile] = await db.update(avatarWallets).set(action === 'equip' ? { [item.slot]: item.id } : { [slot]: null })
      .where(action === 'equip' ? and(forSession, sql`${item.id} = ANY(${avatarWallets.ownedItems})`) : forSession)
      .returning(profileFields);
    if (profile) return json({ profile });
    return json({ profile: await findProfile(), error: 'Only items in your closet can be equipped.' }, 409);
  } catch {
    console.warn('Mr. Green avatar shop database request failed.');
    return json({ error: 'The shop is temporarily unavailable. Try reconnecting.' }, 503);
  }
}
