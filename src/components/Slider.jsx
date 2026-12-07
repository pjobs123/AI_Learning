import { useId } from 'react'

export default function Slider({ label, value, min, max, step, onChange, color, digits = 2 }) {
  const id = useId()
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={color ? { accentColor: color } : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output htmlFor={id}>{value.toFixed(digits)}</output>
    </div>
  )
}
