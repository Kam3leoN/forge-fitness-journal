// Heart rate during a session: average, maximum and time in each of five zones.

export interface HeartSample {
  /** Milliseconds since the epoch. */
  at: number;
  bpm: number;
}

export interface HeartSummary {
  avg: number;
  max: number;
  /** Seconds in zones 1 to 5 (under 60 %, 60–70, 70–80, 80–90, 90 % and over of the maximum heart rate). */
  zoneSec: [number, number, number, number, number];
}

export function zoneOf(bpm: number, maxHr: number): 0 | 1 | 2 | 3 | 4 {
  const share = bpm / maxHr;
  return share >= 0.9 ? 4 : share >= 0.8 ? 3 : share >= 0.7 ? 2 : share >= 0.6 ? 1 : 0;
}

/** A sample counts until the next one, for at most a minute; the last one counts a second. */
export function heartSummary(samples: HeartSample[], maxHr: number): HeartSummary | null {
  const sorted = samples.filter((s) => s.bpm > 0).sort((a, b) => a.at - b.at);
  if (sorted.length === 0 || maxHr <= 0) return null;
  const zoneSec: HeartSummary["zoneSec"] = [0, 0, 0, 0, 0];
  let sum = 0;
  let max = 0;
  sorted.forEach((s, i) => {
    const next = sorted[i + 1];
    zoneSec[zoneOf(s.bpm, maxHr)] += next ? Math.min(60, Math.round((next.at - s.at) / 1000)) : 1;
    sum += s.bpm;
    max = Math.max(max, s.bpm);
  });
  return { avg: Math.round(sum / sorted.length), max, zoneSec };
}
