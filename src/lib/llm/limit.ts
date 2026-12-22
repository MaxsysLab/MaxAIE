const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 30;

const hits: number[] = [];

export function allowModelCall(): boolean {
  const now = Date.now();
  while (hits.length > 0 && now - hits[0] > WINDOW_MS) {
    hits.shift();
  }
  if (hits.length >= MAX_CALLS) return false;
  hits.push(now);
  return true;
}
