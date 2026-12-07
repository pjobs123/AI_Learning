import { useState } from 'react'
import Slider from './Slider.jsx'
import { softmax } from '../lib/activations.js'

const CLASSES = ['Sneaker', 'Sandal', 'Ankle boot']
const COLORS = ['#2563eb', '#9333ea', '#16a34a']
const INITIAL_SCORES = [2, 1, -1]

export default function SoftmaxDemo() {
  const [scores, setScores] = useState(INITIAL_SCORES)

  const probs = softmax(scores)
  const exps = scores.map((s) => Math.exp(s))
  const best = probs.indexOf(Math.max(...probs))

  function setScore(index, value) {
    setScores(scores.map((s, i) => (i === index ? value : s)))
  }

  return (
    <section aria-labelledby="softmax-heading">
      <h2 id="softmax-heading">Softmax: choosing one answer out of many</h2>
      <p className="intro">
        The functions above take one number and return one number.{' '}
        <strong>
          <a
            href="https://en.wikipedia.org/wiki/Softmax_function"
            target="_blank"
            rel="noopener noreferrer"
          >
            Softmax
          </a>
        </strong>{' '}
        is different. It takes a whole list of scores, one for each possible answer, and
        turns them into probabilities that add up to exactly 1 (100%). It is used in the
        last layer of a network that must pick one class out of many, such as telling
        whether a{' '}
        <a
          href="https://en.wikipedia.org/wiki/Fashion-MNIST"
          target="_blank"
          rel="noopener noreferrer"
        >
          FashionMNIST
        </a>{' '}
        picture is a sneaker, a sandal or an ankle boot.
      </p>
      <p className="intro">
        For each score, softmax computes{' '}
        <code>
          e<sup>score</sup>
        </code>
        , which makes every value positive and makes bigger scores count much more. It then
        divides each result by the sum of all of them. The formula is{' '}
        <code>
          probability = e<sup>score</sup> / (sum of e<sup>score</sup> for all classes)
        </code>
        . Because
        the probabilities share one total of 100%, raising one score lowers the others.
      </p>

      <div className="neuron-layout">
        <div className="panel">
          <div className="bars">
            {CLASSES.map((name, i) => (
              <div key={name} className="bar-row">
                <span className="bar-name">{name}</span>
                <div className="bar-track" aria-hidden="true">
                  <div
                    className="bar-fill"
                    style={{ width: `${probs[i] * 100}%`, background: COLORS[i] }}
                  />
                </div>
                <span className="bar-value">{(probs[i] * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>

          <div className="status" role="status" aria-live="polite">
            Softmax picks <strong>{CLASSES[best]}</strong> with {(probs[best] * 100).toFixed(1)}%
            confidence.
          </div>

          <table className="readout">
            <caption>The math</caption>
            <thead>
              <tr>
                <th scope="col">Class</th>
                <th scope="col">Score</th>
                <th scope="col">
                  e<sup>score</sup>
                </th>
                <th scope="col">Probability</th>
              </tr>
            </thead>
            <tbody>
              {CLASSES.map((name, i) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{scores[i].toFixed(2)}</td>
                  <td>{exps[i].toFixed(2)}</td>
                  <td>{probs[i].toFixed(3)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <th scope="row">Total</th>
                <td />
                <td>{exps.reduce((a, b) => a + b, 0).toFixed(2)}</td>
                <td>{probs.reduce((a, b) => a + b, 0).toFixed(3)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="panel controls">
          <fieldset>
            <legend>Scores from the last layer</legend>
            {CLASSES.map((name, i) => (
              <Slider
                key={name}
                label={name}
                value={scores[i]}
                min={-4}
                max={4}
                step={0.05}
                color={COLORS[i]}
                onChange={(v) => setScore(i, v)}
              />
            ))}
          </fieldset>
          <button type="button" onClick={() => setScores(INITIAL_SCORES)}>
            Reset
          </button>
          <ul className="blurb">
            <li>Raise one score by 1 and watch every other bar shrink.</li>
            <li>Set all three scores equal. What does each class get?</li>
            <li>
              Make one score much larger than the others. Softmax gives it nearly all of
              the probability.
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
