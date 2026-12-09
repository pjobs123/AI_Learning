const W = 560
const H = 800
const X = 70
const BW = 330
const CX = X + BW / 2
const SIDE = X + BW + 50

const COLORS = {
  input: '#e0e7ff',
  norm: '#f1f5f9',
  attention: '#ede9fe',
  ff: '#dcfce7',
  output: '#fef3c7',
}

function Box({ y, h = 46, kind, title, sub }) {
  return (
    <g>
      <rect x={X} y={y} width={BW} height={h} rx="8" fill={COLORS[kind]} stroke="#64748b" strokeWidth="1.5" />
      <text x={CX} y={sub ? y + 19 : y + h / 2 + 5} textAnchor="middle" className="block-title">
        {title}
      </text>
      {sub && (
        <text x={CX} y={y + 36} textAnchor="middle" className="block-sub">
          {sub}
        </text>
      )}
    </g>
  )
}

const Arrow = ({ y1, y2 }) => (
  <line x1={CX} y1={y1} x2={CX} y2={y2} stroke="#475569" strokeWidth="2" markerEnd="url(#block-arrow)" />
)

function Add({ y }) {
  return (
    <g>
      <circle cx={CX} cy={y} r="13" fill="#fff" stroke="#475569" strokeWidth="2" />
      <text x={CX} y={y + 6} textAnchor="middle" className="block-plus">
        +
      </text>
    </g>
  )
}

// A residual connection: the vector from above the step goes around it and is added back.
function Skip({ from, to }) {
  return (
    <path
      d={`M ${CX} ${from} H ${SIDE} V ${to} H ${CX + 13}`}
      fill="none"
      stroke="#0891b2"
      strokeWidth="2.5"
      markerEnd="url(#block-arrow-blue)"
    />
  )
}

export default function BlockDiagram() {
  return (
    <svg
      className="diagram block-diagram"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Diagram of GPT-2. Token IDs become vectors, pass through a stack of transformer blocks, and come out as a probability for every possible next token. Each block has a layer norm, attention and an addition, then a layer norm, a feed-forward network and another addition."
    >
      <defs>
        <marker id="block-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
        </marker>
        <marker id="block-arrow-blue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#0891b2" />
        </marker>
      </defs>

      <Box y={10} kind="input" title="Token IDs" sub="lesson 11" />
      <Arrow y1={56} y2={78} />
      <Box y={80} kind="input" title="Token vector + position vector" sub="768 numbers for each token" />
      <Arrow y1={126} y2={176} />

      <rect x={X - 40} y={150} width={W - (X - 40) - 6} height={420} rx="12" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="7 5" />
      <text x={X - 28} y={170} className="block-frame-label">
        One transformer block (GPT-2 small has 12, one after another)
      </text>

      <Skip from={186} to={312} />
      <Box y={196} h={36} kind="norm" title="Layer norm" />
      <Arrow y1={232} y2={244} />
      <Box y={246} kind="attention" title="Attention, 12 heads" sub="tokens look at earlier tokens (lesson 13)" />
      <Arrow y1={292} y2={297} />
      <Add y={312} />

      <Arrow y1={325} y2={366} />
      <Skip from={346} to={498} />
      <Box y={368} h={36} kind="norm" title="Layer norm" />
      <Arrow y1={404} y2={416} />
      <Box y={418} kind="ff" title="Feed-forward: 768 → 3,072 → 768" sub="each token on its own (lessons 5 to 8)" />
      <Arrow y1={464} y2={483} />
      <Add y={498} />
      <text x={SIDE + 6} y={260} className="block-skip-label">
        add the input
      </text>
      <text x={SIDE + 6} y={276} className="block-skip-label">
        back in
      </text>

      <Arrow y1={511} y2={606} />
      <text x={CX + 10} y={545} className="block-sub" textAnchor="start">
        same shape out as in, so
      </text>
      <text x={CX + 10} y={560} className="block-sub" textAnchor="start">
        the next block can follow
      </text>

      <Box y={608} h={36} kind="norm" title="Final layer norm" />
      <Arrow y1={644} y2={664} />
      <Box y={666} kind="output" title="A score for every token" sub="50,257 scores, using the token table again" />
      <Arrow y1={712} y2={732} />
      <Box y={734} kind="output" title="Softmax" sub="a probability for each possible next token (lessons 2, 12)" />
    </svg>
  )
}
