const W = 620
const H = 260
const M = { left: 52, right: 16, top: 16, bottom: 40 }
const Y_MAX = 0.3
const Y_TICKS = [0, 0.1, 0.2, 0.3]

export const TRAIN_COLOR = '#2563eb'
export const TEST_COLOR = '#ea580c'

// Training loss and loss on new points, after each recorded step.
export default function TrainTestChart({ history, maxSteps, bestStep }) {
  const xMax = Math.max(maxSteps, 1)
  const px = (s) => M.left + (s / xMax) * (W - M.left - M.right)
  const py = (v) => H - M.bottom - (Math.min(v, Y_MAX) / Y_MAX) * (H - M.top - M.bottom)
  const line = (key) =>
    history.map((h, i) => `${i === 0 ? 'M' : 'L'}${px(h.step).toFixed(1)},${py(h[key]).toFixed(1)}`).join(' ')

  const last = history[history.length - 1]
  const label = `Graph of the training loss and the loss on new points. At step ${last.step} the training loss is ${last.train.toFixed(
    3,
  )} and the loss on new points is ${last.test.toFixed(3)}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {Y_TICKS.map((t) => (
        <g key={t}>
          <line x1={M.left} y1={py(t)} x2={W - M.right} y2={py(t)} className="grid" />
          <text x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
            {t}
          </text>
        </g>
      ))}
      <line x1={M.left} y1={H - M.bottom} x2={W - M.right} y2={H - M.bottom} className="axis" />
      <text x={M.left} y={H - M.bottom + 18} textAnchor="middle" className="tick">
        0
      </text>
      <text x={W - M.right} y={H - M.bottom + 18} textAnchor="end" className="tick">
        {xMax.toLocaleString()}
      </text>
      <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" className="axis-title">
        training steps
      </text>
      <text x={14} y={M.top + 10} className="axis-title">
        loss
      </text>

      {bestStep > 0 && (
        <>
          <line
            x1={px(bestStep)}
            y1={M.top}
            x2={px(bestStep)}
            y2={H - M.bottom}
            stroke="#16a34a"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <text x={px(bestStep) + 6} y={M.top + 12} className="axis-title" style={{ fill: '#166534' }}>
            lowest loss on new points
          </text>
        </>
      )}

      <path d={line('train')} fill="none" stroke={TRAIN_COLOR} strokeWidth="3" strokeLinejoin="round" />
      <path d={line('test')} fill="none" stroke={TEST_COLOR} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}
