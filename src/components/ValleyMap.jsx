import { LOWEST, START } from '../lib/optimizers.js'

// A contour map of the valley loss, with the path of each method drawn on it.
const W = 600
const H = 360
const M = { left: 40, right: 12, top: 12, bottom: 34 }
const W1_MIN = -5
const W1_MAX = 5
const W2_MIN = -2
const W2_MAX = 4
const LEVELS = [0.5, 2, 5, 10, 18, 30]

export const PLAIN_COLOR = '#2563eb'
export const ADAMW_COLOR = '#7c3aed'

const px = (w1) => M.left + ((w1 - W1_MIN) / (W1_MAX - W1_MIN)) * (W - M.left - M.right)
const py = (w2) => H - M.bottom - ((w2 - W2_MIN) / (W2_MAX - W2_MIN)) * (H - M.top - M.bottom)
const scaleX = (W - M.left - M.right) / (W1_MAX - W1_MIN)
const scaleY = (H - M.top - M.bottom) / (W2_MAX - W2_MIN)

// Very large numbers break SVG, so a blown-up path is pinned just outside the map.
const clampX = (v) => Math.max(W1_MIN - 2, Math.min(W1_MAX + 2, v))
const clampY = (v) => Math.max(W2_MIN - 2, Math.min(W2_MAX + 2, v))

function Path({ points, color }) {
  const d = points
    .filter((p) => Number.isFinite(p.w1) && Number.isFinite(p.w2))
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(clampX(p.w1)).toFixed(1)},${py(clampY(p.w2)).toFixed(1)}`)
    .join(' ')
  const last = points[points.length - 1]
  const ok = Number.isFinite(last.w1) && Number.isFinite(last.w2)
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" opacity="0.85" />
      {ok && (
        <circle
          cx={px(clampX(last.w1))}
          cy={py(clampY(last.w2))}
          r="7"
          fill={color}
          stroke="#fff"
          strokeWidth="2.5"
        />
      )}
    </g>
  )
}

export default function ValleyMap({ steep, plainPath, adamwPath }) {
  const label = `Contour map of a narrow valley. The lowest point is at w1 = ${LOWEST.w1}, w2 = ${LOWEST.w2}. Both methods start at w1 = ${START.w1}, w2 = ${START.w2}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="valley-clip">
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
        </clipPath>
      </defs>

      <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} fill="#fff" stroke="#cbd5e1" />

      {[-4, -2, 0, 2, 4].map((t) => (
        <text key={`x${t}`} x={px(t)} y={H - M.bottom + 16} textAnchor="middle" className="tick">
          {t}
        </text>
      ))}
      {[-2, -1, 0, 1, 2, 3, 4].map((t) => (
        <text key={`y${t}`} x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
          {t}
        </text>
      ))}
      <text x={W - M.right} y={H - 4} textAnchor="end" className="axis-title">
        weight w1 (gentle direction)
      </text>
      <text x={6} y={M.top + 10} className="axis-title">
        w2
      </text>

      <g clipPath="url(#valley-clip)">
        {/* Contour rings: each joins points with the same loss. */}
        {LEVELS.map((L) => (
          <ellipse
            key={L}
            cx={px(LOWEST.w1)}
            cy={py(LOWEST.w2)}
            rx={Math.sqrt(2 * L) * scaleX}
            ry={Math.sqrt((2 * L) / steep) * scaleY}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.2"
          />
        ))}

        <Path points={plainPath} color={PLAIN_COLOR} />
        <Path points={adamwPath} color={ADAMW_COLOR} />

        {/* Start and lowest point */}
        <circle cx={px(START.w1)} cy={py(START.w2)} r="5" fill="#475569" />
        <circle cx={px(LOWEST.w1)} cy={py(LOWEST.w2)} r="7" fill="#16a34a" stroke="#fff" strokeWidth="2" />
      </g>
    </svg>
  )
}
