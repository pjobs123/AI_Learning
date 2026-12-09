const GAP = 82
const BASE = 150
const LEFT = 46

// The words of a sentence in a row, with curved lines from the selected word to each word
// it can see. Thicker, darker lines carry more of its attention.
export default function AttentionArcs({ ws, selected, weights }) {
  const W = LEFT * 2 + GAP * (ws.length - 1)
  const H = BASE + 40
  const x = (i) => LEFT + GAP * i
  const label = `Attention of “${ws[selected]}”: ${weights
    .map((w, j) => `${Math.round(w * 100)}% on “${ws[j]}”`)
    .join(', ')}.`

  return (
    <svg className="diagram attention-arcs" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {weights.map((w, j) => {
        if (j === selected) return null
        const x1 = x(selected)
        const x2 = x(j)
        const height = Math.min(BASE - 22, 26 + Math.abs(x1 - x2) * 0.3)
        return (
          <path
            key={j}
            d={`M ${x1} ${BASE - 22} Q ${(x1 + x2) / 2} ${BASE - 22 - 2 * height} ${x2} ${BASE - 22}`}
            fill="none"
            stroke="#7c3aed"
            strokeWidth={1 + 12 * w}
            strokeLinecap="round"
            opacity={0.2 + 0.8 * w}
          />
        )
      })}

      {ws.map((w, j) => {
        const visible = j <= selected
        const pct = visible ? Math.round(weights[j] * 100) : null
        return (
          <g key={j}>
            {visible && (
              <text x={x(j)} y={BASE - 28} textAnchor="middle" className="arc-pct">
                {pct}%
              </text>
            )}
            <text
              x={x(j)}
              y={BASE}
              textAnchor="middle"
              className={j === selected ? 'arc-word selected' : visible ? 'arc-word' : 'arc-word hidden-word'}
            >
              {w}
            </text>
          </g>
        )
      })}
      <text x={W / 2} y={H - 6} textAnchor="middle" className="weight-label">
        Words after the selected word are grayed out: it cannot see them.
      </text>
    </svg>
  )
}
