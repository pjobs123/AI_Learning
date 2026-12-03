// Single list of lessons. The nav bar and home page both read from here,
// so adding a lesson means adding one entry here plus one <Route> in App.jsx.
export const lessons = [
  {
    path: '/neuron',
    title: '1. The Neuron',
    summary:
      'Inputs, weights and a threshold: the smallest building block of a neural network.',
  },
  {
    path: '/activations',
    title: '2. Activation Functions',
    summary:
      'Step, sigmoid, tanh and ReLU: how a neuron turns its weighted total into an output.',
  },
  {
    path: '/by-hand',
    title: '3. Setting Weights by Hand',
    summary:
      'Set the weights and bias yourself to make one neuron compute AND, OR, NOT and NAND, and see why XOR is impossible.',
  },
  {
    path: '/training',
    title: '4. Training a Neuron',
    summary:
      'One neuron learns AND and OR by adjusting its own weights, and fails at XOR.',
  },
  {
    path: '/network',
    title: '5. A Small Network',
    summary:
      'Three neurons in two layers solve XOR, which a single neuron cannot do.',
  },
  {
    path: '/characters',
    title: '6. Recognizing a Character',
    summary:
      'One neuron with 35 inputs learns to pick out a letter drawn on a 5 by 7 grid.',
  },
  {
    path: '/gradient',
    title: '7. Gradient Descent',
    summary:
      'Learning as walking downhill: a loss, its slope, and a learning rate, first with one weight and then with a smooth neuron.',
  },
  {
    path: '/backprop',
    title: '8. Backpropagation',
    summary:
      'Train the XOR network from lesson 5 by passing the blame backward from the output to the hidden neurons.',
  },
  {
    path: '/overfitting',
    title: '9. Overfitting',
    summary:
      'Watch a network fit its training points too closely and get worse on new ones, and try the remedies.',
  },
]
