const W = 720
const H = 340
const R = 38
const POSITIVE = '#2563eb'
const NEGATIVE = '#dc2626'

const IN = [
  { x: 70, y: 100 },
  { x: 70, y: 240 },
]
const HID = [
  { x: 340, y: 80 },
  { x: 340, y: 260 },
]
const OUT = { x: 620, y: 170 }

// Point a fraction t of the way from a to b.
const along = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

function Connection({ from, to, weight, t, fromR, toR }) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  const a = { x: from.x + (dx / len) * fromR, y: from.y + (dy / len) * fromR }
  const b = { x: to.x - (dx / len) * toR, y: to.y - (dy / len) * toR }
  const label = along(a, b, t)
  return (
    <g>
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={weight >= 0 ? POSITIVE : NEGATIVE}
        strokeWidth={1 + Math.min(Math.abs(weight), 2) * 3.5}
        strokeLinecap="round"
        opacity={0.7}
      />
      <text x={label.x} y={label.y - 5} textAnchor="middle" className="weight-label halo">
        {weight.toFixed(2)}
      </text>
    </g>
  )
}

function Neuron({ pos, name, value, bias }) {
  const fired = value === 1
  return (
    <g>
      <text x={pos.x} y={pos.y - R - 8} textAnchor="middle" className="node-label">
        {name}
      </text>
      <circle
        cx={pos.x}
        cy={pos.y}
        r={R}
        fill={fired ? '#facc15' : '#e2e8f0'}
        stroke={fired ? '#a16207' : '#64748b'}
        strokeWidth="3.5"
      />
      <text x={pos.x} y={pos.y + 9} textAnchor="middle" className="sum-symbol" style={{ fontSize: 28 }}>
        {value}
      </text>
      <text x={pos.x} y={pos.y + R + 18} textAnchor="middle" className="weight-label">
        bias {bias.toFixed(2)}
      </text>
    </g>
  )
}

export default function NetworkDiagram({ net, x, result }) {
  const label = `Network with inputs ${x[0]} and ${x[1]}. Hidden neuron 1 gives ${result.h1}, hidden neuron 2 gives ${result.h2}, and the output neuron gives ${result.out}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {/* Input -> hidden connections */}
      <Connection from={IN[0]} to={HID[0]} weight={net.h1.w1} t={0.6} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[0]} weight={net.h1.w2} t={0.45} fromR={26} toR={R} />
      <Connection from={IN[0]} to={HID[1]} weight={net.h2.w1} t={0.45} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[1]} weight={net.h2.w2} t={0.6} fromR={26} toR={R} />

      {/* Hidden -> output connections */}
      <Connection from={HID[0]} to={OUT} weight={net.out.w1} t={0.5} fromR={R} toR={R} />
      <Connection from={HID[1]} to={OUT} weight={net.out.w2} t={0.5} fromR={R} toR={R} />

      {/* Inputs */}
      {IN.map((p, i) => (
        <g key={i}>
          <circle
            cx={p.x}
            cy={p.y}
            r="26"
            fill="#0f172a"
            fillOpacity={x[i] === 1 ? 1 : 0.1}
            stroke="#0f172a"
            strokeWidth="2"
          />
          <text
            x={p.x}
            y={p.y + 6}
            textAnchor="middle"
            className="node-label"
            style={{ fill: x[i] === 1 ? '#fff' : '#0f172a' }}
          >
            {x[i]}
          </text>
          <text x={p.x - 36} y={p.y + 5} textAnchor="end" className="input-name">
            x{i + 1}
          </text>
        </g>
      ))}

      <Neuron pos={HID[0]} name="Hidden 1" value={result.h1} bias={net.h1.b} />
      <Neuron pos={HID[1]} name="Hidden 2" value={result.h2} bias={net.h2.b} />
      <Neuron pos={OUT} name="Output" value={result.out} bias={net.out.b} />

      <text x={W - 10} y={H - 12} textAnchor="end" className="weight-label">
        yellow = fires (1), gray = quiet (0)
      </text>
    </svg>
  )
}
