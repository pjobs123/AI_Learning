import { predict } from './perceptron.js'

// A tiny network: two inputs -> two hidden neurons -> one output neuron.
// Each neuron has the same form as before: fire if w1 * a + w2 * b + bias >= 0.
// For the output neuron, w1 and w2 multiply the outputs of the two hidden neurons.

export const ZERO_NETWORK = {
  h1: { w1: 0, w2: 0, b: 0 },
  h2: { w1: 0, w2: 0, b: 0 },
  out: { w1: 0, w2: 0, b: 0 },
}

// One set of numbers that makes the network compute XOR:
//   hidden 1 = OR, hidden 2 = NAND, output = AND of the two.
export const XOR_SOLUTION = {
  h1: { w1: 1, w2: 1, b: -0.5 },
  h2: { w1: -1, w2: -1, b: 1.5 },
  out: { w1: 1, w2: 1, b: -1.5 },
}

export const XOR_TARGETS = [0, 1, 1, 0]

export function forward(net, x) {
  const h1 = predict(net.h1, x)
  const h2 = predict(net.h2, x)
  const out = predict(net.out, [h1, h2])
  return { h1, h2, out }
}
