import { useState } from 'react'
import { Link } from 'react-router-dom'
import Slider from '../components/Slider.jsx'
import TrainingPlot from '../components/TrainingPlot.jsx'
import { GATES } from '../lib/gates.js'
import { EXAMPLES, countCorrect, isLearned, predict, total } from '../lib/perceptron.js'

const ZEROS = { w1: 0, w2: 0, b: 0 }

export default function ByHandPage() {
  const [gateKey, setGateKey] = useState('and')
  // The settings are kept when you switch gates, so you can see how the same
  // numbers do on a different rule.
  const [w, setW] = useState(ZEROS)

  const gate = GATES.find((g) => g.key === gateKey)
  const correct = countCorrect(w, gate.targets)
  const solved = isLearned(w, gate.targets)

  return (
    <article>
      <h1>Setting Weights by Hand</h1>
      <p className="intro">
        One neuron with two inputs, each 0 or 1, can follow simple logic rules. Pick a
        rule, then move the sliders until the neuron gives the correct answer for all four
        input combinations. You are doing the job that training will do automatically in
        the next lesson.
      </p>
      <p className="intro">
        The neuron adds up <code>w1 × x1 + w2 × x2 + bias</code> and fires if the total is
        0 or more. A total of exactly 0 counts as firing. The bias is the threshold from
        lesson 1 with its sign flipped, so a bias of −1 is a threshold of 1.
      </p>

      <div className="neuron-layout">
        <section aria-label="Neuron view" className="panel">
          <TrainingPlot w={w} targets={gate.targets} />
          <p className="caption">
            Each circle is one input combination, placed at its (x1, x2) position. The
            circle shows what the neuron does for that input: green with a 1 means it
            fires, and white with a 0 means it is quiet. The label above each circle gives
            the correct answer. The yellow side of the line is where the neuron fires. A
            red slash across a circle marks an example the neuron currently gets wrong.
          </p>

          <div className={solved ? 'status fired' : 'status'} role="status" aria-live="polite">
            {solved
              ? `Solved ${gate.name}! All four examples are right.`
              : `${correct} of 4 examples right.`}
          </div>

          <table className="readout">
            <caption>{gate.name} truth table</caption>
            <thead>
              <tr>
                <th scope="col">x1</th>
                <th scope="col">x2</th>
                <th scope="col">Total</th>
                <th scope="col">Neuron says</th>
                <th scope="col">Should be</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map((x, i) => {
                const out = predict(w, x)
                const ok = out === gate.targets[i]
                return (
                  <tr key={i}>
                    <td>{x[0]}</td>
                    <td>{x[1]}</td>
                    <td>{total(w, x).toFixed(2)}</td>
                    <td>{out}</td>
                    <td>{gate.targets[i]}</td>
                    <td className={ok ? 'right' : 'wrong'}>{ok ? '✓ right' : '✗ wrong'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>What to compute</legend>
            {GATES.map((g) => (
              <label key={g.key} className="radio">
                <input
                  type="radio"
                  name="gate"
                  value={g.key}
                  checked={g.key === gateKey}
                  onChange={() => setGateKey(g.key)}
                />
                {g.name}: {g.blurb}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Set the neuron</legend>
            <Slider
              label="Weight w1"
              value={w.w1}
              min={-2}
              max={2}
              step={0.05}
              color={w.w1 >= 0 ? '#2563eb' : '#dc2626'}
              onChange={(v) => setW({ ...w, w1: v })}
            />
            <Slider
              label="Weight w2"
              value={w.w2}
              min={-2}
              max={2}
              step={0.05}
              color={w.w2 >= 0 ? '#2563eb' : '#dc2626'}
              onChange={(v) => setW({ ...w, w2: v })}
            />
            <Slider
              label="Bias"
              value={w.b}
              min={-2}
              max={2}
              step={0.05}
              color="#a16207"
              onChange={(v) => setW({ ...w, b: v })}
            />
            <div className="button-row">
              <button type="button" onClick={() => setW(ZEROS)}>
                Reset to zeros
              </button>
              <button
                type="button"
                disabled={!gate.solution}
                onClick={() => setW(gate.solution)}
              >
                Show a solution
              </button>
            </div>
            {!gate.solution && (
              <p className="caption">
                There is no solution to show. No setting of one neuron can do XOR.
              </p>
            )}
          </fieldset>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Choose AND. Set both weights to 0.5 and the bias to −1. Now change only the bias
            to −0.5 and choose OR. The same weights compute a different rule when the bias
            moves.
          </li>
          <li>
            Choose NOT x1. Make w1 negative and the bias positive. A negative weight flips an
            input: when x1 is 1 it pulls the total down, and when x1 is 0 it does nothing.
          </li>
          <li>
            Choose NAND. It is AND with every sign flipped, so try making both weights
            negative with a positive bias. NAND is useful because any logic circuit can be
            built from NAND gates alone.
          </li>
          <li>
            Watch the total column. A circle sitting exactly on the line has a total of 0,
            and counts as firing.
          </li>
          <li>
            Choose XOR and try to get all four right. The best you can do is three. Look at
            the picture: the two corners that should fire are at opposite corners, and one
            straight line cannot put them on one side with the other two on the other.
          </li>
        </ul>

        <h2>Why this matters</h2>
        <p>
          With two inputs you can find the numbers by reasoning. With the 35 pixels of a
          5×7 letter, or the 124 million weights in GPT-2, nobody can. The computer has to
          find them from examples. That is the next lesson,{' '}
          <Link to="/training">Training a Neuron</Link>.
        </p>
      </section>
    </article>
  )
}
