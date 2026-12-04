import { randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { avatarWallets, progressEvents } from '../../db/schema.ts';
import { getBooster } from '../../public/avatar-catalog.mjs';
import { applyProgressEvent, MAX_POINTS, startingProgress } from '../../public/progress-state.mjs';
import { HISTORY_REQUEST_BYTES, mergeWasteHistory, readDisposal, readScan } from '../../public/waste-history.mjs';
import { isUuid, verifyAccount } from './account-identity.mjs';
import { getGuestSession, profileCookie, profileFields } from './avatar-shop.mjs';
import { getDatabase as openDatabase } from './database.mjs';

const counter = (value, fallback) => Number.isSafeInteger(value) && value >= 0 && value <= MAX_POINTS ? value : fallback;

function sanitizeGuest(value) {
  const defaults = startingProgress();
  return {
    ecoPoints: counter(value?.ecoPoints, defaults.ecoPoints),
    itemsScanned: counter(value?.itemsScanned, defaults.itemsScanned),
    highScore: counter(value?.highScore, defaults.highScore),
    streak: counter(value?.streak, defaults.streak),
    soundEnabled: typeof value?.soundEnabled === 'boolean' ? value.soundEnabled : defaults.soundEnabled,
    activities: Array.isArray(value?.activities) ? value.activities.slice(0, 6)
      .filter((entry) => typeof entry?.text === 'string' && typeof entry?.pts === 'string')
      .map((entry) => ({ text: entry.text.slice(0, 200), pts: entry.pts.slice(0, 24) })) : defaults.activities,
    wasteHistory: mergeWasteHistory([], value?.wasteHistory),
  };
}

function parseEvents(value) {
  if (!Array.isArray(value) || value.length > 20) throw new SyntaxError();
  return value.map((event) => {
    if (!isUuid(event?.id)) throw new SyntaxError();
    const id = event.id.toLowerCase();
    if (typeof event.soundEnabled === 'boolean') return { id, soundEnabled: event.soundEnabled };
    if (event.disposal !== undefined) {
      const disposal = readDisposal(event.disposal);
      if (!disposal) throw new SyntaxError();
      return { id, disposal };
    }
    if (counter(event.points, -1) < 1 || ![0, 1].includes(event.scans) ||
        counter(event.highScore, -1) < 0 || typeof event.reason !== 'string' || !event.reason.trim()) throw new SyntaxError();
    const scan = event.scan === undefined ? undefined : readScan(event.scan, id);
    if (event.scan !== undefined && (!scan || event.scans !== 1)) throw new SyntaxError();
    return {
      id, points: event.points, scans: event.scans, highScore: event.highScore,
      reason: event.reason.slice(0, 200), booster: getBooster(event.booster)?.id, scan,
    };
  });
}

async function openProgress(db, account, session, guestState) {
  const forAccount = eq(avatarWallets.accountId, account);
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(avatarWallets).values({
      id: randomUUID(), accountId: account, earnedPoints: guestState.ecoPoints, progress: guestState,
    }).onConflictDoNothing({ target: avatarWallets.accountId }).returning({ id: avatarWallets.id });

    if (created && session) {
      const [guestWallet] = await tx.delete(avatarWallets)
        .where(and(eq(avatarWallets.id, session), isNull(avatarWallets.accountId)))
        .returning({ ...profileFields, progress: avatarWallets.progress });
      if (guestWallet) {
        const { progress: savedGuest, ...guestProfile } = guestWallet;
        const earnedPoints = Math.max(guestWallet.earnedPoints, guestState.ecoPoints);
        const wasteHistory = mergeWasteHistory(savedGuest?.wasteHistory, guestState.wasteHistory);
        await tx.update(avatarWallets).set({
          ...guestProfile, earnedPoints, progress: { ...guestState, ecoPoints: earnedPoints, wasteHistory },
        }).where(forAccount);
      }
    }
    const [wallet] = await tx.select({ ...profileFields, progress: avatarWallets.progress }).from(avatarWallets).where(forAccount);
    const { progress, ...profile } = wallet;
    return { progress, profile, importedGuest: Boolean(created) };
  });
}

async function saveProgress(db, account, events) {
  const forAccount = eq(avatarWallets.accountId, account);
  return db.transaction(async (tx) => {
    const [wallet] = await tx.select({ id: avatarWallets.id, ownedItems: avatarWallets.ownedItems, progress: avatarWallets.progress })
      .from(avatarWallets).where(forAccount).for('update');
    if (!wallet) return null;
    if (!events.length) return wallet.progress;

    const inserted = await tx.insert(progressEvents).values(events.map((event) => ({ walletId: wallet.id, eventId: event.id })))
      .onConflictDoNothing().returning({ id: progressEvents.eventId });
    const insertedIds = new Set(inserted.map(({ id }) => id));
    const ownedItems = new Set(wallet.ownedItems);
    const progress = events.reduce((state, event) => {
      if (!insertedIds.delete(event.id)) return state;
      return applyProgressEvent(state, { ...event, booster: ownedItems.has(event.booster) ? event.booster : undefined });
    }, wallet.progress);
    await tx.update(avatarWallets).set({ earnedPoints: progress.ecoPoints, progress }).where(forAccount);
    return progress;
  });
}

export async function handleAccountProgress(request, { json, readJson, getDatabase = openDatabase }) {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Open your account from Mr. Green.' }, 403);
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ error: 'Send a JSON request.' }, 415);
  }

  let guest;
  let events;
  try {
    const body = await readJson(request, HISTORY_REQUEST_BYTES);
    if (body?.action === 'load') guest = sanitizeGuest(body.guest);
    else if (body?.action === 'save') events = parseEvents(body.events);
    else throw new SyntaxError();
  } catch (error) {
    return json({ error: 'Invalid progress request.' }, error instanceof RangeError ? 413 : 400);
  }

  try {
    const account = await verifyAccount(request);
    if (!account) return json({ error: 'Sign in again to sync your progress.' }, 401);
    const db = getDatabase();
    if (guest) {
      const result = await openProgress(db, account, getGuestSession(request), guest);
      return json(result, 200, result.importedGuest ? { 'Set-Cookie': profileCookie(request, null) } : {});
    }
    const progress = await saveProgress(db, account, events);
    return progress ? json({ progress }) : json({ error: 'Reload to reconnect your account.' }, 409);
  } catch {
    console.warn('Mr. Green account progress request failed.');
    return json({ error: 'Progress sync is temporarily unavailable. Try again.' }, 503);
  }
}
