export const HISTORY_LIMIT = 100;
export const HISTORY_REQUEST_BYTES = 112_000;

const SCAN_ID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const timestamp = (value) => Number.isSafeInteger(value) && value > 0 && value <= 8_640_000_000_000_000;
const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const occurredAt = (entry) => entry.disposedAt ?? entry.scannedAt;

export function readScan(scan, id) {
  const item = clean(scan?.item, 100);
  const category = clean(scan?.category, 48);
  if (typeof id !== 'string' || !SCAN_ID.test(id) || !item || !category || !timestamp(scan?.scannedAt)) return null;
  return { id: id.toLowerCase(), item, category, scannedAt: scan.scannedAt };
}

export function readDisposal(disposal) {
  if (typeof disposal?.scanId !== 'string' || !SCAN_ID.test(disposal.scanId) || !timestamp(disposal.disposedAt)) return null;
  return { scanId: disposal.scanId.toLowerCase(), disposedAt: disposal.disposedAt };
}

export function mergeWasteHistory(saved, incoming) {
  const entries = new Map();
  for (const list of [saved, incoming]) {
    if (!Array.isArray(list)) continue;
    for (const entry of list.slice(0, HISTORY_LIMIT)) {
      const scan = readScan(entry, entry?.id);
      if (!scan || !Number.isSafeInteger(entry.points) || entry.points < 0 || entry.points > 1_000_000_000) continue;
      const previous = entries.get(scan.id);
      const record = previous ?? { ...scan, points: entry.points };
      if (timestamp(entry.disposedAt) && entry.disposedAt >= record.scannedAt) {
        record.disposedAt = Math.min(record.disposedAt ?? entry.disposedAt, entry.disposedAt);
      }
      entries.set(record.id, record);
    }
  }
  return [...entries.values()].sort((first, second) => occurredAt(second) - occurredAt(first)).slice(0, HISTORY_LIMIT);
}
