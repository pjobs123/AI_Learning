import { EXAMPLES } from './perceptron.js'
import { sigmoid } from './activations.js'

// The network of lesson 5, but with sigmoid neurons so it has slopes to follow:
//   inputs x1, x2  ->  hidden 1, hidden 2  ->  output
// A network is { h1, h2, out }, each { w1, w2, b }. For "out", w1 and w2 multiply the
// outputs of hidden 1 and hidden 2.

export const XOR_TARGETS = [0, 1, 1, 0]
export const NEURON_KEYS = ['h1', 'h2', 'out']

// A small seeded random number generator, so a given seed always gives the same start.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomNet(seed, spread = 1) {
  const rand = mulberry32(seed * 7919 + 13)
  const r = () => Math.round((rand() * 2 - 1) * spread * 100) / 100
  const neuron = () => ({ w1: r(), w2: r(), b: r() })
  return { h1: neuron(), h2: neuron(), out: neuron() }
}

// Run one input through the network, keeping every intermediate value.
export function forward(net, x) {
  const zh1 = net.h1.w1 * x[0] + net.h1.w2 * x[1] + net.h1.b
  const zh2 = net.h2.w1 * x[0] + net.h2.w2 * x[1] + net.h2.b
  const h1 = sigmoid(zh1)
  const h2 = sigmoid(zh2)
  const zo = net.out.w1 * h1 + net.out.w2 * h2 + net.out.b
  return { h1, h2, o: sigmoid(zo), total: { h1: zh1, h2: zh2, out: zo } }
}

// The backward pass for one example. The "error signal" (delta) is the slope of the loss with
// respect to a neuron's total, found by starting at the output and passing it back.
export function backward(net, x, target) {
  const { h1, h2, o, total } = forward(net, x)
  const miss = o - target
  const loss = miss * miss

  // Output neuron: loss -> output -> total
  const dOut = 2 * miss * o * (1 - o)
  // Hidden neurons: the output's error signal, passed back through the connecting weight,
  // then through that neuron's own sigmoid.
  const dH1 = dOut * net.out.w1 * h1 * (1 - h1)
  const dH2 = dOut * net.out.w2 * h2 * (1 - h2)

  return {
    h1,
    h2,
    o,
    total,
    loss,
    delta: { out: dOut, h1: dH1, h2: dH2 },
    grad: {
      out: { w1: dOut * h1, w2: dOut * h2, b: dOut },
      h1: { w1: dH1 * x[0], w2: dH1 * x[1], b: dH1 },
      h2: { w1: dH2 * x[0], w2: dH2 * x[1], b: dH2 },
    },
  }
}

const zeroGrad = () => ({
  h1: { w1: 0, w2: 0, b: 0 },
  h2: { w1: 0, w2: 0, b: 0 },
  out: { w1: 0, w2: 0, b: 0 },
})

// Average loss and slopes over all four examples.
export function lossAndGradient(net, targets = XOR_TARGETS) {
  const n = EXAMPLES.length
  const grad = zeroGrad()
  let loss = 0
  EXAMPLES.forEach((x, i) => {
    const r = backward(net, x, targets[i])
    loss += r.loss / n
    for (const k of NEURON_KEYS) {
      for (const f of ['w1', 'w2', 'b']) grad[k][f] += r.grad[k][f] / n
    }
  })
  return { loss, grad }
}

export function trainStep(net, lr, targets = XOR_TARGETS) {
  const { grad } = lossAndGradient(net, targets)
  const next = {}
  for (const k of NEURON_KEYS) {
    next[k] = {
      w1: net[k].w1 - lr * grad[k].w1,
      w2: net[k].w2 - lr * grad[k].w2,
      b: net[k].b - lr * grad[k].b,
    }
  }
  return next
}

export function roundedRight(net, targets = XOR_TARGETS) {
  return EXAMPLES.filter((x, i) => (forward(net, x).o >= 0.5 ? 1 : 0) === targets[i]).length
}
