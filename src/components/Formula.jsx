// Shows a formula written as plain text, turning "^" into a real superscript.
// "e^(−x)" shows e with −x raised (the brackets are dropped), and "e^score" shows
// e with "score" raised.
const POWER = /\^(\([^)]*\)|[^\s/()]+)/g

export default function Formula({ text }) {
  const parts = []
  let last = 0
  for (const match of text.matchAll(POWER)) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    const raised = match[1].startsWith('(') ? match[1].slice(1, -1) : match[1]
    parts.push(<sup key={match.index}>{raised}</sup>)
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}
