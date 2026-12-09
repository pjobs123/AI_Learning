const W = 560
const H = 240
const M = { left: 52, right: 16, top: 16, bottom: 40 }
const MAX_POINTS = 300

// The loss after each training step. Steps run left to right. The scale reaches at
// least 0.3, and further if any loss is higher, so no point is cut off.
export default function LossChart({ values }) {
  const last = values.length - 1
  const xMax = Math.max(last, 20)
  const yMax = Math.max(0.3, Math.ceil(Math.max(...values) * 10) / 10)
  const yTicks = Array.from({ length: Math.round(yMax * 10) + 1 }, (_, i) => i / 10)
  const px = (i) => M.left + (i / xMax) * (W - M.left - M.right)
  const py = (v) => H - M.bottom - (v / yMax) * (H - M.top - M.bottom)

  // Keep the line light when there are thousands of steps.
  const stride = Math.max(1, Math.ceil(values.length / MAX_POINTS))
  const points = []
  for (let i = 0; i < values.length; i += stride) points.push(i)
  if (points[points.length - 1] !== last) points.push(last)
  const d = points.map((i, k) => `${k === 0 ? 'M' : 'L'}${px(i).toFixed(1)},${py(values[i]).toFixed(1)}`).join(' ')

  const label = `Graph of the loss after each step. After ${last} steps the loss is ${values[last].toFixed(3)}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={M.left} y1={py(t)} x2={W - M.right} y2={py(t)} className="grid" />
          <text x={M.left - 8} y={py(t) + 4} textAnchor="end" className="tick">
            {t === 0 ? 0 : t.toFixed(1)}
          </text>
        </g>
      ))}
      <line x1={M.left} y1={H - M.bottom} x2={W - M.right} y2={H - M.bottom} className="axis" />
      <text x={M.left} y={H - M.bottom + 18} textAnchor="middle" className="tick">
        0
      </text>
      <text x={W - M.right} y={H - M.bottom + 18} textAnchor="end" className="tick">
        {xMax}
      </text>
      <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" className="axis-title">
        training steps
      </text>
      <text x={14} y={M.top + 10} className="axis-title">
        loss
      </text>
      <path d={d} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" />
      <circle cx={px(last)} cy={py(values[last])} r="5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}
