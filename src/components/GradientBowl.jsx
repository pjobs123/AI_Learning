import { loss1, slope1, BEST_W } from '../lib/gradient.js'

const W = 560
const H = 320
const M = { left: 52, right: 16, top: 16, bottom: 44 }
export const W_MIN = -2
export const W_MAX = 6
const L_MAX = 45
// The plot reaches a little below zero so the dots and the slope line at the bottom of
// the bowl are not cut off. A loss is never negative, but the slope line can dip below 0.
const L_MIN = -5
const SAMPLES = 160

const px = (w) => M.left + ((w - W_MIN) / (W_MAX - W_MIN)) * (W - M.left - M.right)
const py = (l) => H - M.bottom - ((l - L_MIN) / (L_MAX - L_MIN)) * (H - M.top - M.bottom)

const W_TICKS = [-2, 0, 2, 4, 6]
const L_TICKS = [0, 10, 20, 30, 40]

let curve = ''
for (let i = 0; i <= SAMPLES; i++) {
  const w = W_MIN + ((W_MAX - W_MIN) * i) / SAMPLES
  curve += `${i === 0 ? 'M' : 'L'}${px(w).toFixed(1)},${py(loss1(w)).toFixed(1)} `
}

// The straight line through two points on the curve, at w and at w + gap. Its slope is
// the two-point slope. It is drawn a little past both points so it is easy to see.
function Secant({ w, l, gap }) {
  const w2 = w + gap
  const l2 = loss1(w2)
  const m = (l2 - l) / gap
  const a = w - 1
  const b = w2 + 1
  return (
    <>
      <line
        x1={px(a)}
        y1={py(l + m * (a - w))}
        x2={px(b)}
        y2={py(l + m * (b - w))}
        stroke="#ea580c"
        strokeWidth="2.5"
        strokeDasharray="8 5"
        strokeLinecap="round"
      />
      <circle cx={px(w2)} cy={py(l2)} r="6" fill="#ea580c" stroke="#fff" strokeWidth="2" />
    </>
  )
}

// The loss as a curve of one weight, with the current weight as a dot, the slope
// there as a short straight line, and the recent weights as faded dots. If secantGap
// is given, it also draws the two-point line from w to w + secantGap.
export default function GradientBowl({ path, secantGap = null }) {
  const w = path[path.length - 1]
  const inRange = w >= W_MIN && w <= W_MAX
  const l = loss1(w)
  const s = slope1(w)
  const half = 1
  const label = inRange
    ? `Graph of the loss against the weight. The weight is ${w.toFixed(2)}, the loss is ${l.toFixed(
        2,
      )} and the slope is ${s.toFixed(2)}. The lowest point is at weight ${BEST_W}.`
    : `Graph of the loss against the weight. The weight ${w.toFixed(2)} is outside the graph.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="bowl-clip">
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
        </clipPath>
      </defs>

      {W_TICKS.map((t) => (
        <g key={`w${t}`}>
          <line x1={px(t)} y1={M.top} x2={px(t)} y2={H - M.bottom} className="grid" />
          <text x={px(t)} y={H - M.bottom + 18} textAnchor="middle" className="tick">
            {t}
          </text>
        </g>
      ))}
      {L_TICKS.map((t) => (
        <g key={`l${t}`}>
          <line x1={M.left} y1={py(t)} x2={W - M.right} y2={py(t)} className="grid" />
          <text x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
            {t}
          </text>
        </g>
      ))}
      {/* The zero line, drawn stronger than the grid */}
      <line x1={M.left} y1={py(0)} x2={W - M.right} y2={py(0)} className="axis" />
      <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" className="axis-title">
        weight w
      </text>
      <text x={14} y={M.top + 10} className="axis-title">
        loss
      </text>

      <g clipPath="url(#bowl-clip)">
        <path d={curve} fill="none" stroke="#475569" strokeWidth="3" />

        {/* The lowest point of the curve */}
        <circle cx={px(BEST_W)} cy={py(0)} r="6" fill="#16a34a" stroke="#fff" strokeWidth="2" />

        {/* Recent weights, faded */}
        {path.slice(-40, -1).map((p, i) =>
          p >= W_MIN && p <= W_MAX ? (
            <circle key={i} cx={px(p)} cy={py(loss1(p))} r="4" fill="#2563eb" opacity="0.35" />
          ) : null,
        )}

        {inRange && (
          <>
            {/* The slope at the dot, as a short straight line */}
            <line
              x1={px(w - half)}
              y1={py(l - s * half)}
              x2={px(w + half)}
              y2={py(l + s * half)}
              stroke="#dc2626"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {secantGap ? (
              <Secant w={w} l={l} gap={secantGap} />
            ) : null}
            <circle cx={px(w)} cy={py(l)} r="9" fill="#2563eb" stroke="#fff" strokeWidth="3" />
          </>
        )}
      </g>
    </svg>
  )
}
