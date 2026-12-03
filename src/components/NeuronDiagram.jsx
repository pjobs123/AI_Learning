const WIDTH = 640
const HEIGHT = 320
const INPUT_X = 80
const NEURON_X = 440
const NEURON_Y = 160
const NEURON_R = 66
const INPUT_R = 26

const POSITIVE = '#2563eb'
const NEGATIVE = '#dc2626'

function inputY(index, count) {
  const gap = HEIGHT / (count + 1)
  return gap * (index + 1)
}

export default function NeuronDiagram({ inputs, weights, total, fired }) {
  const count = inputs.length
  const label = `Neuron with ${count} inputs. Weighted total ${total.toFixed(2)}. ${
    fired ? 'The neuron fired.' : 'The neuron did not fire.'
  }`

  return (
    <svg
      className="diagram"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Connections: thickness = |weight|, blue = positive, red = negative */}
      {inputs.map((x, i) => {
        const y = inputY(i, count)
        const w = weights[i]
        const midX = (INPUT_X + INPUT_R + NEURON_X - NEURON_R) / 2
        const midY = (y + NEURON_Y) / 2
        return (
          <g key={`line-${i}`}>
            <line
              x1={INPUT_X + INPUT_R}
              y1={y}
              x2={NEURON_X - NEURON_R}
              y2={NEURON_Y}
              stroke={w >= 0 ? POSITIVE : NEGATIVE}
              strokeWidth={1 + Math.abs(w) * 9}
              strokeLinecap="round"
              opacity={0.75}
            />
            <text x={midX} y={midY - 8} className="weight-label" textAnchor="middle">
              w{i + 1} = {w.toFixed(2)}
            </text>
          </g>
        )
      })}

      {/* Input nodes: fill darkness shows the input value (0 to 1) */}
      {inputs.map((x, i) => {
        const y = inputY(i, count)
        return (
          <g key={`input-${i}`}>
            <circle
              cx={INPUT_X}
              cy={y}
              r={INPUT_R}
              fill="#0f172a"
              fillOpacity={0.1 + 0.9 * x}
              stroke="#0f172a"
              strokeWidth="2"
            />
            <text x={INPUT_X} y={y + 5} textAnchor="middle" className="node-label"
              style={{ fill: x > 0.5 ? '#fff' : '#0f172a' }}>
              {x.toFixed(2)}
            </text>
            <text x={INPUT_X - INPUT_R - 10} y={y + 5} textAnchor="end" className="input-name">
              x{i + 1}
            </text>
          </g>
        )
      })}

      {/* The neuron */}
      <circle
        cx={NEURON_X}
        cy={NEURON_Y}
        r={NEURON_R}
        fill={fired ? '#facc15' : '#e2e8f0'}
        stroke={fired ? '#a16207' : '#64748b'}
        strokeWidth="4"
        filter={fired ? 'url(#glow)' : undefined}
        className="neuron-body"
      />
      <text x={NEURON_X} y={NEURON_Y - 6} textAnchor="middle" className="sum-symbol">
        Σ
      </text>
      <text x={NEURON_X} y={NEURON_Y + 24} textAnchor="middle" className="node-label">
        {total.toFixed(2)}
      </text>

      {/* Output */}
      <line
        x1={NEURON_X + NEURON_R}
        y1={NEURON_Y}
        x2={NEURON_X + NEURON_R + 70}
        y2={NEURON_Y}
        stroke={fired ? '#a16207' : '#94a3b8'}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <text
        x={NEURON_X + NEURON_R + 35}
        y={NEURON_Y - 14}
        textAnchor="middle"
        className={fired ? 'output-label fired' : 'output-label'}
      >
        {fired ? 'FIRED' : 'quiet'}
      </text>
    </svg>
  )
}
