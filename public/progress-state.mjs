import { getBooster } from './avatar-catalog.mjs';
import { mergeWasteHistory } from './waste-history.mjs';

export const MAX_POINTS = 1_000_000_000;

export function pointsForReward(state, event) {
  const multiplier = getBooster(event.booster)?.multiplier ?? 1;
  return Math.min(Math.max(0, MAX_POINTS - state.ecoPoints), Math.floor(event.points * multiplier));
}

export function startingProgress() {
  return {
    ecoPoints: 120,
    itemsScanned: 0,
    highScore: 0,
    streak: 4,
    soundEnabled: true,
    activities: [{ text: '🌱 Joined Mr. Green Eco World', pts: '+120 pts' }],
    wasteHistory: [],
  };
}

export function applyProgressEvent(state, event) {
  if (typeof event.soundEnabled === 'boolean') return { ...state, soundEnabled: event.soundEnabled };
  if (event.disposal) {
    const entry = state.wasteHistory?.find(({ id }) => id === event.disposal.scanId);
    if (!entry || entry.disposedAt) return state;
    const disposed = { ...entry, disposedAt: Math.max(entry.scannedAt, event.disposal.disposedAt) };
    return { ...state, wasteHistory: mergeWasteHistory(state.wasteHistory, [disposed]) };
  }
  const points = pointsForReward(state, event);
  return {
    ...state,
    ecoPoints: state.ecoPoints + points,
    itemsScanned: Math.min(MAX_POINTS, state.itemsScanned + event.scans),
    highScore: Math.max(state.highScore, event.highScore),
    activities: [{ text: event.reason, pts: `+${points} pts` }, ...state.activities].slice(0, 6),
    ...(event.scan && { wasteHistory: mergeWasteHistory(state.wasteHistory, [{ ...event.scan, id: event.id, points }]) }),
  };
}
