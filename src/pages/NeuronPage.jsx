import { useState } from 'react'
import NeuronDiagram from '../components/NeuronDiagram.jsx'
import Slider from '../components/Slider.jsx'
import { computeNeuron } from '../lib/neuron.js'

const INITIAL_INPUTS = [0.8, 0.5, 0.2]
const INITIAL_WEIGHTS = [0.7, 0.5, -0.4]
const INITIAL_THRESHOLD = 0.5

// With inputs in 0..1 and weights in -1..1, the total always lies in -3..3.
const TOTAL_MIN = -3
const TOTAL_MAX = 3

function setAt(list, index, value) {
  return list.map((v, i) => (i === index ? value : v))
}

function percent(value) {
  return ((value - TOTAL_MIN) / (TOTAL_MAX - TOTAL_MIN)) * 100
}

export default function NeuronPage() {
  const [inputs, setInputs] = useState(INITIAL_INPUTS)
  const [weights, setWeights] = useState(INITIAL_WEIGHTS)
  const [threshold, setThreshold] = useState(INITIAL_THRESHOLD)

  const { products, total, fired } = computeNeuron(inputs, weights, threshold)

  function reset() {
    setInputs(INITIAL_INPUTS)
    setWeights(INITIAL_WEIGHTS)
    setThreshold(INITIAL_THRESHOLD)
  }

  return (
    <article>
      <h1>The Neuron</h1>
      <p className="intro">
        A neuron takes several inputs. The simplest neuron has only two states: quiet
        (off) or fired (on). Each input is a number from 0 through 1. Each
        input is then multiplied by a <strong>weight</strong>, which sets how much that
        input matters. A positive weight pushes the neuron toward firing, and a negative
        weight pushes it away from firing. The results of all the multiplications are
        added together to make a total. If the total reaches the{' '}
        <strong>threshold</strong>, the neuron fires. Otherwise it stays quiet. Move the
        sliders and watch what happens.
      </p>

      <div className="neuron-layout">
        <section aria-label="Neuron diagram" className="panel">
          <NeuronDiagram inputs={inputs} weights={weights} total={total} fired={fired} />

          <div className={fired ? 'status fired' : 'status'} role="status">
            {fired ? 'Fired: the total reached the threshold.' : 'Quiet: the total is below the threshold.'}
          </div>

          <div className="meter" aria-hidden="true">
            <div className="meter-track">
              <div
                className={fired ? 'meter-total fired' : 'meter-total'}
                style={{ left: `${percent(total)}%` }}
                title={`Total ${total.toFixed(2)}`}
              />
              <div
                className="meter-threshold"
                style={{ left: `${percent(threshold)}%` }}
                title={`Threshold ${threshold.toFixed(2)}`}
              />
            </div>
            <div className="meter-legend">
              <span>{TOTAL_MIN}</span>
              <span>
                <span className="key total-key" /> total
                <span className="key threshold-key" /> threshold
              </span>
              <span>{TOTAL_MAX}</span>
            </div>
          </div>

          <table className="readout">
            <caption>The math</caption>
            <tbody>
              {inputs.map((x, i) => (
                <tr key={i}>
                  <th scope="row">
                    x{i + 1} × w{i + 1}
                  </th>
                  <td>
                    {x.toFixed(2)} × {weights[i].toFixed(2)}
                  </td>
                  <td>= {products[i].toFixed(2)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <th scope="row">Total</th>
                <td />
                <td>{total.toFixed(2)}</td>
              </tr>
              <tr>
                <th scope="row">Threshold</th>
                <td />
                <td>{threshold.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Inputs (x)</legend>
            {inputs.map((x, i) => (
              <Slider
                key={i}
                label={`Input x${i + 1}`}
                value={x}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => setInputs(setAt(inputs, i, v))}
              />
            ))}
          </fieldset>

          <fieldset>
            <legend>Weights (w)</legend>
            {weights.map((w, i) => (
              <Slider
                key={i}
                label={`Weight w${i + 1}`}
                value={w}
                min={-1}
                max={1}
                step={0.01}
                color={w >= 0 ? '#2563eb' : '#dc2626'}
                onChange={(v) => setWeights(setAt(weights, i, v))}
              />
            ))}
          </fieldset>

          <fieldset>
            <legend>Trigger level</legend>
            <Slider
              label="Threshold"
              value={threshold}
              min={TOTAL_MIN}
              max={TOTAL_MAX}
              step={0.05}
              color="#a16207"
              onChange={setThreshold}
            />
          </fieldset>

          <button type="button" onClick={reset}>
            Reset
          </button>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>Set every weight to 0. Can any input make the neuron fire?</li>
          <li>Make one weight negative. What does that input do to the total?</li>
          <li>Raise the threshold until the neuron goes quiet, then raise an input to wake it up.</li>
          <li>Find settings where only input x1 can make the neuron fire by itself.</li>
        </ul>
        <p>
          Training a neural network is the process of adjusting the weights (and threshold)
          automatically so the neuron fires for the right inputs. You are doing that by hand.
        </p>
      </section>
    </article>
  )
}
