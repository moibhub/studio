/* The rules of the `openings` table, as pure functions. The tests compare them
   with answers recorded from PostgreSQL running the real migrations. */
export const LENGTH = 8,
  HEIGHT = 2.8;

/* Real rows from the opening_types seed: sizes in metres. */
export const TYPES = {
  door_single: { name: "Single door", kind: "door", w: 0.9, h: 2.1, sill: 0 },
  door_double: { name: "Double door", kind: "door", w: 1.5, h: 2.1, sill: 0 },
  window_fixed: { name: "Fixed window", kind: "window", w: 1.2, h: 1.2, sill: 0.9 },
  window_sliding: { name: "Sliding window", kind: "window", w: 1.8, h: 1.2, sill: 0.9 },
  window_small: { name: "Small window", kind: "window", w: 0.6, h: 0.6, sill: 1.5 }
} as const;
export type OpeningType = keyof typeof TYPES;
export interface Opening {
  type: OpeningType;
  offset: number;
  entrance: boolean;
}
export const TYPE_KEYS = Object.keys(TYPES) as OpeningType[];
export const START: readonly Opening[] = [
  { type: "door_single", offset: 1, entrance: true },
  { type: "window_sliding", offset: 4.2, entrance: false }
];

const mm = (m: number) => Math.round(m * 1000); /* integers: no float drift */
const end = (o: Opening) => mm(o.offset) + mm(TYPES[o.type].w);
const span = (o: Opening) => `${o.offset.toFixed(2)} to ${(end(o) / 1000).toFixed(2)} m`;

export type Answer =
  | { ok: true; rows: Opening[]; plain: string }
  | { ok: false; code: "23P01" | "23505"; message: string; plain: string; clash?: [number, number] };

/* numrange(offset, offset + width) WITH && : half-open, so touching is fine. */
export function insert(rows: readonly Opening[], next: Opening): Answer {
  for (const r of rows) {
    if (mm(next.offset) < end(r) && mm(r.offset) < end(next)) {
      return {
        ok: false,
        code: "23P01",
        message: 'conflicting key value violates exclusion constraint "openings_wall_id_numrange_excl"',
        plain: `The new ${TYPES[next.type].name.toLowerCase()} needs ${span(next)}. The ${TYPES[r.type].name.toLowerCase()} already holds ${span(r)}.`,
        clash: [Math.max(mm(next.offset), mm(r.offset)) / 1000, Math.min(end(next), end(r)) / 1000]
      };
    }
  }
  if (next.entrance && rows.some((r) => r.entrance)) {
    return {
      ok: false,
      code: "23505",
      message: 'duplicate key value violates unique constraint "openings_one_entrance_per_project"',
      plain: "The space is free, but this project already has its main entrance."
    };
  }
  return { ok: true, rows: [...rows, next], plain: `Saved. It holds ${span(next)} and nothing else can.` };
}

export const maxOffset = (type: OpeningType) => LENGTH - TYPES[type].w;
export const snap = (x: number, type: OpeningType) => Math.max(0, Math.min(maxOffset(type), Math.round(x * 20) / 20));

/* The middle of the widest free place, so a try starts somewhere it could work. */
export function freeSpot(rows: readonly Opening[], type: OpeningType) {
  const w = TYPES[type].w;
  const edges = [...rows].sort((a, b) => a.offset - b.offset).map((o) => [o.offset, o.offset + TYPES[o.type].w]);
  let at = 0,
    best = maxOffset(type),
    widest = -1;
  for (const [from, to] of [...edges, [LENGTH, LENGTH]]) {
    const gap = from - at;
    if (gap + 1e-6 >= w && gap > widest) {
      widest = gap;
      best = at + (gap - w) / 2;
    }
    at = Math.max(at, to);
  }
  return snap(best, type);
}

export const sql = (o: Opening) =>
  `INSERT INTO openings (offset_m, width_m, is_entrance, …)\nVALUES (${o.offset.toFixed(3)}, ${TYPES[o.type].w.toFixed(2)}, ${o.entrance}, …);`;
