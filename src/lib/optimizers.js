// A loss that depends on two weights and is shaped like a long, narrow valley:
// gentle along the valley (w1) and steep across it (w2).
//   loss = ((w1 - 3)^2 + steep * (w2 - 1)^2) / 2
// Its lowest point is at w1 = 3, w2 = 1. "steep" sets how narrow the valley is.

export const LOWEST = { w1: 3, w2: 1 }
export const START = { w1: -4, w2: -1.5 }

export function loss(p, steep) {
  return ((p.w1 - LOWEST.w1) ** 2 + steep * (p.w2 - LOWEST.w2) ** 2) / 2
}

export function slope(p, steep) {
  return { w1: p.w1 - LOWEST.w1, w2: steep * (p.w2 - LOWEST.w2) }
}

export function distance(p) {
  return Math.hypot(p.w1 - LOWEST.w1, p.w2 - LOWEST.w2)
}

// Plain gradient descent: every weight moves by rate x its slope.
export function plainStep(p, rate, steep) {
  const g = slope(p, steep)
  return { w1: p.w1 - rate * g.w1, w2: p.w2 - rate * g.w2 }
}

export const BETA1 = 0.9
export const BETA2 = 0.999
const EPS = 1e-8

export function adamwStart(p) {
  return { p, m: { w1: 0, w2: 0 }, v: { w1: 0, w2: 0 }, t: 0, last: null }
}

// One AdamW step, in the same order as PyTorch's torch.optim.AdamW:
//   1. shrink each weight a little (weight decay)
//   2. update the running average of the slope (m) and of the squared slope (v)
//   3. correct both averages for having started at zero
//   4. move each weight by rate x average slope / typical slope size
export function adamwStep(s, rate, decay, steep) {
  const g = slope(s.p, steep)
  const t = s.t + 1
  const next = { p: {}, m: {}, v: {}, t, last: { g, avg: {}, size: {}, step: {} } }
  for (const k of ['w1', 'w2']) {
    const shrunk = s.p[k] * (1 - rate * decay)
    const m = BETA1 * s.m[k] + (1 - BETA1) * g[k]
    const v = BETA2 * s.v[k] + (1 - BETA2) * g[k] * g[k]
    const avg = m / (1 - BETA1 ** t)
    const size = Math.sqrt(v / (1 - BETA2 ** t))
    const step = (rate * avg) / (size + EPS)
    next.p[k] = shrunk - step
    next.m[k] = m
    next.v[k] = v
    next.last.avg[k] = avg
    next.last.size[k] = size
    next.last.step[k] = step
  }
  return next
}
