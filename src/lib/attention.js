import { softmax } from './activations.js'

// Attention with query, key and value vectors set by hand for teaching. In a real model
// they are made from each token's vector by three tables of learned weights.

// What a key offers and what a query looks for.
export const KEY_FEATURES = ['noun', 'animal', 'thing']
// What a value passes on.
export const VALUE_FEATURES = ['animal', 'thing']

const QUERIES = {
  it: [4, 0, 0], // looks for any noun
  fast: [2, 4, 0], // looks for an animal
  barked: [2, 4, 0],
  round: [2, 0, 4], // looks for a thing
  chased: [3, 0, 0], // looks back for the noun doing the action
  hit: [3, 0, 0],
}
const KEYS = { dog: [1, 1, 0], ball: [1, 0, 1] }
const VALUES = { dog: [1, 0], ball: [0, 1] }

export const SENTENCES = [
  'the dog chased the ball because it was fast',
  'the dog chased the ball because it was round',
  'the ball hit the dog and it barked',
]

export const words = (sentence) => sentence.split(' ')
export const query = (w) => QUERIES[w] ?? [0, 0, 0]
export const key = (w) => KEYS[w] ?? [0, 0, 0]
export const value = (w) => VALUES[w] ?? [0, 0]

export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)

// Attention for the word at position i. It can see itself and every earlier word, but no
// later ones.
export function attend(ws, i) {
  const q = query(ws[i])
  const scale = Math.sqrt(q.length)
  const scores = ws.slice(0, i + 1).map((w) => dot(q, key(w)) / scale)
  const weights = softmax(scores)
  const output = VALUE_FEATURES.map((_, f) =>
    weights.reduce((s, wt, j) => s + wt * value(ws[j])[f], 0),
  )
  return { scores, weights, output }
}
