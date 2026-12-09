import { CHAPTER } from './corpus.js'

// A counting model of text: it predicts the next character from the previous n
// characters, using how often each character followed them in the training text.

// The first 90% of the chapter is for counting, and the rest is new text for testing.
const CUT = CHAPTER.indexOf(' ', Math.floor(CHAPTER.length * 0.9))
export const TRAIN = CHAPTER.slice(0, CUT)
export const TEST = CHAPTER.slice(CUT)

export const ALPHABET = [...new Set(CHAPTER)].sort()
export const MAX_CONTEXT = 4

// Every character gets a small extra count, so nothing is ever given a probability of
// exactly 0. Without it, one surprise in the new text would make the loss infinite.
export const SMOOTHING = 0.01

export function buildModel(text, n) {
  const counts = new Map()
  for (let i = n; i < text.length; i++) {
    const ctx = text.slice(i - n, i)
    let row = counts.get(ctx)
    if (!row) {
      row = new Map()
      counts.set(ctx, row)
    }
    const c = text[i]
    row.set(c, (row.get(c) || 0) + 1)
  }
  return { n, counts }
}

// The probability of every character coming next after the context.
export function nextProbs(model, context) {
  // The last n characters, padded with spaces if the text is shorter than that.
  const ctx = model.n === 0 ? '' : (' '.repeat(model.n) + context).slice(-model.n)
  const row = model.counts.get(ctx)
  let total = 0
  if (row) for (const v of row.values()) total += v
  const V = ALPHABET.length
  const probs = ALPHABET.map((c) => ((row?.get(c) || 0) + SMOOTHING) / (total + SMOOTHING * V))
  return { ctx, seen: total, probs }
}

// Cross-entropy: the average of -ln(probability given to the character that really came
// next). Positions start at MAX_CONTEXT so every context length is scored on the same
// characters.
export function crossEntropy(model, text) {
  let sum = 0
  let count = 0
  for (let i = MAX_CONTEXT; i < text.length; i++) {
    const { probs } = nextProbs(model, text.slice(0, i))
    sum += -Math.log(probs[ALPHABET.indexOf(text[i])])
    count++
  }
  return sum / count
}

// The probability the model gave each character of the new text, read in order.
export function surprises(model) {
  const full = TRAIN + TEST
  const out = []
  for (let i = TRAIN.length; i < full.length; i++) {
    const { probs } = nextProbs(model, full.slice(0, i))
    out.push({ char: full[i], p: probs[ALPHABET.indexOf(full[i])] })
  }
  return out
}

// Temperature reshapes the probabilities before a character is picked: below 1 the
// likely characters become even more likely, above 1 the choice gets more even. At 0
// the most likely character is always picked.
export function applyTemperature(probs, t) {
  if (t === 0) {
    const best = probs.indexOf(Math.max(...probs))
    return probs.map((_, i) => (i === best ? 1 : 0))
  }
  const w = probs.map((p) => p ** (1 / t))
  const sum = w.reduce((a, b) => a + b, 0)
  return w.map((x) => x / sum)
}

export function generate(model, prompt, length, t, random = Math.random) {
  let text = prompt
  for (let i = 0; i < length; i++) {
    const p = applyTemperature(nextProbs(model, text).probs, t)
    let r = random()
    let k = 0
    while (k < p.length - 1 && r >= p[k]) {
      r -= p[k]
      k++
    }
    text += ALPHABET[k]
  }
  return text.slice(prompt.length)
}
