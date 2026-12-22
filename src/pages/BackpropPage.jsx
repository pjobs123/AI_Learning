import { useMemo, useState } from 'react'
import BackpropDiagram from '../components/BackpropDiagram.jsx'
import LossChart from '../components/LossChart.jsx'
import NumberBox from '../components/NumberBox.jsx'
import Slider from '../components/Slider.jsx'
import {
  NEURON_KEYS,
  XOR_TARGETS,
  backward,
  forward,
  lossAndGradient,
  randomNet,
  roundedRight,
  trainStep,
} from '../lib/backprop.js'
import { EXAMPLES } from '../lib/perceptron.js'

const DEFAULT_SEED = 8
const MAX_SEED = 99
const MAX_STEPS = 10000

const NEURON_NAMES = { h1: 'Hidden 1', h2: 'Hidden 2', out: 'Output' }
const FIELDS = {
  h1: [
    ['w1', 'weight from x1'],
    ['w2', 'weight from x2'],
    ['b', 'bias'],
  ],
  h2: [
    ['w1', 'weight from x1'],
    ['w2', 'weight from x2'],
    ['b', 'bias'],
  ],
  out: [
    ['w1', 'weight from hidden 1'],
    ['w2', 'weight from hidden 2'],
    ['b', 'bias'],
  ],
}

// Show 0 instead of -0.000 for tiny numbers.
const fmt = (v, d = 3) => (Math.abs(v) < 5 * 10 ** (-d - 1) ? 0 : v).toFixed(d)

export default function BackpropPage() {
  const [seed, setSeed] = useState(DEFAULT_SEED)
  const [path, setPath] = useState(() => [randomNet(DEFAULT_SEED)])
  const [lr, setLr] = useState(5)
  const [x, setX] = useState([1, 0])
  const [mode, setMode] = useState('backward')

  const net = path[path.length - 1]
  const steps = path.length - 1
  const losses = useMemo(() => path.map((n) => lossAndGradient(n).loss), [path])
  const { loss, grad } = lossAndGradient(net)
  const right = roundedRight(net)
  const maxed = steps >= MAX_STEPS

  const index = EXAMPLES.findIndex((e) => e[0] === x[0] && e[1] === x[1])
  const target = XOR_TARGETS[index]
  const one = backward(net, x, target)

  const learned = right === 4 && loss < 0.02
  const maybeStuck = !learned && steps >= 1500 && loss > 0.1

  function train(n) {
    const added = []
    let cur = net
    for (let i = 0; i < n && steps + added.length < MAX_STEPS; i++) {
      cur = trainStep(cur, lr)
      added.push(cur)
    }
    setPath([...path, ...added])
  }

  function startAt(value) {
    const s = Math.max(1, Math.min(MAX_SEED, Math.round(value) || 1))
    setSeed(s)
    setPath([randomNet(s)])
  }

  const miss = one.o - target
  const sigmoidSlopeOut = one.o * (1 - one.o)

  return (
    <article>
      <h1>
        <a href="https://en.wikipedia.org/wiki/Backpropagation" target="_blank" rel="noopener noreferrer">
          Backpropagation
        </a>
      </h1>
      <p className="intro">
        Lesson 7 showed how training moves each weight once it knows that weight's slope.
        This lesson shows how the slopes are found in a network. For the output neuron it is
        fairly direct, because its output is compared with the correct answer. For the two
        hidden neurons in the network of lesson 5 it is not. Nobody tells a hidden neuron
        what its output should have been. Only the final output is compared with the answer.
      </p>
      <p className="intro">
        <strong>Backpropagation</strong> solves this by working backward. The loss is the
        squared miss between the output and the correct answer, averaged over the four
        examples. Each neuron gets an <strong>error signal</strong>, written δ (delta). It
        is the slope of the loss with respect to that neuron's total. A positive error signal
        means the neuron's total should go down, and a negative one means it should go up.
        This is not the same as the error in lesson 4, which was the target minus the output
        and so had the opposite sign. Backpropagation first finds the error signal of the
        output neuron, using two simple rules: the slope of a squared miss is 2 × the miss,
        and the slope of a sigmoid is output × (1 − output). It then passes that error signal
        back to each hidden neuron, scaled by the weight that connects them, which is the
        chain rule from calculus. Once every neuron has its error signal, the slope of each
        weight is just the neuron's error signal times the input on that weight. Then every number takes a step as in lesson 7. To keep it simple, this page
        uses plain gradient descent,{' '}
        <code>
          w<sub>n+1</sub> = w<sub>n</sub> − rate × slope
        </code>
        , and repeats. The
        network below is the XOR network from lesson 5, but with sigmoid neurons so every
        number has a slope.
      </p>

      <div className="neuron-layout">
        <section aria-label="Network" className="panel">
          <BackpropDiagram net={net} x={x} one={one} mode={mode} />
          <p className="caption">
            The output is a number between 0 and 1. An output of 0.5 or more counts as 1, and
            below 0.5 counts as 0.
          </p>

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

          <div className="worked">
            <h2 className="panel-title">The backward pass for x1 = {x[0]}, x2 = {x[1]}</h2>
            <ol>
              <li>
                <strong>Forward.</strong> Hidden 1 gives {fmt(one.h1)}, hidden 2 gives{' '}
                {fmt(one.h2)}, and the output is <strong>{fmt(one.o)}</strong>. XOR should give{' '}
                <strong>{target}</strong>, so the miss is {fmt(one.o)} − {target} = {fmt(miss)}.
              </li>
              <li>
                <strong>Error signal at the output.</strong> δ<sub>output</sub> = 2 × miss ×
                output × (1 − output) = 2 ×{' '}
                {fmt(miss)} × {fmt(sigmoidSlopeOut)} = <strong>{fmt(one.delta.out)}</strong>.
                The last factor, output × (1 − output), is the slope of the sigmoid.
              </li>
              <li>
                <strong>Pass it back to hidden 1.</strong> δ<sub>hidden 1</sub> = δ
                <sub>output</sub> × the weight from hidden 1 to the output × hidden 1's sigmoid
                slope = {fmt(one.delta.out)} ×{' '}
                {fmt(net.out.w1)} × {fmt(one.h1 * (1 - one.h1))} ={' '}
                <strong>{fmt(one.delta.h1)}</strong>.
              </li>
              <li>
                <strong>Pass it back to hidden 2.</strong> δ<sub>hidden 2</sub> ={' '}
                {fmt(one.delta.out)} ×{' '}
                {fmt(net.out.w2)} × {fmt(one.h2 * (1 - one.h2))} ={' '}
                <strong>{fmt(one.delta.h2)}</strong>.
              </li>
              <li>
                <strong>Slope of each weight</strong> = its neuron's error signal × the input on that
                weight. Every number's slope for this example is in the table below.
              </li>
            </ol>
          </div>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Show in the neurons</legend>
            <label className="radio">
              <input
                type="radio"
                name="bp-mode"
                checked={mode === 'forward'}
                onChange={() => setMode('forward')}
              />
              Forward: each neuron's output
            </label>
            <label className="radio">
              <input
                type="radio"
                name="bp-mode"
                checked={mode === 'backward'}
                onChange={() => setMode('backward')}
              />
              Backward: each neuron's error signal (δ)
            </label>
          </fieldset>

          <fieldset>
            <legend>Starting point</legend>
            <label className="select-row">
              <span>
                Start number<span aria-hidden="true">*</span>
              </span>
              <NumberBox
                value={seed}
                min={1}
                max={MAX_SEED}
                onChange={startAt}
                aria-describedby="start-number-note"
              />
            </label>
            <div className="button-row">
              <button type="button" onClick={() => startAt(seed >= MAX_SEED ? 1 : seed + 1)}>
                Next start
              </button>
              <button type="button" onClick={() => startAt(seed)}>
                Reset
              </button>
            </div>
            <p className="caption" id="start-number-note">
              <span aria-hidden="true">* </span>Before training, each of the nine numbers is set
              to a random value between −1 and 1. The start number picks which random values,
              and the same start number always gives the same ones. Until you train, the diagram
              shows them: the weights on the lines and the biases under the neurons. “Why the
              start is random”, further down the page, explains more.
            </p>
          </fieldset>

          <fieldset>
            <legend>Learning rate</legend>
            <Slider label="Rate" value={lr} min={0.5} max={10} step={0.5} color="#a16207" onChange={setLr} />
          </fieldset>

          <fieldset>
            <legend>Train</legend>
            <div className="button-row">
              <button type="button" disabled={maxed} onClick={() => train(1)}>
                Step
              </button>
              <button type="button" disabled={maxed} onClick={() => train(10)}>
                Run 10
              </button>
              <button type="button" disabled={maxed} onClick={() => train(100)}>
                Run 100
              </button>
              <button type="button" disabled={maxed} onClick={() => train(1000)}>
                Run 1000
              </button>
            </div>
            <div className="button-row">
              <button type="button" disabled={path.length === 1} onClick={() => setPath(path.slice(0, -1))}>
                Undo last step
              </button>
            </div>
            <p className="caption">
              Each step uses all four examples: it averages their slopes, then updates all
              nine numbers.
            </p>
            {maxed && <p className="caption">Stopped at {MAX_STEPS} steps.</p>}
          </fieldset>
        </section>
      </div>

      <section className="panel test-panel" aria-label="Training progress">
        <h2 className="panel-title">Training progress</h2>
        <div
          className={learned ? 'status fired' : 'status'}
          role="status"
          aria-live="polite"
        >
          Step {steps}: loss = {fmt(loss)}. {right} of 4 answers round to the right result.
          {maybeStuck &&
            ' The loss has stopped falling well short of zero. This starting point may be stuck in a flat or shallow spot. Try another start number.'}
        </div>

        <div className="progress-grid">
          <div>
            <LossChart values={losses} />
            <p className="caption">The loss after each step.</p>
          </div>
          <div>
            <table className="readout">
              <caption>XOR, as the network answers it now</caption>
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
                {EXAMPLES.map((e, i) => {
                  const f = forward(net, e)
                  const ok = (f.o >= 0.5 ? 1 : 0) === XOR_TARGETS[i]
                  const current = i === index
                  return (
                    <tr key={i} className={current ? 'next-row' : undefined}>
                      <td>{e[0]}</td>
                      <td>{e[1]}</td>
                      <td>{fmt(f.h1, 2)}</td>
                      <td>{fmt(f.h2, 2)}</td>
                      <td>{fmt(f.o, 2)}</td>
                      <td>{XOR_TARGETS[i]}</td>
                      <td className={ok ? 'right' : 'wrong'}>{ok ? '✓ right' : '✗ wrong'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="caption">
              The output is a number between 0 and 1. An output of 0.5 or more counts as 1, and
              below 0.5 counts as 0. The highlighted row is the input chosen above the diagram.
            </p>
          </div>
        </div>

        <table className="readout">
          <caption>All nine numbers and the next update</caption>
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Value</th>
              <th scope="col">Slope from the example above</th>
              <th scope="col">Slope averaged over all four</th>
              <th scope="col">Change = −rate × average</th>
            </tr>
          </thead>
          <tbody>
            {NEURON_KEYS.flatMap((k) =>
              FIELDS[k].map(([f, name]) => (
                <tr key={`${k}-${f}`}>
                  <th scope="row">
                    {NEURON_NAMES[k]}, {name}
                  </th>
                  <td>{fmt(net[k][f], 2)}</td>
                  <td>{fmt(one.grad[k][f], 4)}</td>
                  <td>{fmt(grad[k][f], 4)}</td>
                  <td>{fmt(-lr * grad[k][f], 4)}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Start number 8 is already loaded. Press “Run 100” a few times and watch the loss and
            the Output column. In my test, all four answers are right after about 110
            steps, and the loss is under 0.02 after about 170. Hidden 1 and hidden 2 are
            not told what to do, yet they end up giving the output neuron two useful
            signals.
          </li>
          <li>
            Before training, choose “Backward” and click the checkboxes to try each input.
            Look at the three error signals. A hidden neuron's error signal is always the
            output's error signal multiplied by something, so a hidden neuron whose weight to
            the output is near 0 gets almost no error signal, and does almost no learning.
          </li>
          <li>
            Press “Next start” several times, and train each start for 1000 steps. In my test,
            84 of the 99 start numbers had learned XOR by step 1000. Some of the others are
            only slow. A few do not learn at all. Start number 3 stays at 3 of 4 right with a
            loss of about 0.17, and start numbers 15 and 19 stay at 2 of 4 with a loss of
            about 0.13. They were still there after 8,000 steps. Gradient descent only goes downhill, so it
            can settle in a dip that is not the lowest point.
          </li>
          <li>
            On start number 8, compare a low rate of 0.5 with a high rate of 10. Both learn XOR.
            In my test, all four answers were right after about 1,100 steps at 0.5 and
            after about 60 steps at 10.
          </li>
        </ul>

        <h2>Why the start is random</h2>
        <p>
          Training has to begin somewhere, so before the first step each of the nine numbers is
          given a starting value. On this page they are random, between −1 and 1. They cannot
          all start at 0, as the single neurons in lessons 4 and 6 did. With all nine at 0,
          every output would be 0.5, the slopes from the four examples would cancel out
          exactly, and no number would ever change.
        </p>
        <p>
          That is one case of a wider problem. Whenever hidden 1 and hidden 2 start with the
          same three numbers and the same weight to the output, they get the same error
          signals and take the same steps, so they stay the same forever. The network then
          works as if it had only one hidden neuron, and one hidden neuron cannot solve XOR.
          Random starting values make the two hidden neurons different from the beginning, so
          they can learn to do different jobs. Real networks, including GPT-2, also start from
          random weights.
        </p>
        <p>
          A computer makes random numbers with a formula. The formula is fed a starting
          number, often called a seed, and the same seed always gives the same random numbers.
          The “Random start” button in lesson 4 gave different numbers every time you pressed
          it. Here the start number is the seed, so each set of random starting values has a
          number and can be picked again. Start number 8 always begins from the same nine
          values, and at the same rate it always trains the same way. That is why the results
          in “Try this” can be repeated. A different start number gives different starting
          values, and as “Try this” shows, some starting points train well while others get
          stuck.
        </p>

        <h2>Why this worked for XOR</h2>
        <p>
          In lesson 5 you set the nine numbers by hand. Here the computer found a different
          set that also solves XOR, using only the four examples and the slopes. The
          hidden neurons discovered a useful way to re-describe the inputs. Look at the
          Hidden 1 and Hidden 2 columns in the table. The four inputs that XOR cannot
          separate with one line come out as hidden values that the output neuron can
          separate.
        </p>

        <h2>Where this shows up in the GPT-2 run</h2>
        <p>
          In <code>Dist_Train.py</code>, <code>loss.backward()</code> is this backward pass.
          It starts at the loss and works back through all 12 layers of the model, using the
          chain rule at each step, until all 124 million weights have a slope. PyTorch
          records every operation as the loss is worked out, such as each multiply, add and
          activation function, and each one comes with its own slope rule like the two above.
          Backpropagation runs back through that record, multiplying the slopes. Then{' '}
          <code>optimizer.step()</code> moves every weight against its slope.
        </p>

        <h2>What comes next</h2>
        <p>
          This network has one output. To tell several things apart, such as ten letters, a
          network needs one output neuron per class, with softmax (lesson 2) turning their
          scores into probabilities. A question that matters for any real network is whether
          it works on examples it was never trained on. That is the next lesson.
        </p>
      </section>
    </article>
  )
}
