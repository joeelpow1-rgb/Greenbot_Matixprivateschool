import { getBooster } from './avatar-catalog.mjs';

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
  };
}

export function applyProgressEvent(state, event) {
  if (typeof event.soundEnabled === 'boolean') return { ...state, soundEnabled: event.soundEnabled };
  const points = pointsForReward(state, event);
  return {
    ...state,
    ecoPoints: state.ecoPoints + points,
    itemsScanned: Math.min(MAX_POINTS, state.itemsScanned + event.scans),
    highScore: Math.max(state.highScore, event.highScore),
    activities: [{ text: event.reason, pts: `+${points} pts` }, ...state.activities].slice(0, 6),
  };
}
