import { useState } from 'react'

// A number box that can be cleared and retyped. While it is being edited, its text is
// kept exactly as typed, and onChange is called only with a whole number between min
// and max. Leaving the box shows the current value again.
export default function NumberBox({ value, min, max, onChange, ...rest }) {
  const [draft, setDraft] = useState(null)
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={draft ?? value}
      onChange={(e) => {
        const text = e.target.value
        setDraft(text)
        const v = Number(text)
        if (text !== '' && Number.isInteger(v) && v >= min && v <= max && v !== value) onChange(v)
      }}
      onBlur={() => setDraft(null)}
      {...rest}
    />
  )
}
