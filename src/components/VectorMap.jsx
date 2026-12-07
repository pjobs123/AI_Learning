import { DIMS, project } from '../lib/vectors.js'

const S = 460
const C = S / 2
const R = 170

const toScreen = (p) => ({ x: C + p.x * R, y: C + p.y * R })

// The color of a sentence's dot is the meaning that contributes most to it.
function mainColor(vec) {
  let best = DIMS[0]
  for (const d of DIMS) if (vec[d.key] > vec[best.key]) best = d
  return best.color
}

// Sentences with identical vectors would sit on exactly the same spot, so each
// repeat is moved a little around a small ring to keep every dot visible.
function spread(points) {
  const placed = []
  return points.map((p) => {
    const same = placed.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1).length
    placed.push(p)
    if (same === 0) return p
    const ring = 13 * Math.ceil(same / 6)
    const angle = (same * Math.PI) / 3
    return { x: p.x + ring * Math.cos(angle), y: p.y + ring * Math.sin(angle) }
  })
}

export default function VectorMap({ results, queryVec, topIds }) {
  const raw = results.map((r) => toScreen(project(r.vec)))
  const pos = spread(raw)
  const hasQuery = Object.values(queryVec).some((v) => v > 0)
  const q = toScreen(project(queryVec))
  const label = hasQuery
    ? `Map of ${results.length} sentences arranged by meaning, with the query shown as a star and lines to its nearest sentences.`
    : `Map of ${results.length} sentences arranged by meaning. The query has no known words, so it has no position.`

  return (
    <svg className="diagram vector-map" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={label}>
      <circle cx={C} cy={C} r={R} fill="#f8fafc" stroke="#cbd5e1" />

      {/* One direction for each meaning */}
      {DIMS.map((d, i) => {
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / DIMS.length
        const lx = C + (R + 26) * Math.cos(angle)
        const ly = C + (R + 26) * Math.sin(angle)
        return (
          <g key={d.key}>
            <line
              x1={C}
              y1={C}
              x2={C + R * Math.cos(angle)}
              y2={C + R * Math.sin(angle)}
              stroke="#e2e8f0"
              strokeWidth="1.5"
            />
            <text
              x={lx}
              y={ly + 4}
              textAnchor="middle"
              style={{ fontSize: 13, fontWeight: 700, fill: d.color }}
            >
              {d.name}
            </text>
          </g>
        )
      })}

      {/* Lines from the query to its nearest sentences */}
      {hasQuery &&
        topIds.map((id) => (
          <line
            key={`l${id}`}
            x1={q.x}
            y1={q.y}
            x2={pos[id].x}
            y2={pos[id].y}
            stroke="#0f172a"
            strokeWidth="2"
            strokeDasharray="5 4"
            opacity="0.6"
          />
        ))}

      {results.map((r, i) => {
        const top = topIds.includes(r.id)
        return (
          <circle
            key={r.id}
            cx={pos[i].x}
            cy={pos[i].y}
            r={top ? 8 : 5.5}
            fill={mainColor(r.vec)}
            stroke={top ? '#0f172a' : '#fff'}
            strokeWidth={top ? 2.5 : 1.5}
          >
            <title>{r.text}</title>
          </circle>
        )
      })}

      {hasQuery && (
        <text
          x={q.x}
          y={q.y + 9}
          textAnchor="middle"
          style={{ fontSize: 28, fill: '#0f172a', stroke: '#fff', strokeWidth: 3, paintOrder: 'stroke' }}
        >
          ★
        </text>
      )}
    </svg>
  )
}
