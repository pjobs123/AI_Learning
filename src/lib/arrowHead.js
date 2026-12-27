// An SVG arrowhead with its tip at "tip", pointing along the unit vector u. Returns the
// middle of its base, where the line should stop, and the points for a <polygon>.
export function arrowHead(tip, u, length, half) {
  const base = { x: tip.x - u.x * length, y: tip.y - u.y * length }
  const corners = [
    tip,
    { x: base.x - u.y * half, y: base.y + u.x * half },
    { x: base.x + u.y * half, y: base.y - u.x * half },
  ]
  return { base, points: corners.map((p) => `${p.x},${p.y}`).join(' ') }
}
