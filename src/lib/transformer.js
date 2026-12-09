import { softmax } from './activations.js'

// --- Why position matters -----------------------------------------------------------
// The last token "." looks back for the animal that did the chasing. Its key numbers
// are [is an animal, near the start]. The second number is the position part, which is
// only there when position vectors are added. These numbers are set by hand.

export const POSITION_SENTENCES = ['the cat chased the dog .', 'the dog chased the cat .']
export const ANIMALS = ['cat', 'dog']

export function whoChased(sentence, withPosition) {
  const ws = sentence.split(' ')
  const last = ws.length - 1
  const query = withPosition ? [3, 3] : [3, 0]
  const keys = ws.map((w, i) => [ANIMALS.includes(w) ? 1 : 0, withPosition ? 1 - i / last : 0])
  const scores = keys.map((k) => (query[0] * k[0] + query[1] * k[1]) / Math.SQRT2)
  const weights = softmax(scores)
  const output = ANIMALS.map((a) => weights.reduce((s, wt, j) => s + (ws[j] === a ? wt : 0), 0))
  return { ws, keys, scores, weights, output }
}

// --- Where the weights are ------------------------------------------------------------
// Counts every number GPT-2 learns, for a given size. The output scores reuse the token
// table, so they add no weights of their own.
export function parameterCount({ vocab, context, d, layers }) {
  const token = vocab * d
  const position = context * d
  const norms = 2 * 2 * d // two layer norms, each with d weights and d biases
  const attention = d * 3 * d + 3 * d + d * d + d // query, key and value tables, then the output table
  const feedForward = d * 4 * d + 4 * d + 4 * d * d + d // d to 4d, then 4d back to d
  const block = norms + attention + feedForward
  const finalNorm = 2 * d
  return {
    token,
    position,
    norms,
    attention,
    feedForward,
    block,
    blocks: layers * block,
    finalNorm,
    total: token + position + layers * block + finalNorm,
  }
}

export const PRESETS = [
  { name: 'The GPT-2 run in these lessons', vocab: 50257, context: 256, d: 768, layers: 12, heads: 12 },
  { name: 'GPT-2 small', vocab: 50257, context: 1024, d: 768, layers: 12, heads: 12 },
  { name: 'GPT-2 medium', vocab: 50257, context: 1024, d: 1024, layers: 24, heads: 16 },
  { name: 'GPT-2 large', vocab: 50257, context: 1024, d: 1280, layers: 36, heads: 20 },
  { name: 'GPT-2 XL', vocab: 50257, context: 1024, d: 1600, layers: 48, heads: 25 },
]
