// Softmax works on a whole list of scores at once and returns probabilities
// that add up to 1. Subtracting the largest score first avoids overflow in
// Math.exp and does not change the result.
export function softmax(scores) {
  const max = Math.max(...scores)
  const exps = scores.map((s) => Math.exp(s - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

export const sigmoid = (x) => 1 / (1 + Math.exp(-x))

// Activation functions: they turn the neuron's weighted total into its output.
export const activations = [
  {
    key: 'step',
    name: 'Step',
    color: '#64748b',
    fn: (x) => (x >= 0 ? 1 : 0),
    formula: 'output = 1 if x ≥ 0, otherwise 0',
    blurb:
      'The neuron from lesson 1: fully off or fully on. Easy to understand, but it is flat everywhere except at the jump, so its slope is 0 almost everywhere. Training methods that follow slopes (gradients) cannot learn from it.',
  },
  {
    key: 'sigmoid',
    name: 'Sigmoid',
    link: 'https://en.wikipedia.org/wiki/Sigmoid_function',
    color: '#2563eb',
    fn: sigmoid,
    formula: 'output = 1 / (1 + e^(−x))',
    blurb:
      'A smooth version of the step. Output slides between 0 and 1, so it can be read as a confidence. It flattens out at both ends, which makes learning slow when the input is far from 0.',
  },
  {
    key: 'tanh',
    name: 'Tanh',
    color: '#9333ea',
    fn: (x) => Math.tanh(x),
    formula: 'output = tanh(x)',
    blurb:
      'Like sigmoid but ranges from −1 to 1 and is centered on 0. Negative totals give negative outputs instead of just "small".',
  },
  {
    key: 'relu',
    name: 'ReLU',
    fullName: 'Rectified Linear Unit',
    link: 'https://en.wikipedia.org/wiki/Rectified_linear_unit',
    color: '#16a34a',
    fn: (x) => Math.max(0, x),
    formula: 'output = max(0, x)',
    blurb:
      'Passes positive totals straight through and blocks negative ones. Very cheap to compute and does not flatten for positive inputs, so it is the default in many deep networks.',
  },
]
