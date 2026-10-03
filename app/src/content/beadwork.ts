/**
 * Beadwork palette for the avatar editor. Colour symbolism in Zulu beadwork
 * (e.g. the "ucu" love-letter tradition) is well documented, but meanings vary
 * by region, era and context — and most colours carry BOTH a positive and a
 * negative meaning depending on how they are combined. Shown as a learning
 * prompt, not as a fixed code. White is the exception: it carries no negative
 * meaning.
 */
export interface BeadColor {
  id: number;
  name: string;
  zulu: string;
  hex: string;
  positive: string;
  negative?: string;
}

export const BEAD_COLORS: BeadColor[] = [
  { id: 0, name: 'White', zulu: 'mhlophe', hex: '#f5f1e8', positive: 'Purity, love, spiritual light' },
  { id: 1, name: 'Black', zulu: 'mnyama', hex: '#1d1b1a', positive: 'Marriage, rebirth', negative: 'Sorrow, death' },
  { id: 2, name: 'Red', zulu: 'bomvu', hex: '#c0392b', positive: 'Intense love, passion', negative: 'Anger, heartache' },
  { id: 3, name: 'Blue', zulu: 'luhlaza okwesibhakabhaka', hex: '#2e6fbf', positive: 'Faithfulness, a request', negative: 'Loneliness' },
  { id: 4, name: 'Green', zulu: 'luhlaza okotshani', hex: '#2f8f4e', positive: 'Contentment, new growth', negative: 'Lovesickness' },
  { id: 5, name: 'Yellow', zulu: 'phuzi', hex: '#f1c232', positive: 'Wealth, fertility', negative: 'Withering' },
  { id: 6, name: 'Pink', zulu: 'pinki', hex: '#e48fb4', positive: 'High status, a promise', negative: 'Poverty' },
];

export const AVATAR_COLS = 6; // left half; mirrored to 12
export const AVATAR_ROWS = 8;
export const EMPTY = -1;

/** A simple default pattern: a diamond on white/black/red. */
export function defaultAvatar(): number[] {
  const g: number[] = [];
  for (let r = 0; r < AVATAR_ROWS; r++) {
    for (let c = 0; c < AVATAR_COLS; c++) {
      const d = Math.abs(r - 3.5) + (AVATAR_COLS - 1 - c);
      g.push(d < 2 ? 2 : d < 3.5 ? 1 : d < 5 ? 0 : EMPTY);
    }
  }
  return g;
}

/** Full 12-wide grid (mirrored). */
export function mirrored(grid: number[]): number[][] {
  const rows: number[][] = [];
  for (let r = 0; r < AVATAR_ROWS; r++) {
    const left = grid.slice(r * AVATAR_COLS, r * AVATAR_COLS + AVATAR_COLS);
    rows.push([...left, ...[...left].reverse()]);
  }
  return rows;
}
