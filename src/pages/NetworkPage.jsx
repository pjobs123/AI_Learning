import { useState } from 'react'
import NetworkDiagram from '../components/NetworkDiagram.jsx'
import Slider from '../components/Slider.jsx'
import { EXAMPLES } from '../lib/perceptron.js'
import { XOR_SOLUTION, XOR_TARGETS, ZERO_NETWORK, forward } from '../lib/network.js'

const NEURONS = [
  { key: 'h1', title: 'Hidden neuron 1', a: 'Weight x1', b: 'Weight x2' },
  { key: 'h2', title: 'Hidden neuron 2', a: 'Weight x1', b: 'Weight x2' },
  { key: 'out', title: 'Output neuron', a: 'Weight hid. 1', b: 'Weight hid. 2' },
]

const signColor = (v) => (v >= 0 ? '#2563eb' : '#dc2626')

export default function NetworkPage() {
  const [net, setNet] = useState(ZERO_NETWORK)
  const [x, setX] = useState([1, 0])

  const result = forward(net, x)
  const rows = EXAMPLES.map((ex, i) => ({ ex, r: forward(net, ex), target: XOR_TARGETS[i] }))
  const correct = rows.filter((row) => row.r.out === row.target).length
  const solved = correct === rows.length

  function setNumber(neuron, field, value) {
    setNet({ ...net, [neuron]: { ...net[neuron], [field]: value } })
  }

  return (
    <article>
      <h1>A Small Network</h1>
      <p className="intro">
        In the last two lessons one neuron could not do XOR, which means fire when exactly
        one input is 1. The fix is to use more than one neuron. Here two{' '}
        <strong>hidden</strong> neurons each look at the inputs, and a third{' '}
        <strong>output</strong> neuron looks at what the hidden neurons say. Neurons
        arranged in layers like this are what we call a neural network.
      </p>
      <p className="intro">
        Every neuron follows the rule from before: it adds up its weighted inputs plus its
        bias and fires if the total is 0 or more. The output neuron's inputs are the
        answers of the two hidden neurons. There are nine numbers to set, three for each
        neuron.
      </p>

      <div className="neuron-layout">
        <section aria-label="Network" className="panel">
          <NetworkDiagram net={net} x={x} result={result} />

          <fieldset className="inputs-row">
            <legend>Inputs to the network</legend>
            {[0, 1].map((i) => (
              <label key={i} className="radio">
                <input
                  type="checkbox"
                  checked={x[i] === 1}
                  onChange={(e) => setX(x.map((v, j) => (j === i ? (e.target.checked ? 1 : 0) : v)))}
                />
                x{i + 1} = {x[i]}
              </label>
            ))}
          </fieldset>

          <div className={solved ? 'status fired' : 'status'} role="status" aria-live="polite">
            {solved ? 'Solved XOR! All four examples are right.' : `${correct} of 4 examples right.`}
          </div>

          <table className="readout">
            <caption>XOR truth table</caption>
            <thead>
              <tr>
                <th scope="col">x1</th>
                <th scope="col">x2</th>
                <th scope="col">Hidden 1</th>
                <th scope="col">Hidden 2</th>
                <th scope="col">Output</th>
                <th scope="col">Should be</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ ex, r, target }, i) => {
                const ok = r.out === target
                const current = ex[0] === x[0] && ex[1] === x[1]
                return (
                  <tr key={i} className={current ? 'next-row' : undefined}>
                    <td>{ex[0]}</td>
                    <td>{ex[1]}</td>
                    <td>{r.h1}</td>
                    <td>{r.h2}</td>
                    <td>{r.out}</td>
                    <td>{target}</td>
                    <td className={ok ? 'right' : 'wrong'}>{ok ? '✓ right' : '✗ wrong'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="caption">The highlighted row is the input currently set above the table.</p>
        </section>

        <section aria-label="Controls" className="panel controls">
          {NEURONS.map((n) => (
            <fieldset key={n.key}>
              <legend>{n.title}</legend>
              <Slider
                label={n.a}
                value={net[n.key].w1}
                min={-2}
                max={2}
                step={0.05}
                color={signColor(net[n.key].w1)}
                onChange={(v) => setNumber(n.key, 'w1', v)}
              />
              <Slider
                label={n.b}
                value={net[n.key].w2}
                min={-2}
                max={2}
                step={0.05}
                color={signColor(net[n.key].w2)}
                onChange={(v) => setNumber(n.key, 'w2', v)}
              />
              <Slider
                label="Bias"
                value={net[n.key].b}
                min={-2}
                max={2}
                step={0.05}
                color="#a16207"
                onChange={(v) => setNumber(n.key, 'b', v)}
              />
            </fieldset>
          ))}
          <div className="button-row">
            <button type="button" onClick={() => setNet(ZERO_NETWORK)}>
              Reset to zeros
            </button>
            <button type="button" onClick={() => setNet(XOR_SOLUTION)}>
              Show a solution
            </button>
          </div>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Press “Show a solution”, then switch the inputs on and off. The network says 1
            when exactly one input is on, and 0 when both or neither are.
          </li>
          <li>
            Watch the two hidden neurons. Hidden 1 fires when at least one input is on (OR).
            Hidden 2 fires unless both are on (NAND). The output neuron fires only when
            both of them fire (AND), and that combination is exactly XOR.
          </li>
          <li>
            With the solution loaded, change one weight at a time and see which examples
            break. Which numbers are the most important?
          </li>
          <li>
            Reset to zeros and try to find a solution yourself. Use lesson 3 to remember
            how to make an OR and a NAND, then set the output neuron to AND.
          </li>
        </ul>

        <h2>Why does the hidden layer help?</h2>
        <p>
          A single neuron can only draw one straight line through the inputs. Each hidden
          neuron draws its own line, and the output neuron combines the two answers. In
          XOR, the OR line and the NAND line together cut out exactly the band between
          them, which is where the two inputs differ. Layers let a network build shapes
          that a single line cannot.
        </p>

        <h2>What comes next</h2>
        <p>
          Nine numbers were already hard to find by hand, and real networks have millions.
          They are usually found by training: measure the error and nudge the weights.
          Neurons that use step outputs cannot be trained this way in complex networks,
          because a step is flat everywhere except at the jump, so it has no slope to follow.
          In order for a large network to be trained, its neurons must use activation
          functions that have a usable slope, such as sigmoid, tanh or ReLU from lesson 2.
          That way, you can measure the error and nudge the weights, including the weights
          in the hidden layers.
        </p>
        <p>
          Training is not the only way to change weights. After a network has been trained
          by repeating the measure-and-nudge steps, researchers have built AI models that
          produce a set of weight changes for it directly, in a single step, to adapt it to
          a new task without another round of training. The model that produces the changes
          is itself trained first, so the training effort is moved, not removed.
        </p>
      </section>
    </article>
  )
}
