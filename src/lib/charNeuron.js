import { BLANK, LETTERS, PIXELS, glyph } from './glyphs.js'

// One neuron with 35 inputs (one per pixel) and a bias.
//   total = sum of (weight * pixel) + bias
//   fires when total >= 0
// Training uses the perceptron rule with a step size of 1, so all numbers stay whole.

export const MAX_PASSES = 200

// A training example is { key, pixels, want } where want is 1 (should fire) or 0.
export function letterExamples(target) {
  return LETTERS.map((l) => ({ key: l, pixels: glyph(l), want: l === target ? 1 : 0 }))
}

// Extra examples that should all stay quiet: a blank grid, then each pixel on its own.
export function extraExamples() {
  const singles = Array.from({ length: PIXELS }, (_, i) => {
    const pixels = Array(PIXELS).fill(0)
    pixels[i] = 1
    return { key: `pixel-${i}`, pixels, want: 0 }
  })
  return [{ key: 'blank', pixels: BLANK, want: 0 }, ...singles]
}

export function trainingSet(target, withExtras) {
  const letters = letterExamples(target)
  return withExtras ? [...letters, ...extraExamples()] : letters
}

export function zeroState() {
  return { w: Array(PIXELS).fill(0), b: 0, passes: 0, mistakes: null }
}

export function total(state, pixels) {
  let sum = state.b
  for (let i = 0; i < PIXELS; i++) sum += state.w[i] * pixels[i]
  return sum
}

export function fires(state, pixels) {
  return total(state, pixels) >= 0
}

// One pass shows the neuron every example once, in order. When it is wrong, each
// weight moves by (error * its pixel) and the bias by the error.
export function trainPass(state, examples) {
  const w = [...state.w]
  let b = state.b
  let mistakes = 0
  for (const { pixels, want } of examples) {
    let sum = b
    for (let i = 0; i < PIXELS; i++) sum += w[i] * pixels[i]
    const error = want - (sum >= 0 ? 1 : 0)
    if (error !== 0) {
      mistakes++
      for (let i = 0; i < PIXELS; i++) w[i] += error * pixels[i]
      b += error
    }
  }
  return { w, b, passes: state.passes + 1, mistakes }
}

export function countRight(state, examples) {
  return examples.filter((e) => (fires(state, e.pixels) ? 1 : 0) === e.want).length
}

export function isLearned(state, examples) {
  return countRight(state, examples) === examples.length
}

// Returns every state along the way so each pass can be undone.
export function trainUntilDone(state, examples) {
  const trail = []
  let s = state
  while (!isLearned(s, examples) && s.passes < MAX_PASSES) {
    trail.push(s)
    s = trainPass(s, examples)
  }
  return { state: s, trail }
}
