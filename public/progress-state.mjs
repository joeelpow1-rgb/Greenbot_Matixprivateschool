export const MAX_POINTS = 1_000_000_000;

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
  return {
    ...state,
    ecoPoints: Math.min(MAX_POINTS, state.ecoPoints + event.points),
    itemsScanned: Math.min(MAX_POINTS, state.itemsScanned + event.scans),
    highScore: Math.max(state.highScore, event.highScore),
    activities: [{ text: event.reason, pts: `+${event.points} pts` }, ...state.activities].slice(0, 6),
  };
}
