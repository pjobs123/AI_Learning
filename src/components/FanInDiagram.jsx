import { COLS, ROWS } from '../lib/glyphs.js'

const W = 400
const H = 280
const CELL = 15
const GRID_X = 12
const GRID_Y = (H - ROWS * CELL) / 2
const NEURON = { x: 300, y: H / 2, r: 38 }

// A small picture whose 35 pixels each have their own line into one neuron.
// Line color is the sign of that pixel's weight (blue positive, red negative) and
// line thickness is its size. A line from a pixel that is off is faded, because
// that pixel adds nothing to the total.
export default function FanInDiagram({ pixels, weights, bias, total, fired }) {
  const max = Math.max(1, ...weights.map((v) => Math.abs(v)))
  const half = (ROWS * CELL) / 2
  const label = `A neuron with 35 inputs, one for each pixel of a 5 by 7 picture. The weighted total is ${total}, so the neuron ${
    fired ? 'fires' : 'is quiet'
  }.`

  return (
    <svg className="diagram fan-in" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {/* The 35 connections, drawn first so the pixels and neuron sit on top */}
      {weights.map((w, i) => {
        const col = i % COLS
        const row = Math.floor(i / COLS)
        const x1 = GRID_X + (col + 1) * CELL
        const y1 = GRID_Y + row * CELL + CELL / 2
        // Spread the line ends along the left edge of the neuron.
        const offset = ((y1 - NEURON.y) / half) * NEURON.r * 0.8
        const y2 = NEURON.y + offset
        const x2 = NEURON.x - Math.sqrt(NEURON.r * NEURON.r - offset * offset)
        const on = pixels[i] === 1
        const color = w > 0 ? '#2563eb' : w < 0 ? '#dc2626' : '#94a3b8'
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeWidth={w === 0 ? 0.6 : 0.8 + (Math.abs(w) / max) * 3.2}
            strokeLinecap="round"
            opacity={on ? 0.9 : 0.14}
          />
        )
      })}

      {/* The picture: dark squares are pixels that are on */}
      {pixels.map((on, i) => (
        <rect
          key={i}
          x={GRID_X + (i % COLS) * CELL}
          y={GRID_Y + Math.floor(i / COLS) * CELL}
          width={CELL}
          height={CELL}
          fill={on ? '#0f172a' : '#ffffff'}
          stroke="#94a3b8"
          strokeWidth="1"
        />
      ))}
      <text x={GRID_X + (COLS * CELL) / 2} y={GRID_Y - 10} textAnchor="middle" className="weight-label">
        35 pixels
      </text>

      {/* The neuron */}
      <circle
        cx={NEURON.x}
        cy={NEURON.y}
        r={NEURON.r}
        fill={fired ? '#facc15' : '#e2e8f0'}
        stroke={fired ? '#a16207' : '#64748b'}
        strokeWidth="3.5"
      />
      <text x={NEURON.x} y={NEURON.y - 2} textAnchor="middle" className="sum-symbol" style={{ fontSize: 26 }}>
        Σ
      </text>
      <text x={NEURON.x} y={NEURON.y + 20} textAnchor="middle" className="node-label">
        {total}
      </text>
      <text x={NEURON.x} y={NEURON.y + NEURON.r + 18} textAnchor="middle" className="weight-label">
        bias {bias}
      </text>

      {/* Output */}
      <line
        x1={NEURON.x + NEURON.r}
        y1={NEURON.y}
        x2={NEURON.x + NEURON.r + 40}
        y2={NEURON.y}
        stroke={fired ? '#a16207' : '#94a3b8'}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <text
        x={NEURON.x + NEURON.r + 20}
        y={NEURON.y - 12}
        textAnchor="middle"
        className={fired ? 'output-label fired' : 'output-label'}
        style={{ fontSize: 13 }}
      >
        {fired ? 'FIRES' : 'quiet'}
      </text>
    </svg>
  )
}
