// A single neuron with two inputs that learns with the perceptron rule.
//   total  = w1 * x1 + w2 * x2 + b
//   output = 1 if total >= 0, otherwise 0
// (The bias b is the threshold from lesson 1 with its sign flipped.)

export const EXAMPLES = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
]

export const TASKS = [
  { key: 'and', name: 'AND', targets: [0, 0, 0, 1], blurb: 'fires only when both inputs are 1' },
  { key: 'or', name: 'OR', targets: [0, 1, 1, 1], blurb: 'fires when at least one input is 1' },
  { key: 'xor', name: 'XOR', targets: [0, 1, 1, 0], blurb: 'fires when exactly one input is 1' },
]

// Round away floating point noise so a total that should be exactly 0 is 0.
const round = (v) => Math.round(v * 1e9) / 1e9

export function total(w, x) {
  return round(w.w1 * x[0] + w.w2 * x[1] + w.b)
}

export function predict(w, x) {
  return total(w, x) >= 0 ? 1 : 0
}

// Size of each nudge. Starting from all zeros it would only scale the final
// numbers, so it is fixed and the start position is what the user varies.
export const LEARNING_RATE = 0.25

export function randomWeights() {
  const r = () => round(Math.round((Math.random() * 2 - 1) * 100) / 100)
  return { w1: r(), w2: r(), b: r() }
}

export function initialState(w = { w1: 0, w2: 0, b: 0 }) {
  return { w, steps: 0, last: null }
}

// Look at one example (they are visited in order, around and around). If the
// neuron is wrong, move each weight by learning rate * error * its input.
export function trainStep(state, targets, lr) {
  const index = state.steps % EXAMPLES.length
  const x = EXAMPLES[index]
  const target = targets[index]
  const z = total(state.w, x)
  const output = z >= 0 ? 1 : 0
  const error = target - output
  const w = {
    w1: round(state.w.w1 + lr * error * x[0]),
    w2: round(state.w.w2 + lr * error * x[1]),
    b: round(state.w.b + lr * error),
  }
  return {
    w,
    steps: state.steps + 1,
    last: { index, x, target, z, output, error, before: state.w, after: w },
  }
}

export function trainPass(state, targets, lr) {
  let s = state
  for (let i = 0; i < EXAMPLES.length; i++) s = trainStep(s, targets, lr)
  return s
}

export function countCorrect(w, targets) {
  return EXAMPLES.filter((x, i) => predict(w, x) === targets[i]).length
}

export function isLearned(w, targets) {
  return countCorrect(w, targets) === EXAMPLES.length
}

export const MAX_PASSES = 200

// Keep training until all four examples are right, or give up after MAX_PASSES.
export function trainUntilDone(state, targets, lr) {
  let s = state
  let remaining = MAX_PASSES * EXAMPLES.length
  while (!isLearned(s.w, targets) && remaining-- > 0) {
    s = trainStep(s, targets, lr)
  }
  return s
}
