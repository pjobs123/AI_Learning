/**
 * A simple threshold neuron.
 *   total = sum of (input * weight)
 *   fires when total >= threshold
 */
export function computeNeuron(inputs, weights, threshold) {
  const products = inputs.map((x, i) => x * weights[i])
  // Round away floating point noise so values like 0.1 + 0.2 compare cleanly.
  const total = Math.round(products.reduce((a, b) => a + b, 0) * 1e4) / 1e4
  return { products, total, fired: total >= threshold }
}
