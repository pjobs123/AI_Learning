import { COLS, ROWS } from '../lib/glyphs.js'

// A small read-only picture of a 5 by 7 character.
export default function GlyphView({ pixels, background = '#ffffff' }) {
  return (
    <svg
      className="glyph"
      viewBox={`-0.4 -0.4 ${COLS + 0.8} ${ROWS + 0.8}`}
      aria-hidden="true"
      style={{ background }}
    >
      {pixels.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % COLS}
            y={Math.floor(i / COLS)}
            width="0.9"
            height="0.9"
            fill="#0f172a"
          />
        ) : null,
      )}
    </svg>
  )
}
