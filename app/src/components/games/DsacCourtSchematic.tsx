export interface CourtInfo {
  codeId: string;
  name: string;
  dimensions: string;
  surface: string;
  keyZones: string[];
  schematicSvg: string;
}

export default function DsacCourtSchematic({ codeId }: { codeId: string }) {
  if (codeId === 'dibeke') {
    return (
      <div className="fb-card" style={{ padding: 18, marginTop: 14 }}>
        <div className="row between items-center wrap-sm" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: 'var(--fb-primary)' }}>📐 Official DSAC Court Schematic: Dibeke</h3>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            60m × 40m Field
          </span>
        </div>
        <p className="small muted">
          Official tournament layout with center kicking circle, two running strips, and defenders’ catching grid.
        </p>

        {/* SVG Court Diagram */}
        <div style={{ background: '#166534', borderRadius: 12, padding: 16, textAlign: 'center' }}>
          <svg viewBox="0 0 600 300" style={{ width: '100%', maxHeight: 220, overflow: 'visible' }}>
            {/* Field Boundary */}
            <rect x="20" y="20" width="560" height="260" fill="none" stroke="#ffffff" strokeWidth="3" rx="8" />
            <line x1="300" y1="20" x2="300" y2="280" stroke="#ffffff" strokeWidth="2" strokeDasharray="6,6" />

            {/* Center Kicking Circle */}
            <circle cx="300" cy="150" r="45" fill="rgba(255,255,255,0.15)" stroke="#ffffff" strokeWidth="2" />
            <text x="300" y="155" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
              Kicking Circle (Radius 4.5m)
            </text>

            {/* Running Strip (Lanes) */}
            <rect x="60" y="110" width="480" height="80" fill="rgba(254,240,138,0.2)" stroke="#fef08a" strokeWidth="2" />
            <text x="140" y="95" fill="#fef08a" fontSize="12" fontWeight="bold">
              Runner Sprint Strip (48m × 8m)
            </text>

            {/* Home Base & End Zone */}
            <rect x="20" y="90" width="40" height="120" fill="rgba(255,255,255,0.25)" stroke="#ffffff" strokeWidth="2" />
            <text x="40" y="155" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(-90 40 155)">
              Home Base
            </text>

            <rect x="540" y="90" width="40" height="120" fill="rgba(255,255,255,0.25)" stroke="#ffffff" strokeWidth="2" />
            <text x="560" y="155" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle" transform="rotate(90 560 155)">
              End Zone
            </text>
          </svg>
        </div>

        <div className="row wrap gap-xs small muted" style={{ marginTop: 10 }}>
          <span><b>Players:</b> 12 per team (equal gender balance)</span> ·
          <span><b>Ball:</b> Size 4/5 Soccer Ball</span> ·
          <span><b>Officials:</b> 1 Chief Referee, 2 Line Judges, 2 Scorekeepers</span>
        </div>
      </div>
    );
  }

  if (codeId === 'kho-kho') {
    return (
      <div className="fb-card" style={{ padding: 18, marginTop: 14 }}>
        <div className="row between items-center wrap-sm" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: 'var(--fb-primary)' }}>📐 Official DSAC Court Schematic: Kho-Kho</h3>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            29m × 16m Pitch
          </span>
        </div>
        <p className="small muted">
          Official court featuring center lane with 8 alternating sitting squares (35cm × 35cm) and 2 turning poles.
        </p>

        <div style={{ background: '#b45309', borderRadius: 12, padding: 16, textAlign: 'center' }}>
          <svg viewBox="0 0 600 240" style={{ width: '100%', maxHeight: 200 }}>
            <rect x="20" y="20" width="560" height="200" fill="none" stroke="#ffffff" strokeWidth="3" rx="6" />

            {/* Turning Poles */}
            <circle cx="60" cy="120" r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
            <text x="60" y="95" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">Pole 1</text>

            <circle cx="540" cy="120" r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
            <text x="540" y="95" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">Pole 2</text>

            {/* Center Strip with 8 Sitting Squares */}
            <line x1="60" y1="120" x2="540" y2="120" stroke="#ffffff" strokeWidth="2" />
            {Array.from({ length: 8 }).map((_, idx) => {
              const x = 110 + idx * 54;
              const isEven = idx % 2 === 0;
              return (
                <g key={idx}>
                  <rect x={x - 14} y="106" width="28" height="28" fill="#ffffff" stroke="#78350f" strokeWidth="2" />
                  <text x={x} y="125" fill="#78350f" fontSize="11" fontWeight="bold" textAnchor="middle">
                    {isEven ? '▲' : '▼'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="row wrap gap-xs small muted" style={{ marginTop: 10 }}>
          <span><b>Squad:</b> 12 players (9 on field, 3 runners in batches)</span> ·
          <span><b>Match Time:</b> 2 innings of 9 minutes each</span>
        </div>
      </div>
    );
  }

  if (codeId === 'jukskei') {
    return (
      <div className="fb-card" style={{ padding: 18, marginTop: 14 }}>
        <div className="row between items-center wrap-sm" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: 'var(--fb-primary)' }}>📐 Official DSAC Pitch Schematic: Jukskei</h3>
          <span className="tag" style={{ background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            16m Sand Pit
          </span>
        </div>
        <p className="small muted">
          Official sand pit pitch featuring throwing mark, sand bed (3m × 1.8m), and center wooden peg (pen).
        </p>

        <div style={{ background: '#d97706', borderRadius: 12, padding: 16, textAlign: 'center' }}>
          <svg viewBox="0 0 600 200" style={{ width: '100%', maxHeight: 180 }}>
            <rect x="20" y="20" width="560" height="160" fill="none" stroke="#ffffff" strokeWidth="2" rx="6" />

            {/* Throwing line */}
            <line x1="80" y1="20" x2="80" y2="180" stroke="#ffffff" strokeWidth="3" />
            <text x="80" y="195" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">Throwing Mark</text>

            {/* Sand Pit Box */}
            <rect x="420" y="40" width="120" height="120" fill="rgba(254,243,199,0.3)" stroke="#fef08a" strokeWidth="2" />
            {/* The Peg */}
            <circle cx="480" cy="100" r="8" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
            <text x="480" y="85" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">
              Peg (Pen)
            </text>
            <text x="480" y="145" fill="#fef08a" fontSize="10" textAnchor="middle">
              Sand Pit (3m × 1.8m)
            </text>

            {/* Distance marker */}
            <line x1="80" y1="100" x2="420" y2="100" stroke="#ffffff" strokeWidth="1" strokeDasharray="4,4" />
            <text x="250" y="90" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
              Pitching Distance: 11m – 16m
            </text>
          </svg>
        </div>

        <div className="row wrap gap-xs small muted" style={{ marginTop: 10 }}>
          <span><b>Target:</b> Exact 23 points (Bust if &gt; 23)</span> ·
          <span><b>Equipment:</b> 4 Skeets per player (1.1kg - 1.8kg)</span>
        </div>
      </div>
    );
  }

  return null;
}
