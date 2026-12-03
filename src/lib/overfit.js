// A small network that fits a curve:  1 input -> H hidden tanh neurons -> 1 output.
//   hidden j:  a_j = tanh(w_j * x + b_j)
//   output:    y   = sum_j v_j * a_j + c
// Loss = average of (y - target)^2. Training is plain gradient descent on all the
// training points at once, the same idea as lesson 7.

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

// Two uniform numbers make one bell-curve number (Box-Muller).
function gaussian(rand) {
  const u = Math.max(rand(), 1e-12)
  const v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export const X_MIN = -1
export const X_MAX = 1
export const NOISE = 0.2
export const N_TRAIN = 10
export const N_TEST = 40

// The hidden pattern the points follow. The network never sees this formula.
export const truth = (x) => Math.sin(3 * x)

export function makeData(seed, opts = {}) {
  const nTrain = opts.nTrain ?? N_TRAIN
  const noise = opts.noise ?? NOISE
  // Training and test points use separate random streams, so the test points stay the
  // same when the number of training points changes.
  const make = (n, rand) => {
    const xs = []
    for (let i = 0; i < n; i++) xs.push(X_MIN + (X_MAX - X_MIN) * rand())
    xs.sort((a, b) => a - b)
    return { x: xs, y: xs.map((x) => truth(x) + noise * gaussian(rand)) }
  }
  return {
    train: make(nTrain, mulberry32(seed * 104729 + 7)),
    test: make(N_TEST, mulberry32(seed * 1299709 + 11)),
  }
}

export function initNet(hidden, seed, scale = 2) {
  const rand = mulberry32(seed * 7919 + 101)
  const u = () => rand() * 2 - 1
  return {
    w: Array.from({ length: hidden }, () => u() * scale),
    b: Array.from({ length: hidden }, () => u()),
    v: Array.from({ length: hidden }, () => u() * 0.5),
    c: 0,
  }
}

export function predict(net, x) {
  let y = net.c
  for (let j = 0; j < net.w.length; j++) y += net.v[j] * Math.tanh(net.w[j] * x + net.b[j])
  return y
}

export function mse(net, data) {
  let sum = 0
  for (let i = 0; i < data.x.length; i++) sum += (predict(net, data.x[i]) - data.y[i]) ** 2
  return sum / data.x.length
}

// Take n gradient descent steps. Returns a new network and leaves the old one alone.
export function train(net, data, lr, n, decay = 0) {
  const H = net.w.length
  const N = data.x.length
  const w = [...net.w]
  const b = [...net.b]
  const v = [...net.v]
  let c = net.c
  const a = new Array(H)
  const dw = new Array(H)
  const db = new Array(H)
  const dv = new Array(H)

  for (let s = 0; s < n; s++) {
    dw.fill(0)
    db.fill(0)
    dv.fill(0)
    let dc = 0
    for (let i = 0; i < N; i++) {
      const x = data.x[i]
      let y = c
      for (let j = 0; j < H; j++) {
        a[j] = Math.tanh(w[j] * x + b[j])
        y += v[j] * a[j]
      }
      const dy = (2 * (y - data.y[i])) / N
      dc += dy
      for (let j = 0; j < H; j++) {
        dv[j] += dy * a[j]
        const dz = dy * v[j] * (1 - a[j] * a[j])
        dw[j] += dz * x
        db[j] += dz
      }
    }
    c -= lr * dc
    for (let j = 0; j < H; j++) {
      w[j] -= lr * (dw[j] + decay * w[j])
      b[j] -= lr * db[j]
      v[j] -= lr * (dv[j] + decay * v[j])
    }
  }
  return { w, b, v, c }
}

// Slopes of the loss, for checking the math against a numerical estimate.
export function gradient(net, data) {
  const H = net.w.length
  const N = data.x.length
  const g = { w: Array(H).fill(0), b: Array(H).fill(0), v: Array(H).fill(0), c: 0 }
  for (let i = 0; i < N; i++) {
    const x = data.x[i]
    const a = net.w.map((wj, j) => Math.tanh(wj * x + net.b[j]))
    const y = net.c + a.reduce((s, aj, j) => s + net.v[j] * aj, 0)
    const dy = (2 * (y - data.y[i])) / N
    g.c += dy
    for (let j = 0; j < H; j++) {
      g.v[j] += dy * a[j]
      const dz = dy * net.v[j] * (1 - a[j] * a[j])
      g.w[j] += dz * x
      g.b[j] += dz
    }
  }
  return g
}


