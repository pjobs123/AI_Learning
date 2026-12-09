// Byte-pair encoding (BPE), simplified for teaching: it starts from single characters
// instead of from bytes, and the lesson text is lowercase.

const SEP = '\u0000'

// Split text into chunks roughly the way GPT-2 does. Each word keeps the space in front
// of it, and runs of punctuation are kept separate. Merges never join two chunks, so a
// token never spans the end of one word and the start of the next.
export function chunks(text) {
  return text.match(/ ?[a-z]+| ?[^a-z\s]+|\s+/g) ?? []
}

// The starting tokens: every distinct character in the text, in a fixed order.
export function baseSymbols(text) {
  return [...new Set(text)].sort()
}

// Learn merges from a text. Each merge joins the pair of neighboring tokens that occurs
// most often. Ties go to the pair that comes first alphabetically, so the result is
// always the same. Stops when no pair occurs more than once.
export function learnMerges(text, maxMerges = 400) {
  const counts = new Map()
  for (const c of chunks(text)) counts.set(c, (counts.get(c) || 0) + 1)
  const words = [...counts.entries()].map(([w, n]) => ({ symbols: [...w], n }))
  const merges = []

  while (merges.length < maxMerges) {
    const pairs = new Map()
    for (const { symbols, n } of words) {
      for (let i = 0; i < symbols.length - 1; i++) {
        const key = symbols[i] + SEP + symbols[i + 1]
        pairs.set(key, (pairs.get(key) || 0) + n)
      }
    }
    let best = null
    let bestCount = 1
    for (const [key, n] of pairs) {
      if (n > bestCount || (n === bestCount && best !== null && key < best)) {
        best = key
        bestCount = n
      }
    }
    if (best === null) break

    const [a, b] = best.split(SEP)
    const token = a + b
    merges.push({ a, b, token, count: bestCount })
    for (const w of words) w.symbols = mergePair(w.symbols, a, b)
  }
  return merges
}

function mergePair(symbols, a, b) {
  const out = []
  for (let i = 0; i < symbols.length; i++) {
    if (i < symbols.length - 1 && symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b)
      i++
    } else {
      out.push(symbols[i])
    }
  }
  return out
}

// Split new text into tokens using the first k merges. Inside each chunk, the pair with
// the earliest merge is joined first, again and again, which is how GPT-2 encodes text.
export function encode(text, merges, k) {
  const rank = new Map()
  merges.slice(0, k).forEach((m, i) => rank.set(m.a + SEP + m.b, i))
  const out = []
  for (const chunk of chunks(text)) {
    let s = [...chunk]
    while (s.length > 1) {
      let bestI = -1
      let bestR = Infinity
      for (let i = 0; i < s.length - 1; i++) {
        const r = rank.get(s[i] + SEP + s[i + 1])
        if (r !== undefined && r < bestR) {
          bestR = r
          bestI = i
        }
      }
      if (bestI < 0) break
      s = mergePair(s, s[bestI], s[bestI + 1])
    }
    out.push(...s)
  }
  return out
}

// Token ID for every token: the starting characters first, then each merged token in the
// order it was made. Returns null for a character that was not in the training text.
export function idMap(base, merges) {
  const ids = new Map()
  base.forEach((c, i) => ids.set(c, i))
  merges.forEach((m, i) => {
    if (!ids.has(m.token)) ids.set(m.token, base.length + i)
  })
  return (token) => (ids.has(token) ? ids.get(token) : null)
}
