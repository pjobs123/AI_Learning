const W = 640
const H = 360
const M = { left: 48, right: 16, top: 16, bottom: 36 }
const X_MIN = -4
const X_MAX = 4
const Y_MIN = -1.5
const Y_MAX = 4
const SAMPLES = 240

const px = (x) => M.left + ((x - X_MIN) / (X_MAX - X_MIN)) * (W - M.left - M.right)
const py = (y) => H - M.bottom - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (H - M.top - M.bottom)

function curvePath(fn, bias) {
  let d = ''
  for (let i = 0; i <= SAMPLES; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / SAMPLES
    d += `${i === 0 ? 'M' : 'L'}${px(x).toFixed(1)},${py(fn(x + bias)).toFixed(1)} `
  }
  return d
}

const X_TICKS = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
const Y_TICKS = [-1, 0, 1, 2, 3, 4]

export default function ActivationPlot({ activations, selectedKey, x, bias }) {
  const selected = activations.find((a) => a.key === selectedKey)
  const out = selected.fn(x + bias)
  // ReLU with a positive bias can go above the top of the graph. Then the dot is drawn
  // just inside the top edge, hollow, with its real value written beside it.
  const offTop = out > Y_MAX - 0.15
  const yMark = offTop ? Y_MAX - 0.15 : out
  const label = `Graph of activation functions. ${selected.name} is selected. At input ${x.toFixed(
    2,
  )} with bias ${bias.toFixed(2)}, its output is ${out.toFixed(2)}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="plot-area">
          <rect
            x={M.left}
            y={M.top}
            width={W - M.left - M.right}
            height={H - M.top - M.bottom}
          />
        </clipPath>
      </defs>

      {/* Grid and tick labels */}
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

      {/* Axes through zero */}
      <line x1={px(0)} y1={M.top} x2={px(0)} y2={H - M.bottom} className="axis" />
      <line x1={M.left} y1={py(0)} x2={W - M.right} y2={py(0)} className="axis" />
      <text x={W - M.right} y={H - 6} textAnchor="end" className="axis-title">
        input x (weighted total)
      </text>
      <text x={14} y={M.top + 10} className="axis-title">
        output
      </text>

      {/* Curves: the selected one is bold, the others faint */}
      <g clipPath="url(#plot-area)">
        {activations.map((a) => (
          <path
            key={a.key}
            d={curvePath(a.fn, bias)}
            fill="none"
            stroke={a.color}
            strokeWidth={a.key === selectedKey ? 4 : 2}
            opacity={a.key === selectedKey ? 1 : 0.3}
            strokeLinejoin="round"
          />
        ))}

        {/* Guide lines and marker for the current input */}
        <line
          x1={px(x)}
          y1={py(0)}
          x2={px(x)}
          y2={py(yMark)}
          stroke={selected.color}
          strokeDasharray="5 4"
          strokeWidth="2"
        />
        {!offTop && (
          <line
            x1={M.left}
            y1={py(out)}
            x2={px(x)}
            y2={py(out)}
            stroke={selected.color}
            strokeDasharray="5 4"
            strokeWidth="2"
          />
        )}
        <circle
          cx={px(x)}
          cy={py(yMark)}
          r="8"
          fill={offTop ? '#fff' : selected.color}
          stroke={offTop ? selected.color : '#fff'}
          strokeWidth="3"
        />
        {offTop && (
          <text x={px(x) - 14} y={py(yMark) + 5} textAnchor="end" className="tick">
            {out.toFixed(2)}, off the top ↑
          </text>
        )}
      </g>
    </svg>
  )
}
