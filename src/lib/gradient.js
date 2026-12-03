import { EXAMPLES } from './perceptron.js'

// ---------------------------------------------------------------------------
// Part 1: one weight. The neuron outputs w * x and should learn y = 2x.
// Loss = average of (w*x - y)^2, which is a bowl-shaped curve in w.
// ---------------------------------------------------------------------------
export const DATA_X = [1, 2]
export const DATA_Y = [2, 4]
export const BEST_W = 2

export function loss1(w) {
  let sum = 0
  for (let i = 0; i < DATA_X.length; i++) sum += (w * DATA_X[i] - DATA_Y[i]) ** 2
  return sum / DATA_X.length
}

// d(loss)/dw = average of 2 * x * (w*x - y)
export function slope1(w) {
  let sum = 0
  for (let i = 0; i < DATA_X.length; i++) sum += 2 * DATA_X[i] * (w * DATA_X[i] - DATA_Y[i])
  return sum / DATA_X.length
}

export function step1(w, lr) {
  return w - lr * slope1(w)
}

// ---------------------------------------------------------------------------
// Part 2: a neuron with a smooth (sigmoid) output learning a logic rule.
//   out  = sigmoid(w1 * x1 + w2 * x2 + b)
//   loss = average of (out - target)^2 over the four examples
// ---------------------------------------------------------------------------
export const sigmoid = (z) => 1 / (1 + Math.exp(-z))

export const START = { w1: 0, w2: 0, b: 0 }

export function output(p, x) {
  return sigmoid(p.w1 * x[0] + p.w2 * x[1] + p.b)
}

export function lossAndGradient(p, targets) {
  const n = EXAMPLES.length
  let loss = 0
  const g = { w1: 0, w2: 0, b: 0 }
  EXAMPLES.forEach((x, i) => {
    const o = output(p, x)
    const miss = o - targets[i]
    loss += miss * miss
    // Chain rule: loss -> output -> total, where d(sigmoid)/dz = o * (1 - o)
    const dz = (2 * miss * o * (1 - o)) / n
    g.w1 += dz * x[0]
    g.w2 += dz * x[1]
    g.b += dz
  })
  return { loss: loss / n, g }
}

export function gdStep(p, targets, lr) {
  const { g } = lossAndGradient(p, targets)
  return { w1: p.w1 - lr * g.w1, w2: p.w2 - lr * g.w2, b: p.b - lr * g.b }
}
