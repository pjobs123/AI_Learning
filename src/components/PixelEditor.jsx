import { COLS } from '../lib/glyphs.js'

// A clickable 5 by 7 grid. Each pixel is a real button so it works with the
// keyboard and screen readers.
export default function PixelEditor({ pixels, onToggle }) {
  return (
    <div className="pixel-grid" role="group" aria-label="Pixel grid, 5 columns by 7 rows">
      {pixels.map((on, i) => {
        const row = Math.floor(i / COLS) + 1
        const col = (i % COLS) + 1
        return (
          <button
            key={i}
            type="button"
            className={on ? 'pixel-btn on' : 'pixel-btn'}
            aria-pressed={on === 1}
            aria-label={`Row ${row}, column ${col}, ${on ? 'on' : 'off'}`}
            onClick={() => onToggle(i)}
          />
        )
      })}
    </div>
  )
}
