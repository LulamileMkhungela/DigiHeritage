import { AVATAR_COLS, AVATAR_ROWS, BEAD_COLORS, EMPTY, defaultAvatar, mirrored } from '../content/beadwork';

export default function BeadAvatar({ grid, size = 40, title = 'Beadwork avatar' }: { grid?: number[]; size?: number; title?: string }) {
  const g = grid && grid.length === AVATAR_COLS * AVATAR_ROWS ? grid : defaultAvatar();
  const rows = mirrored(g);
  const cell = 10;
  return (
    <svg width={size} height={(size * AVATAR_ROWS) / (AVATAR_COLS * 2)} viewBox={`0 0 ${AVATAR_COLS * 2 * cell} ${AVATAR_ROWS * cell}`} role="img" aria-label={title} className="bead-avatar">
      {rows.flatMap((row, r) =>
        row.map((c, i) =>
          c === EMPTY ? null : <circle key={`${r}-${i}`} cx={i * cell + cell / 2} cy={r * cell + cell / 2} r={cell / 2 - 0.6} fill={BEAD_COLORS[c]?.hex ?? '#ccc'} stroke="rgba(0,0,0,.25)" strokeWidth="0.6" />,
        ),
      )}
    </svg>
  );
}
