import { X_MAX, X_MIN, predict, truth } from '../lib/overfit.js'

const W = 620
const H = 360
const M = { left: 44, right: 16, top: 16, bottom: 40 }
const Y_MIN = -2
const Y_MAX = 2
const SAMPLES = 200

const px = (x) => M.left + ((x - X_MIN) / (X_MAX - X_MIN)) * (W - M.left - M.right)
const py = (y) => H - M.bottom - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (H - M.top - M.bottom)

function curve(fn) {
  let d = ''
  for (let i = 0; i <= SAMPLES; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / SAMPLES
    // Keep wild values on the page; the clip path hides whatever is off the edge.
    const y = Math.max(Y_MIN - 1, Math.min(Y_MAX + 1, fn(x)))
    d += `${i === 0 ? 'M' : 'L'}${px(x).toFixed(1)},${py(y).toFixed(1)} `
  }
  return d
}

const X_TICKS = [-1, -0.5, 0, 0.5, 1]
const Y_TICKS = [-2, -1, 0, 1, 2]

export default function FitPlot({ data, net, bestNet, showTruth, showBest }) {
  const label = `Graph of ${data.train.x.length} training points, ${data.test.x.length} new points, and the curve the network has learned.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="fit-clip">
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
        </clipPath>
      </defs>

      {X_TICKS.map((t) => (
        <g key={`x${t}`}>
          <line x1={px(t)} y1={M.top} x2={px(t)} y2={H - M.bottom} className="grid" />
          <text x={px(t)} y={H - M.bottom + 18} textAnchor="middle" className="tick">
            {t}
          </text>
        </g>
      ))}
      {Y_TICKS.map((t) => (
        <g key={`y${t}`}>
          <line x1={M.left} y1={py(t)} x2={W - M.right} y2={py(t)} className="grid" />
          <text x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
            {t}
          </text>
        </g>
      ))}
      <line x1={M.left} y1={py(0)} x2={W - M.right} y2={py(0)} className="axis" />
      <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" className="axis-title">
        input x
      </text>

      <g clipPath="url(#fit-clip)">
        {showTruth && (
          <path d={curve(truth)} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="7 6" />
        )}
        {showBest && bestNet && (
          <path d={curve((x) => predict(bestNet, x))} fill="none" stroke="#16a34a" strokeWidth="3" />
        )}
        <path d={curve((x) => predict(net, x))} fill="none" stroke="#7c3aed" strokeWidth="3.5" />

        {/* New points: hollow orange. The network never trains on these. */}
        {data.test.x.map((x, i) => (
          <circle key={`t${i}`} cx={px(x)} cy={py(data.test.y[i])} r="4.5" fill="#fff" stroke="#ea580c" strokeWidth="2" />
        ))}
        {/* Training points: filled blue. */}
        {data.train.x.map((x, i) => (
          <circle key={`r${i}`} cx={px(x)} cy={py(data.train.y[i])} r="6.5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
        ))}
      </g>
    </svg>
  )
}
