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

const along = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const fmt = (v, d) => (Math.abs(v) < 5 * 10 ** (-d - 1) ? 0 : v).toFixed(d)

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
        strokeWidth={1 + Math.min(Math.abs(weight), 4) * 2}
        strokeLinecap="round"
        opacity={0.7}
      />
      <text x={label.x} y={label.y - 5} textAnchor="middle" className="weight-label halo">
        {fmt(weight, 2)}
      </text>
    </g>
  )
}

// One neuron. In forward mode it shows its output, and the yellow gets brighter as the
// output gets closer to 1. In backward mode it shows its error signal δ (the slope of the loss
// with respect to its total): red means its total should go down, blue means up.
function Neuron({ pos, name, mode, value, delta, maxDelta, bias }) {
  const forward = mode === 'forward'
  const strength = Math.min(1, Math.abs(delta) / maxDelta)
  const backFill = delta >= 0 ? '220, 38, 38' : '37, 99, 235'
  return (
    <g>
      <text x={pos.x} y={pos.y - R - 8} textAnchor="middle" className="node-label">
        {name}
      </text>
      <circle cx={pos.x} cy={pos.y} r={R} fill="#e2e8f0" stroke="#64748b" strokeWidth="3.5" />
      {forward ? (
        <circle cx={pos.x} cy={pos.y} r={R} fill="#facc15" opacity={value} stroke="#a16207" strokeWidth="3.5" />
      ) : (
        <circle
          cx={pos.x}
          cy={pos.y}
          r={R}
          fill={`rgba(${backFill}, ${0.15 + 0.85 * strength})`}
          stroke="#64748b"
          strokeWidth="3.5"
        />
      )}
      <text
        x={pos.x}
        y={pos.y + 7}
        textAnchor="middle"
        className="node-label"
        style={{ fontSize: 20, fill: !forward && strength > 0.6 ? '#fff' : '#0f172a' }}
      >
        {forward ? fmt(value, 2) : fmt(delta, 3)}
      </text>
      <text x={pos.x} y={pos.y + R + 18} textAnchor="middle" className="weight-label">
        bias {fmt(bias, 2)}
      </text>
    </g>
  )
}

export default function BackpropDiagram({ net, x, one, mode }) {
  const maxDelta = Math.max(1e-9, Math.abs(one.delta.h1), Math.abs(one.delta.h2), Math.abs(one.delta.out))
  const label =
    mode === 'forward'
      ? `Network with inputs ${x[0]} and ${x[1]}. Hidden 1 outputs ${fmt(one.h1, 2)}, hidden 2 outputs ${fmt(one.h2, 2)}, and the output neuron gives ${fmt(one.o, 2)}.`
      : `Network with inputs ${x[0]} and ${x[1]}. Error signals: hidden 1 ${fmt(one.delta.h1, 3)}, hidden 2 ${fmt(one.delta.h2, 3)}, output ${fmt(one.delta.out, 3)}.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <Connection from={IN[0]} to={HID[0]} weight={net.h1.w1} t={0.6} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[0]} weight={net.h1.w2} t={0.45} fromR={26} toR={R} />
      <Connection from={IN[0]} to={HID[1]} weight={net.h2.w1} t={0.45} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[1]} weight={net.h2.w2} t={0.6} fromR={26} toR={R} />
      <Connection from={HID[0]} to={OUT} weight={net.out.w1} t={0.5} fromR={R} toR={R} />
      <Connection from={HID[1]} to={OUT} weight={net.out.w2} t={0.5} fromR={R} toR={R} />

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

      <Neuron pos={HID[0]} name="Hidden 1" mode={mode} value={one.h1} delta={one.delta.h1} maxDelta={maxDelta} bias={net.h1.b} />
      <Neuron pos={HID[1]} name="Hidden 2" mode={mode} value={one.h2} delta={one.delta.h2} maxDelta={maxDelta} bias={net.h2.b} />
      <Neuron pos={OUT} name="Output" mode={mode} value={one.o} delta={one.delta.out} maxDelta={maxDelta} bias={net.out.b} />

      <text x={W - 10} y={H - 12} textAnchor="end" className="weight-label">
        {mode === 'forward'
          ? 'number in each neuron = its output (brighter yellow = closer to 1)'
          : 'number in each neuron = its error signal δ (red: total should go down, blue: up)'}
      </text>
    </svg>
  )
}
