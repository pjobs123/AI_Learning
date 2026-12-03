import { EXAMPLES, countCorrect, predict } from '../lib/perceptron.js'

const S = 420
const M = 48
const LO = -0.5
const HI = 1.5
const FAR = 10

const px = (v) => M + ((v - LO) / (HI - LO)) * (S - 2 * M)
const py = (v) => S - M - ((v - LO) / (HI - LO)) * (S - 2 * M)

// The neuron fires where w1*x1 + w2*x2 + b >= 0. That is one side of a straight
// line, so we draw a huge polygon on the "fires" side and clip it to the plot.
function firedRegion(w) {
  const norm = Math.hypot(w.w1, w.w2)
  if (norm < 1e-9) return { all: w.b >= 0, polygon: null, line: null }
  const nx = w.w1 / norm
  const ny = w.w2 / norm
  const p0x = (-w.b / norm) * nx
  const p0y = (-w.b / norm) * ny
  const dx = -ny
  const dy = nx
  const a = [p0x + dx * FAR, p0y + dy * FAR]
  const b = [p0x - dx * FAR, p0y - dy * FAR]
  const c = [b[0] + nx * FAR, b[1] + ny * FAR]
  const d = [a[0] + nx * FAR, a[1] + ny * FAR]
  return {
    all: false,
    polygon: [a, b, c, d].map(([x, y]) => `${px(x)},${py(y)}`).join(' '),
    line: { x1: px(a[0]), y1: py(a[1]), x2: px(b[0]), y2: py(b[1]) },
  }
}

export default function TrainingPlot({ w, targets }) {
  const region = firedRegion(w)
  const correct = countCorrect(w, targets)
  const label = `Graph of the four input combinations. The neuron gets ${correct} of 4 right.`

  return (
    <svg className="diagram" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="train-plot-area">
          <rect x={M} y={M} width={S - 2 * M} height={S - 2 * M} />
        </clipPath>
      </defs>

      <rect x={M} y={M} width={S - 2 * M} height={S - 2 * M} fill="#fff" stroke="#94a3b8" />

      <g clipPath="url(#train-plot-area)">
        {region.all && <rect x={M} y={M} width={S - 2 * M} height={S - 2 * M} fill="#fde68a" />}
        {region.polygon && <polygon points={region.polygon} fill="#fde68a" />}
        {region.line && (
          <line {...region.line} stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
        )}
      </g>

      {/* Axis ticks */}
      {[0, 1].map((t) => (
        <g key={t}>
          <text x={px(t)} y={S - M + 18} textAnchor="middle" className="tick">
            {t}
          </text>
          <text x={M - 10} y={py(t) + 4} textAnchor="end" className="tick">
            {t}
          </text>
        </g>
      ))}
      <text x={S / 2} y={S - 8} textAnchor="middle" className="axis-title">
        input x1
      </text>
      <text x={14} y={S / 2} textAnchor="middle" className="axis-title" transform={`rotate(-90 14 ${S / 2})`}>
        input x2
      </text>

      {/* The four examples. Each circle shows what the neuron does for that input:
          green with a 1 = fires, white with a 0 = quiet. The label above it gives
          the correct answer, and a red slash marks a circle that is wrong. */}
      {EXAMPLES.map((x, i) => {
        const out = predict(w, x)
        const wrong = out !== targets[i]
        const on = out === 1
        return (
          <g key={i}>
            <text
              x={px(x[0])}
              y={py(x[1]) - 28}
              textAnchor="middle"
              className="target-label"
            >
              should be {targets[i]}
            </text>
            <circle
              cx={px(x[0])}
              cy={py(x[1])}
              r="18"
              fill={on ? '#16a34a' : '#ffffff'}
              stroke="#0f172a"
              strokeWidth="2.5"
            />
            <text
              x={px(x[0])}
              y={py(x[1]) + 6}
              textAnchor="middle"
              style={{ fill: on ? '#ffffff' : '#0f172a', fontSize: 18, fontWeight: 700 }}
            >
              {out}
            </text>
            {wrong && (
              <line
                x1={px(x[0]) - 17}
                y1={py(x[1]) - 17}
                x2={px(x[0]) + 17}
                y2={py(x[1]) + 17}
                stroke="#dc2626"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
