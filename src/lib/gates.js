// Logic gates for the "Setting Weights by Hand" lesson. Targets are listed in the
// same order as EXAMPLES in perceptron.js: (0,0), (0,1), (1,0), (1,1).
// "solution" is one set of numbers that works with the rule "fire if total >= 0",
// or null when no single neuron can do it.
export const GATES = [
  {
    key: 'and',
    name: 'AND',
    targets: [0, 0, 0, 1],
    blurb: 'fires only when both inputs are 1',
    solution: { w1: 0.5, w2: 0.5, b: -1 },
  },
  {
    key: 'or',
    name: 'OR',
    targets: [0, 1, 1, 1],
    blurb: 'fires when at least one input is 1',
    solution: { w1: 0.5, w2: 0.5, b: -0.5 },
  },
  {
    key: 'not',
    name: 'NOT x1',
    targets: [1, 1, 0, 0],
    blurb: 'fires when x1 is 0, and ignores x2',
    solution: { w1: -1, w2: 0, b: 0.5 },
  },
  {
    key: 'nand',
    name: 'NAND',
    targets: [1, 1, 1, 0],
    blurb: 'fires unless both inputs are 1',
    solution: { w1: -1, w2: -1, b: 1.5 },
  },
  {
    key: 'xor',
    name: 'XOR',
    targets: [0, 1, 1, 0],
    blurb: 'fires when exactly one input is 1',
    solution: null,
  },
]
