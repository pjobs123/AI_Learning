import { arrowHead } from '../lib/arrowHead.js'

const W = 720
const H = 340
const R = 38
const POSITIVE = '#2563eb'
const NEGATIVE = '#dc2626'
const PASSED_BACK = '#0f172a'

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
// Three decimals, or three significant digits for numbers under 0.1.
const short = (v) =>
  Math.abs(v) >= 0.1 || v === 0 ? fmt(v, 3) : v.toLocaleString('en-US', { maximumSignificantDigits: 3 })

// A weight: a line from one circle to the next, with an arrow showing which way values flow.
function Connection({ from, to, weight, t, fromR, toR, below }) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  const u = { x: dx / len, y: dy / len }
  const a = { x: from.x + u.x * fromR, y: from.y + u.y * fromR }
  const b = { x: to.x - u.x * toR, y: to.y - u.y * toR }
  const label = along(a, b, t)
  const width = 1 + Math.min(Math.abs(weight), 4) * 2
  const color = weight >= 0 ? POSITIVE : NEGATIVE
  // The tip stops just outside the neuron's outline.
  const head = arrowHead({ x: b.x - u.x * 2, y: b.y - u.y * 2 }, u, 10 + width, 5 + width / 2)
  return (
    <g>
      <g opacity={0.7}>
        <line x1={a.x} y1={a.y} x2={head.base.x} y2={head.base.y} stroke={color} strokeWidth={width} />
        <polygon points={head.points} fill={color} />
      </g>
      {/* Thicker lines push their numbers further out. */}
      <text
        x={label.x}
        y={below ? label.y + 14 + width / 2 : label.y - 4 - width / 2}
        textAnchor="middle"
        className="weight-label halo"
      >
        {fmt(weight, 2)}
      </text>
    </g>
  )
}

// Shown in the backward view: a dashed arrow from the output back to a hidden neuron, on the
// outer side of their line, labeled with what it carries: the output's δ × the weight.
function PassedBack({ hidden, delta, weight }) {
  const dx = OUT.x - hidden.x
  const dy = OUT.y - hidden.y
  const len = Math.hypot(dx, dy)
  const u = { x: dx / len, y: dy / len }
  const top = hidden.y < OUT.y
  const side = top ? -1 : 1
  const beside = (t) => {
    const p = along(hidden, OUT, t)
    return { x: p.x - u.y * side * 30, y: p.y + u.x * side * 30 }
  }
  const start = beside(0.78)
  const end = beside(0.25)
  const head = arrowHead(end, { x: -u.x, y: -u.y }, 12, 6)
  // Above the top arrow, below the bottom one.
  const textX = (start.x + end.x) / 2
  const textY = top ? 46 : 287
  return (
    <g>
      <line
        x1={start.x}
        y1={start.y}
        x2={head.base.x}
        y2={head.base.y}
        stroke={PASSED_BACK}
        strokeWidth="2.5"
        strokeDasharray="7 5"
      />
      <polygon points={head.points} fill={PASSED_BACK} />
      <text x={textX} y={textY} textAnchor="middle" className="weight-label">
        δ passed back
      </text>
      <text x={textX} y={textY + 17} textAnchor="middle" className="passed-label">
        {short(delta)} × {fmt(weight, 2)} = {short(delta * weight)}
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
        {fmt(forward ? value : delta, 3)}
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
      ? `Network with inputs ${x[0]} and ${x[1]}. Hidden 1 outputs ${fmt(one.h1, 3)}, hidden 2 outputs ${fmt(one.h2, 3)}, and the output neuron gives ${fmt(one.o, 3)}. Arrows point from the inputs through the hidden neurons to the output.`
      : `Network with inputs ${x[0]} and ${x[1]}. Error signals: hidden 1 ${fmt(one.delta.h1, 3)}, hidden 2 ${fmt(one.delta.h2, 3)}, output ${fmt(one.delta.out, 3)}. Dashed arrows pass the output's error signal times the weight back: ${short(one.delta.out * net.out.w1)} to hidden 1 and ${short(one.delta.out * net.out.w2)} to hidden 2.`

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {/* The two lines that cross carry their numbers near the far end, so they stay apart. */}
      <Connection from={IN[0]} to={HID[0]} weight={net.h1.w1} t={0.6} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[0]} weight={net.h1.w2} t={0.72} fromR={26} toR={R} />
      <Connection from={IN[0]} to={HID[1]} weight={net.h2.w1} t={0.72} fromR={26} toR={R} />
      <Connection from={IN[1]} to={HID[1]} weight={net.h2.w2} t={0.6} fromR={26} toR={R} />
      {/* These two weights are labeled on the inner side, leaving the outer side for δ. */}
      <Connection from={HID[0]} to={OUT} weight={net.out.w1} t={0.5} fromR={R} toR={R} below />
      <Connection from={HID[1]} to={OUT} weight={net.out.w2} t={0.5} fromR={R} toR={R} />

      {mode === 'backward' && (
        <g>
          <PassedBack hidden={HID[0]} delta={one.delta.out} weight={net.out.w1} />
          <PassedBack hidden={HID[1]} delta={one.delta.out} weight={net.out.w2} />
        </g>
      )}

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
