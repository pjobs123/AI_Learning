import { useState } from 'react'
import TrainingPlot from '../components/TrainingPlot.jsx'
import {
  EXAMPLES,
  LEARNING_RATE,
  MAX_PASSES,
  TASKS,
  countCorrect,
  initialState,
  isLearned,
  predict,
  randomWeights,
  trainStep,
} from '../lib/perceptron.js'

const fmt = (n) => n.toFixed(2)
// Show "+ 0.50" or "− 0.50" so negative numbers read naturally in a sum.
const signed = (n) => `${n < 0 ? '−' : '+'} ${Math.abs(n).toFixed(2)}`

export default function TrainingPage() {
  const [taskKey, setTaskKey] = useState('and')
  const [state, setState] = useState(() => initialState())
  // Every state the neuron has been in before the current one, oldest first.
  const [history, setHistory] = useState([])

  const task = TASKS.find((t) => t.key === taskKey)
  const { w, steps, last } = state
  const correct = countCorrect(w, task.targets)
  const learned = isLearned(w, task.targets)
  const passes = Math.floor(steps / EXAMPLES.length)
  const nextIndex = steps % EXAMPLES.length
  const gaveUp = !learned && steps >= MAX_PASSES * EXAMPLES.length

  function restart(newState) {
    setState(newState)
    setHistory([])
  }

  function chooseTask(key) {
    setTaskKey(key)
    restart(initialState())
  }

  // Run training steps, keeping each earlier state so every single step can be undone.
  // mode: 'step' = one step, 'pass' = one pass of all four examples, 'done' = until learned.
  function train(mode) {
    const trail = []
    let s = state
    const limit = mode === 'step' ? 1 : mode === 'pass' ? EXAMPLES.length : MAX_PASSES * EXAMPLES.length
    for (let i = 0; i < limit; i++) {
      if (mode === 'done' && isLearned(s.w, task.targets)) break
      trail.push(s)
      s = trainStep(s, task.targets, LEARNING_RATE)
    }
    setHistory([...history, ...trail])
    setState(s)
  }

  function undo() {
    if (history.length === 0) return
    setState(history[history.length - 1])
    setHistory(history.slice(0, -1))
  }

  return (
    <article>
      <h1>Training a Neuron</h1>
      <p className="intro">
        In lessons 1 and 3 you set the weights by hand. Training means the computer finds good
        weights by repeating a step many times, changing the weights a little each time,
        until the neuron gives the correct answer for every example. Here one neuron has
        two inputs, each either 0 or 1, and it must learn a rule.{' '}
        <strong>AND</strong> means fire only when both inputs are 1. <strong>OR</strong>{' '}
        means fire when at least one input is 1.
      </p>
      <p className="intro">
        The neuron adds up <code>w1 × x1 + w2 × x2 + bias</code> and fires if the total is
        0 or more. The bias is the threshold from lesson 1 with its sign flipped, so a
        bias of −1.5 is a threshold of 1.5. It starts with every weight at 0, so it is
        wrong about some of the examples. Training shows it one example at a time. If its
        answer is wrong, each weight is nudged by{' '}
        <code>{LEARNING_RATE} × error × input</code>, where the error is the target minus
        the neuron's output. If the answer is right, the error is 0, so the nudge is 0
        and nothing changes.
      </p>
      <p className="intro">
        <strong>Note on the bias:</strong> the bias works like a weight on an extra input
        that is always 1. Because that input is always 1, whenever the neuron is wrong the
        bias changes by the full <code>{LEARNING_RATE} × error</code>. The weights w1 and w2
        change only if their own inputs are 1. When an input is 0, its weight stays the
        same, so the bias can be the only number that changes in a step.
      </p>

      <div className="neuron-layout">
        <section aria-label="Training view" className="panel">
          <TrainingPlot w={w} targets={task.targets} />
          <p className="caption">
            Each circle is one input combination, placed at its (x1, x2) position. The
            circle shows what the neuron does for that input: green with a 1 means it
            fires, and white with a 0 means it is quiet. The label above each circle gives
            the correct answer. The yellow side of the line is where the neuron fires. A
            red slash across a circle marks an example the neuron currently gets wrong.
          </p>

          <div className={learned ? 'status fired' : 'status'} role="status" aria-live="polite">
            {learned
              ? `Learned ${task.name}! All four examples are right after ${steps} steps.`
              : gaveUp
                ? `Still only ${correct} of 4 right after ${steps} steps. ${task.name} cannot be learned by one neuron.`
                : `${correct} of 4 examples right.`}
          </div>

          <table className="readout">
            <caption>{task.name} truth table</caption>
            <thead>
              <tr>
                <th scope="col">x1</th>
                <th scope="col">x2</th>
                <th scope="col">Should be</th>
                <th scope="col">Neuron says</th>
                <th scope="col">Result</th>
                <th scope="col">
                  <span className="visually-hidden">Next to train on</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map((x, i) => {
                const out = predict(w, x)
                const ok = out === task.targets[i]
                return (
                  <tr key={i} className={!learned && i === nextIndex ? 'next-row' : undefined}>
                    <td>{x[0]}</td>
                    <td>{x[1]}</td>
                    <td>{task.targets[i]}</td>
                    <td>{out}</td>
                    <td className={ok ? 'right' : 'wrong'}>{ok ? '✓ right' : '✗ wrong'}</td>
                    <td>{!learned && i === nextIndex ? '◀ next' : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <div className="last-step" aria-live="polite">
            <h2>Last training step</h2>
            {!last ? (
              <p>No training yet. Press “Train one step” to show the neuron its first example.</p>
            ) : (
              <>
                <p>
                  Example x1 = <strong>{last.x[0]}</strong>, x2 = <strong>{last.x[1]}</strong>.
                  It should give <strong>{last.target}</strong>.
                </p>
                <p>
                  Total = {fmt(last.before.w1)} × {last.x[0]} {signed(last.before.w2)} ×{' '}
                  {last.x[1]} {signed(last.before.b)} = <strong>{fmt(last.z)}</strong>, so the
                  neuron said <strong>{last.output}</strong> ({last.output ? 'fired' : 'quiet'}).
                </p>
                {last.error === 0 ? (
                  <p>That is right, so nothing changes.</p>
                ) : (
                  <>
                    <p>
                      That is wrong. Error = target − output = <strong>{last.error}</strong>.
                      Each weight changes by {LEARNING_RATE} × {last.error} × its input, and
                      the bias by {LEARNING_RATE} × {last.error}.
                    </p>
                    <ul>
                      <li>
                        w1: {fmt(last.before.w1)} → <strong>{fmt(last.after.w1)}</strong>
                      </li>
                      <li>
                        w2: {fmt(last.before.w2)} → <strong>{fmt(last.after.w2)}</strong>
                      </li>
                      <li>
                        bias: {fmt(last.before.b)} → <strong>{fmt(last.after.b)}</strong>
                      </li>
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>What to learn</legend>
            {TASKS.map((t) => (
              <label key={t.key} className="radio">
                <input
                  type="radio"
                  name="task"
                  value={t.key}
                  checked={t.key === taskKey}
                  onChange={() => chooseTask(t.key)}
                />
                {t.name}: {t.blurb}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Train</legend>
            <div className="button-row">
              <button type="button" disabled={learned} onClick={() => train('step')}>
                Train one step
              </button>
              <button type="button" disabled={learned} onClick={() => train('pass')}>
                Train one pass (4 steps)
              </button>
              <button type="button" disabled={learned} onClick={() => train('done')}>
                Train until done
              </button>
            </div>
            <div className="button-row">
              <button type="button" disabled={history.length === 0} onClick={undo}>
                Undo last step
              </button>
              <button type="button" onClick={() => restart(initialState())}>
                Reset to zeros
              </button>
              <button type="button" onClick={() => restart(initialState(randomWeights()))}>
                Random start
              </button>
            </div>
          </fieldset>

          <fieldset>
            <legend>What the neuron has learned</legend>
            <table className="readout">
              <tbody>
                <tr>
                  <th scope="row">Weight w1</th>
                  <td>{fmt(w.w1)}</td>
                </tr>
                <tr>
                  <th scope="row">Weight w2</th>
                  <td>{fmt(w.w2)}</td>
                </tr>
                <tr>
                  <th scope="row">Bias</th>
                  <td>{fmt(w.b)}</td>
                </tr>
                <tr>
                  <th scope="row">Steps</th>
                  <td>{steps}</td>
                </tr>
                <tr>
                  <th scope="row">Full passes</th>
                  <td>{passes}</td>
                </tr>
              </tbody>
            </table>
          </fieldset>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Learn AND with “Train one step” and watch the line move after each wrong answer.
            Notice that a right answer changes nothing.
          </li>
          <li>
            Press “Random start” and train again. The starting point changes, and the neuron
            still ends up with all four right.
          </li>
          <li>
            Switch to OR. The line ends up in a different place. The neuron has learned a
            different rule using the same inputs.
          </li>
          <li>
            Choose XOR and press “Train until done”. It keeps trying, but it can never get
            all four right.
          </li>
        </ul>
        <h2>Why can't it learn XOR?</h2>
        <p>
          One neuron can only split the picture with a single straight line, with “fire” on
          one side and “quiet” on the other. For AND and OR, a line can put the corners that
          should fire on one side and the corners that should be quiet on the other. For
          XOR, the two corners that should fire sit at opposite corners, and no straight
          line can separate them from the two corners that should be quiet. Solving it takes more than one neuron working together, which is
          why real networks have layers.
        </p>
        <h2>How this differs from the GPT-2 training</h2>
        <p>
          This neuron uses a step output, which has no usable slope, so it cannot use
          gradients. It learns with the simple rule above, called the{' '}
          <strong>
            <a
              href="https://en.wikipedia.org/wiki/Perceptron"
              target="_blank"
              rel="noopener noreferrer"
            >
              perceptron rule
            </a>
          </strong>
          . Large networks use activation functions that have a usable slope, such as
          sigmoid or ReLU, and follow the gradient, as in the GPT-2 run. The idea is the
          same: look at an example, measure the error, and nudge the weights to reduce it.
        </p>
      </section>
    </article>
  )
}
