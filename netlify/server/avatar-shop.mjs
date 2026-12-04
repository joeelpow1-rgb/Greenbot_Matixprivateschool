import { randomUUID } from 'node:crypto';
import { getDatabase as getNetlifyDatabase } from '@netlify/database';
import { and, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/netlify-db';
import { avatarWallets } from '../../db/schema.ts';
import { avatarCatalog } from '../../public/avatar-catalog.mjs';

const COOKIE_NAME = 'mr_green_avatar';
const MAX_POINTS = 1_000_000_000;
const profileFields = {
  earnedPoints: avatarWallets.earnedPoints,
  spentPoints: avatarWallets.spentPoints,
  ownedItems: avatarWallets.ownedItems,
  hat: avatarWallets.hat,
  shirt: avatarWallets.shirt,
};
let database;

function getSession(request) {
  const cookie = request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  const id = cookie?.slice(COOKIE_NAME.length + 1);
  return /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id ?? '') ? id : null;
}

function profileCookie(request, id) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE_NAME}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict${secure}`;
}

export async function handleAvatarShop(request, { json, readJson, getDatabase = () => database ??= drizzle({ client: getNetlifyDatabase() }) }) {
  const session = getSession(request);
  if (request.method === 'GET' && !session) return json({ profile: null });

  let action;
  let item;
  let slot;
  let earnedPoints;
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return json({ error: 'Open the shop from Mr. Green.' }, 403);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json({ error: 'Send a JSON request.' }, 415);
    }

    let body;
    try {
      body = await readJson(request, 1024);
    } catch (error) {
      return json({ error: 'Invalid shop request.' }, error instanceof RangeError ? 413 : 400);
    }
    action = body?.action;
    earnedPoints = body?.earnedPoints;
    item = avatarCatalog.find(({ id }) => id === body?.itemId);
    slot = body?.slot;
    if ((action === 'sync' || action === 'buy') &&
        (!Number.isSafeInteger(earnedPoints) || earnedPoints < 0 || earnedPoints > MAX_POINTS)) {
      return json({ error: 'The points balance could not be read.' }, 400);
    }
    if (!['sync', 'buy', 'equip', 'remove'].includes(action) ||
        (['buy', 'equip'].includes(action) && !item) || (action === 'remove' && !['hat', 'shirt'].includes(slot))) {
      return json({ error: 'Choose an item from the shop.' }, 400);
    }
    if (action !== 'sync' && !session) return json({ error: 'Reconnect to the shop and try again.' }, 409);
  } else if (request.method !== 'GET') {
    return json({ error: 'Use GET or POST.' }, 405, { Allow: 'GET, POST' });
  }

  try {
    const db = getDatabase();
    const forSession = eq(avatarWallets.id, session);
    const findProfile = async () => (await db.select(profileFields).from(avatarWallets).where(forSession))[0] ?? null;

    if (request.method === 'GET') return json({ profile: await findProfile() });

    if (action === 'sync') {
      const id = session ?? randomUUID();
      const [profile] = await db.insert(avatarWallets).values({ id, earnedPoints })
        .onConflictDoUpdate({
          target: avatarWallets.id,
          set: { earnedPoints: sql`greatest(${avatarWallets.earnedPoints}, ${earnedPoints})` },
        }).returning(profileFields);
      return json({ profile }, 200, { 'Set-Cookie': profileCookie(request, id) });
    }

    if (action === 'buy') {
      const earned = sql`greatest(${avatarWallets.earnedPoints}, ${earnedPoints})`;
      const [profile] = await db.update(avatarWallets).set({
        earnedPoints: earned,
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
