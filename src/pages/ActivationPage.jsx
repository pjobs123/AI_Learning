import { useState } from 'react'
import ActivationPlot from '../components/ActivationPlot.jsx'
import Formula from '../components/Formula.jsx'
import Slider from '../components/Slider.jsx'
import SoftmaxDemo from '../components/SoftmaxDemo.jsx'
import { activations } from '../lib/activations.js'

const INITIAL_X = 1
const INITIAL_BIAS = 0

export default function ActivationPage() {
  const [selectedKey, setSelectedKey] = useState('sigmoid')
  const [x, setX] = useState(INITIAL_X)
  const [bias, setBias] = useState(INITIAL_BIAS)

  const selected = activations.find((a) => a.key === selectedKey)

  function reset() {
    setSelectedKey('sigmoid')
    setX(INITIAL_X)
    setBias(INITIAL_BIAS)
  }

  return (
    <article>
      <h1>Activation Functions</h1>
      <p className="intro">
        In lesson 1 the neuron had only two states: fired or quiet. Modern networks let a
        neuron output a range of values instead of only on or off. They pass the weighted
        total through an{' '}
        <strong>
          <a
            href="https://en.wikipedia.org/wiki/Activation_function"
            target="_blank"
            rel="noopener noreferrer"
          >
            activation function
          </a>
        </strong>{' '}
        that decides the neuron's output. This page compares four common ones: step,{' '}
        <a
          href="https://en.wikipedia.org/wiki/Sigmoid_function"
          target="_blank"
          rel="noopener noreferrer"
        >
          sigmoid
        </a>
        , tanh and{' '}
        <a
          href="https://en.wikipedia.org/wiki/Rectified_linear_unit"
          target="_blank"
          rel="noopener noreferrer"
        >
          ReLU
        </a>{' '}
        (Rectified Linear Unit). Pick a function, drag the input, and see how the output
        responds.
      </p>

      <div className="neuron-layout">
        <section aria-label="Graph" className="panel">
          <ActivationPlot
            activations={activations}
            selectedKey={selectedKey}
            x={x}
            bias={bias}
          />

          <div className="status" role="status" aria-live="polite">
            {selected.name}({(x + bias).toFixed(2)}) = <strong>{selected.fn(x + bias).toFixed(3)}</strong>
          </div>

          <table className="readout">
            <caption>Same input, every function</caption>
            <tbody>
              {activations.map((a) => (
                <tr key={a.key} className={a.key === selectedKey ? 'total-row' : undefined}>
                  <th scope="row">
                    <span className="swatch" style={{ background: a.color }} aria-hidden="true" />
                    {a.link ? (
                      <a href={a.link} target="_blank" rel="noopener noreferrer">
                        {a.name}
                      </a>
                    ) : (
                      a.name
                    )}
                  </th>
                  <td>
                    <Formula text={a.formula} />
                  </td>
                  <td>{a.fn(x + bias).toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Function</legend>
            {activations.map((a) => (
              <label key={a.key} className="radio">
                <input
                  type="radio"
                  name="activation"
                  value={a.key}
                  checked={a.key === selectedKey}
                  onChange={() => setSelectedKey(a.key)}
                />
                <span className="swatch" style={{ background: a.color }} aria-hidden="true" />
                {a.name}
                {a.fullName ? ` (${a.fullName})` : ''}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Neuron</legend>
            <Slider
              label="Input x"
              value={x}
              min={-4}
              max={4}
              step={0.05}
              color={selected.color}
              onChange={setX}
            />
            <Slider
              label="Bias"
              value={bias}
              min={-3}
              max={3}
              step={0.05}
              color="#a16207"
              onChange={setBias}
            />
          </fieldset>

          <button type="button" onClick={reset}>
            Reset
          </button>

          <div className="blurb">
            <h2>
              {selected.link ? (
                <a href={selected.link} target="_blank" rel="noopener noreferrer">
                  {selected.name}
                </a>
              ) : (
                selected.name
              )}
            </h2>
            <p>
              <code>
                <Formula text={selected.formula} />
              </code>
            </p>
            <p>{selected.blurb}</p>
          </div>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Pick Step and slide the input slowly across 0. Now pick Sigmoid and do the same.
            What is different about the change?
          </li>
          <li>
            Set the input to 4 with Sigmoid, then to 3. Does the output change much? This
            flattening is why very large totals are hard for sigmoid to learn from.
          </li>
          <li>
            Move the bias. The whole curve slides left or right. A negative bias makes the
            neuron harder to turn on, which is the same job the threshold did in lesson 1.
          </li>
          <li>Pick ReLU and move the input below 0. What does the neuron output?</li>
        </ul>
        <p>
          Why does the shape matter? Training adjusts the weights by following the slope of
          the output. A step has no usable slope, while the other three do. ReLU is flat
          at 0 for negative inputs, but for positive inputs it rises steadily and never
          flattens out, which keeps the slope usable in deep networks. Larger models such
          as GPT-2 use a smoother relative of ReLU called GELU, but the idea is the same.
        </p>
      </section>

      <SoftmaxDemo />

      <section className="try-this">
        <h2>How do people choose?</h2>
        <p>
          There is no formula that gives the best activation function for a problem. It is
          a design choice, and people settle it by trying candidates and comparing how well
          each one performs on data the network was not trained on. Today's popular
          functions were found this way.{' '}
          <a
            href="https://en.wikipedia.org/wiki/Rectified_linear_unit"
            target="_blank"
            rel="noopener noreferrer"
          >
            ReLU
          </a>{' '}
          became the default after experiments showed it trained deep networks faster and
          more reliably than{' '}
          <a
            href="https://en.wikipedia.org/wiki/Sigmoid_function"
            target="_blank"
            rel="noopener noreferrer"
          >
            sigmoid
          </a>
          .
        </p>
        <p>The choice is not blind guessing, though. Some things narrow it down first:</p>
        <ul>
          <li>
            <strong>The slope must be usable.</strong> Training follows the slope of the
            output, so a step is ruled out. Sigmoid and tanh flatten at the ends, which
            can stall learning in deep networks.
          </li>
          <li>
            <strong>The last layer is chosen by the task.</strong> Sigmoid fits a yes or no
            probability, softmax (shown above) fits picking one class out of many, and no
            activation at all fits predicting a plain number.
          </li>
          <li>
            <strong>Convention for the model type.</strong> Most image networks start with
            ReLU, and transformers such as GPT-2 use GELU. Starting with the standard
            choice is normal.
          </li>
          <li>
            <strong>Cost.</strong> ReLU is very cheap to compute, which matters when a
            network has millions of neurons.
          </li>
        </ul>
        <p>
          A common approach is to start with the standard choice for the kind of network
          you are building, and try alternatives only if the results are disappointing.
        </p>
      </section>
    </article>
  )
}
