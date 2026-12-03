import { COLS, ROWS } from '../lib/glyphs.js'

const CELL = 46

// The 35 weights drawn as a 5 by 7 picture: blue = positive, red = negative,
// stronger color = larger size. The number is printed in each cell.
export default function WeightMap({ weights, outline = null }) {
  const max = Math.max(1, ...weights.map((v) => Math.abs(v)))
  const label = `Weights drawn as a 5 by 7 grid. Largest weight size is ${max}.${
    outline ? ' Squares with a dark border are the pixels that are on in the chosen letter.' : ''
  }`

  return (
    <svg
      className="diagram weight-map"
      viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}
      role="img"
      aria-label={label}
    >
      {weights.map((v, i) => {
        const strength = Math.abs(v) / max
        const alpha = v === 0 ? 0 : 0.15 + 0.85 * strength
        const rgb = v > 0 ? '37, 99, 235' : '220, 38, 38'
        const x = (i % COLS) * CELL
        const y = Math.floor(i / COLS) * CELL
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              fill={v === 0 ? '#f1f5f9' : `rgba(${rgb}, ${alpha})`}
              stroke="#fff"
              strokeWidth="2"
            />
            <text
              x={x + CELL / 2}
              y={y + CELL / 2 + 6}
              textAnchor="middle"
              style={{
                fontSize: 16,
                fontWeight: 600,
                fill: alpha > 0.6 ? '#ffffff' : '#0f172a',
              }}
            >
              {v}
            </text>
            {outline && outline[i] === 1 && (
              <rect
                x={x + 4}
                y={y + 4}
                width={CELL - 8}
                height={CELL - 8}
                fill="none"
                stroke="#0f172a"
                strokeWidth="3"
                rx="2"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
