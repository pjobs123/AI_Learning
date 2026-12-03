import { useMemo, useState } from 'react'
import GradientBowl, { W_MAX, W_MIN } from '../components/GradientBowl.jsx'
import LossChart from '../components/LossChart.jsx'
import Slider from '../components/Slider.jsx'
import {
  BEST_W,
  DATA_X,
  DATA_Y,
  START,
  gdStep,
  loss1,
  lossAndGradient,
  output,
  slope1,
  step1,
} from '../lib/gradient.js'
import { EXAMPLES, TASKS } from '../lib/perceptron.js'

const START_W = -1
const MAX_STEPS = 5000
const BLOWN_UP = 1e6

// Take up to n steps, stopping early if the weight has blown up.
function walk(path, n, lr) {
  const out = [...path]
  for (let i = 0; i < n; i++) {
    const w = out[out.length - 1]
    if (!Number.isFinite(w) || Math.abs(w) > BLOWN_UP) break
    out.push(step1(w, lr))
  }
  return out
}

function descend(path, n, lr, targets) {
  const out = [...path]
  for (let i = 0; i < n && out.length - 1 < MAX_STEPS; i++) {
    out.push(gdStep(out[out.length - 1], targets, lr))
  }
  return out
}

const fmt = (v, d = 3) => v.toFixed(d)

export default function GradientPage() {
  // ----- Part 1: one weight -----
  const [path1, setPath1] = useState([START_W])
  const [lr1, setLr1] = useState(0.05)

  const w = path1[path1.length - 1]
  const steps1 = path1.length - 1
  const offChart = !(w >= W_MIN && w <= W_MAX)
  const blownUp = !Number.isFinite(w) || Math.abs(w) > BLOWN_UP
  const loss = loss1(w)
  const slope = slope1(w)
  const nextW = step1(w, lr1)
  const atBottom = !offChart && loss < 0.0005

  // "How is the slope found?" section
  const [gap, setGap] = useState(1)
  const [showSecant, setShowSecant] = useState(true)
  const loss2nd = loss1(w + gap)
  const twoPoint = (loss2nd - loss) / gap
  const perExample = DATA_X.map((x, i) => {
    const u = w * x - DATA_Y[i]
    return { x, y: DATA_Y[i], u, term: 2 * u * x }
  })

  // ----- Part 2: a smooth neuron learning a logic rule -----
  const [taskKey, setTaskKey] = useState('and')
  const [lr2, setLr2] = useState(5)
  const [path2, setPath2] = useState([START])

  const task = TASKS.find((t) => t.key === taskKey)
  const p = path2[path2.length - 1]
  const steps2 = path2.length - 1
  const losses = useMemo(
    () => path2.map((q) => lossAndGradient(q, task.targets).loss),
    [path2, task],
  )
  const { loss: loss2, g } = lossAndGradient(p, task.targets)
  const outs = EXAMPLES.map((x) => output(p, x))
  const rounded = outs.map((o) => (o >= 0.5 ? 1 : 0))
  const rightCount = rounded.filter((r, i) => r === task.targets[i]).length
  const maxed = steps2 >= MAX_STEPS

  function chooseTask(key) {
    setTaskKey(key)
    setPath2([START])
  }

  const params = [
    { name: 'Weight w1', key: 'w1' },
    { name: 'Weight w2', key: 'w2' },
    { name: 'Bias', key: 'b' },
  ]

  return (
    <article>
      <h1>Gradient Descent</h1>
      <p className="intro">
        In lesson 4 the neuron learned with a rule that only changes a weight when the
        answer is wrong. That works for a step neuron on a tiny problem, but a large
        network learns differently. It uses a number called the <strong>loss</strong> that
        measures how wrong the network is. Learning then means making the loss smaller.
        For every weight, the computer finds the direction that lowers the loss, which is
        the weight's <strong>slope</strong> (its gradient), and takes a small step that
        way. Repeating this is called <strong>gradient descent</strong>.
      </p>

      <h2>Part 1: walking downhill with one weight</h2>
      <p className="intro">
        Start with the simplest case. A neuron has one input x and one weight w. Its output
        is <code>w × x</code>. Each training example gives an input x and the correct output
        y. Given the input training data:
      </p>
      <table className="readout data-table">
        <thead>
          <tr>
            <th scope="col">x</th>
            <th scope="col">y</th>
          </tr>
        </thead>
        <tbody>
          {DATA_X.map((x, i) => (
            <tr key={x}>
              <td>{x}</td>
              <td>{DATA_Y[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="intro">
        the goal is to determine the correct weight w. This is an illustrative example. It
        is obvious that w = {BEST_W} but the goal is to show how weights are determined.
      </p>
      <p className="intro">
        In this example, we are going to show how to approach the correct weight w by using a
        starting guess for w, here w = {START_W}. For each training datapoint using a test
        value for w, the{' '}
        <strong>miss</strong> is the neuron's output minus the correct answer,{' '}
        <code>w × x − y</code>. The loss is the average of the squared misses,{' '}
        <code>(w × x − y)²</code>, over the two examples. Squaring makes every miss count as
        positive, and big misses count much more than small ones. Plotted against w, the loss
        is a bowl. With a suitable learning rate, the dot moves to the bottom as the value
        for w gets better.
      </p>
      <p className="intro">
        At the dot, the red line shows the slope of the bowl. If the slope is positive, the
        bowl rises to the right, so w should go left (more negative). If it is negative, w
        should go right (more positive). The update is{' '}
        <code>new w = w − learning rate × slope</code>.
      </p>

      <div className="neuron-layout">
        <section aria-label="Loss curve" className="panel">
          <GradientBowl path={path1} secantGap={showSecant ? gap : null} />
          <p className="caption">
            The gray curve is the loss for every possible weight. The blue dot is the
            current weight, the faded dots are where it has been, the red line is the slope
            at the dot, and the green dot is the lowest point of the bowl.
            {showSecant &&
              ` The dashed orange line passes through the dot and a second point a gap of ${gap} to the right. See “How is the slope found?” below.`}
          </p>

          <div className={atBottom ? 'status fired' : 'status'} role="status" aria-live="polite">
            {blownUp
              ? `The weight has exploded (${steps1} steps). The steps are too big, so each one lands further from the bottom than the last. Lower the learning rate and press Reset.`
              : offChart
                ? `The weight w = ${fmt(w, 2)} is off the left or right edge of the graph. If it keeps getting further away, the learning rate is too large.`
                : atBottom
                  ? `At the bottom after ${steps1} steps: w = ${fmt(w)}, loss ≈ 0.`
                  : `Step ${steps1}: w = ${fmt(w)}, loss = ${fmt(loss, 2)}.`}
          </div>

          <table className="readout">
            <caption>One update, worked out</caption>
            <tbody>
              <tr>
                <th scope="row">Weight w</th>
                <td>{blownUp ? '—' : fmt(w)}</td>
              </tr>
              <tr>
                <th scope="row">Loss</th>
                <td>{blownUp ? '—' : fmt(loss, 3)}</td>
              </tr>
              <tr>
                <th scope="row">Slope at w</th>
                <td>{blownUp ? '—' : fmt(slope)}</td>
              </tr>
              <tr className="total-row">
                <th scope="row">Next w = w − rate × slope</th>
                <td>
                  {blownUp
                    ? '—'
                    : `${fmt(w)} − ${lr1} × ${fmt(slope)} = ${fmt(nextW)}`}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Learning rate</legend>
            <Slider
              label="Rate"
              value={lr1}
              min={0.01}
              max={0.5}
              step={0.01}
              color="#a16207"
              onChange={setLr1}
            />
            <p className="caption">The size of each step. Try it small, then large.</p>
          </fieldset>

          <fieldset>
            <legend>Walk</legend>
            <div className="button-row">
              <button type="button" onClick={() => setPath1(walk(path1, 1, lr1))}>
                Step
              </button>
              <button type="button" onClick={() => setPath1(walk(path1, 10, lr1))}>
                Run 10 steps
              </button>
            </div>
            <div className="button-row">
              <button
                type="button"
                disabled={path1.length === 1}
                onClick={() => setPath1(path1.slice(0, -1))}
              >
                Undo last step
              </button>
              <button type="button" onClick={() => setPath1([START_W])}>
                Reset
              </button>
            </div>
          </fieldset>

          <fieldset>
            <legend>Place the dot yourself</legend>
            <Slider
              label="Weight w"
              value={blownUp ? START_W : Math.max(W_MIN, Math.min(W_MAX, w))}
              min={W_MIN}
              max={W_MAX}
              step={0.05}
              color="#2563eb"
              onChange={(v) => setPath1([v])}
            />
            <p className="caption">Moving this clears the dot's history.</p>
          </fieldset>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="slope-heading">
        <h3 id="slope-heading" className="panel-title">
          How is the slope found?
        </h3>
        <p className="intro">
          A slope between two points needs two points: rise over run. The slope{' '}
          <em>at</em> one point is what you get when the second point is moved closer and
          closer to the first. That limit is called the <strong>derivative</strong>. The
          numbers below are for the current weight, w = {blownUp ? '—' : fmt(w)}. Move the
          dot and they update.
        </p>

        {blownUp ? (
          <p className="caption">The weight has blown up. Press Reset above to see this section.</p>
        ) : (
          <>
            <h4>1. Two points, with a shrinking gap</h4>
            <div className="button-row" role="group" aria-label="Gap between the two points">
              {[2, 1, 0.5, 0.1, 0.01, 0.001].map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={gap === g}
                  className={gap === g ? 'pressed' : undefined}
                  onClick={() => setGap(g)}
                >
                  Gap {g}
                </button>
              ))}
            </div>
            <label className="radio">
              <input
                type="checkbox"
                checked={showSecant}
                onChange={(e) => setShowSecant(e.target.checked)}
              />
              Draw the two-point line on the graph (dashed orange)
            </label>

            <table className="readout slope-table">
              <tbody>
                <tr>
                  <th scope="row">First point</th>
                  <td>
                    w = {fmt(w)}, loss = {fmt(loss, 4)}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Second point</th>
                  <td>
                    w = {fmt(w + gap)}, loss = {fmt(loss2nd, 4)}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Rise ÷ run</th>
                  <td>
                    ({fmt(loss2nd, 4)} − {fmt(loss, 4)}) ÷ {gap} = <strong>{fmt(twoPoint, 4)}</strong>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Slope at w, from the formula below</th>
                  <td>
                    <strong>{fmt(slope, 4)}</strong>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Difference</th>
                  <td>{fmt(twoPoint - slope, 4)}</td>
                </tr>
              </tbody>
            </table>
            <p className="caption">
              Press the gap buttons from 2 down to 0.001. The orange line tilts until it
              lies along the red one, and the difference shrinks toward 0. For this bowl the
              difference works out to exactly 2.5 × the gap. On other curves it shrinks in a
              different way, but it always shrinks.
            </p>

            <h4>2. The formula, from simple rules</h4>
            <p>
              The computer does not look at the curve or know its shape. It uses the formula it
              used to compute the loss, which is a chain of simple steps. Each kind of step has
              a known derivative rule. Mathematicians found each rule once by taking the
              two-point slope with the gap shrinking to zero, using symbols instead of numbers.
            </p>
            <table className="readout">
              <thead>
                <tr>
                  <th scope="col">Step</th>
                  <th scope="col">Its derivative rule</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>multiply w by a number x</td>
                  <td>slope is x</td>
                </tr>
                <tr>
                  <td>add or subtract a number</td>
                  <td>slope does not change</td>
                </tr>
                <tr>
                  <td>square something, u²</td>
                  <td>slope is 2 × u, times the slope of u (the chain rule)</td>
                </tr>
              </tbody>
            </table>
            <p>
              Here each example's miss is <code>u = w × x − y</code>, whose slope is{' '}
              <code>x</code>. The loss squares the miss, so each example contributes{' '}
              <code>2 × u × x</code>. The slope of the loss is the average of those:
            </p>
            <table className="readout">
              <thead>
                <tr>
                  <th scope="col">Example</th>
                  <th scope="col">Miss u = w × x − y</th>
                  <th scope="col">2 × u × x</th>
                </tr>
              </thead>
              <tbody>
                {perExample.map((e) => (
                  <tr key={e.x}>
                    <td>
                      x = {e.x}, y = {e.y}
                    </td>
                    <td>
                      {fmt(w)} × {e.x} − {e.y} = {fmt(e.u)}
                    </td>
                    <td>
                      2 × {fmt(e.u)} × {e.x} = {fmt(e.term)}
                    </td>
                  </tr>
                ))}
                <tr className="total-row">
                  <th scope="row" colSpan={2}>
                    Average = slope at w
                  </th>
                  <td>{fmt(slope)}</td>
                </tr>
              </tbody>
            </table>
            <p>
              This needs only the one weight w, and no second point. It also never uses the
              fact that this curve is a bowl. The same rules would give the slope for any
              loss built from these steps.
            </p>

            <h4>3. Curves that are not bowls</h4>
            <p>
              Part 2 below uses a sigmoid, so its loss is not a bowl. It adds one more rule:
              the slope of a sigmoid output is <code>output × (1 − output)</code>. The chain
              rule multiplies the slopes of all the steps together, from the loss back to each
              weight. Lesson 8 does this through a whole network, which is called
              backpropagation. In PyTorch, <code>loss.backward()</code> does it automatically.
              The two-point method is still useful as a check that a formula is right. These
              lessons were checked that way.
            </p>
          </>
        )}
      </section>

      <section className="try-this">
        <h3>Try this</h3>
        <ul>
          <li>
            Set the rate to 0.05 and press “Run 10 steps”. The dot slides down, and the
            steps get shorter as the slope flattens near the bottom.
          </li>
          <li>
            Reset and set the rate to 0.01. It goes the right way but is slow. A rate that
            is too small wastes time.
          </li>
          <li>
            Reset and set the rate to 0.20. The dot lands on the bottom in a single step.
            For this bowl that is the perfect size, but there is no such number in a real
            network.
          </li>
          <li>
            Reset and set the rate to 0.30. The dot jumps over the bottom to the other side
            each time, but each jump is smaller and it settles. At 0.40 it bounces between
            the same two points forever. At 0.45 each jump is bigger than the last, and the
            weight blows up.
          </li>
        </ul>
        <p>
          The learning rate in the GPT-2 training run was 0.0003. It is much smaller
          because that network has 124 million weights and a much more complicated bowl,
          where a large step is likely to do harm.
        </p>
      </section>

      <h2>Part 2: a smooth neuron learns a logic rule</h2>
      <p className="intro">
        Now back to the neuron from lesson 4 with two inputs, but with a smooth sigmoid
        output (lesson 2) instead of a step. Its output is a number between 0 and 1, such
        as 0.93, not just 0 or 1. The loss is again the average squared miss, this time
        between the output and the correct answer over the four examples. There are now
        three numbers to adjust, w1, w2 and the bias, so there is a bowl in four
        dimensions, which cannot be drawn. The idea is the same. For each number, find
        the slope, and move a little the other way.
      </p>

      <div className="neuron-layout">
        <section aria-label="Smooth neuron" className="panel">
          <LossChart values={losses} />
          <p className="caption">
            The loss after each step. It starts at 0.25, because every output starts at
            0.5, which is a miss of 0.5 on every example.
          </p>

          <div
            className={rightCount === 4 && loss2 < 0.02 ? 'status fired' : 'status'}
            role="status"
            aria-live="polite"
          >
            Step {steps2}: loss = {fmt(loss2)}. {rightCount} of 4 answers round to the right
            result.
            {taskKey === 'xor' && steps2 > 0 && ' XOR is stuck, as it was in lessons 3 and 4.'}
          </div>

          <table className="readout">
            <caption>{task.name} examples</caption>
            <thead>
              <tr>
                <th scope="col">x1</th>
                <th scope="col">x2</th>
                <th scope="col">Output</th>
                <th scope="col">Should be</th>
                <th scope="col">Rounded</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map((x, i) => {
                const ok = rounded[i] === task.targets[i]
                return (
                  <tr key={i}>
                    <td>{x[0]}</td>
                    <td>{x[1]}</td>
                    <td>{fmt(outs[i])}</td>
                    <td>{task.targets[i]}</td>
                    <td>{rounded[i]}</td>
                    <td className={ok ? 'right' : 'wrong'}>{ok ? '✓ right' : '✗ wrong'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <table className="readout">
            <caption>The next update, for each number</caption>
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col">Value</th>
                <th scope="col">Slope</th>
                <th scope="col">Change = −rate × slope</th>
              </tr>
            </thead>
            <tbody>
              {params.map(({ name, key }) => (
                <tr key={key}>
                  <th scope="row">{name}</th>
                  <td>{fmt(p[key], 2)}</td>
                  <td>{fmt(g[key], 4)}</td>
                  <td>{fmt(-lr2 * g[key], 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>What to learn</legend>
            {TASKS.map((t) => (
              <label key={t.key} className="radio">
                <input
                  type="radio"
                  name="gd-task"
                  value={t.key}
                  checked={t.key === taskKey}
                  onChange={() => chooseTask(t.key)}
                />
                {t.name}: {t.blurb}
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Learning rate</legend>
            <Slider
              label="Rate"
              value={lr2}
              min={0.5}
              max={10}
              step={0.5}
              color="#a16207"
              onChange={setLr2}
            />
            <p className="caption">
              The rate is larger here than in part 1 because the slopes are small. Slopes
              depend on the problem, so a good rate does too.
            </p>
          </fieldset>

          <fieldset>
            <legend>Train</legend>
            <div className="button-row">
              <button type="button" disabled={maxed} onClick={() => setPath2(descend(path2, 1, lr2, task.targets))}>
                Step
              </button>
              <button type="button" disabled={maxed} onClick={() => setPath2(descend(path2, 10, lr2, task.targets))}>
                Run 10
              </button>
              <button type="button" disabled={maxed} onClick={() => setPath2(descend(path2, 100, lr2, task.targets))}>
                Run 100
              </button>
            </div>
            <div className="button-row">
              <button
                type="button"
                disabled={path2.length === 1}
                onClick={() => setPath2(path2.slice(0, -1))}
              >
                Undo last step
              </button>
              <button type="button" onClick={() => setPath2([START])}>
                Reset to zeros
              </button>
            </div>
            {maxed && <p className="caption">Stopped at {MAX_STEPS} steps.</p>}
          </fieldset>
        </section>
      </div>

      <section className="try-this">
        <h3>Try this</h3>
        <ul>
          <li>
            Choose AND and press “Step” once. Look at the slopes in the update table. The
            slopes for w1 and w2 are 0, so only the bias changes, and all four outputs
            drop together. This is the same first step you saw in lesson 4. Keep pressing
            “Step” and every output keeps moving a little on every step. The step neuron
            of lesson 4 changed nothing when it was right.
          </li>
          <li>
            Press “Run 100”. At the starting rate of 5, all four answers round correctly
            after only 6 steps, but the loss keeps falling as the outputs creep toward 0
            and 1. They never quite get there, because a sigmoid only reaches 0 or 1 at
            infinity.
          </li>
          <li>
            Watch the loss curve. It falls fast at first and then flattens, as the slopes
            shrink near the bottom, just like the dot in part 1.
          </li>
          <li>
            Lower the rate to 0.5 and compare how many steps AND takes. For AND to get its
            loss below 0.02 it needs about 645 steps at a rate of 0.5, and about 64 steps at
            a rate of 5.
          </li>
          <li>
            Choose XOR and run 100 steps. The loss stays at 0.25, because one neuron cannot
            do XOR, and the weights never move from zero.
          </li>
        </ul>

        <h2>Why smooth matters</h2>
        <p>
          A step output changes only at one point, so its slope is 0 almost everywhere and
          there is nothing to follow downhill. A smooth output has a slope everywhere, so
          every number in the network can be told which way to move. That is why lesson 5
          said that large networks need smooth activation functions.
        </p>

        <h2>Where this shows up in the GPT-2 run</h2>
        <p>
          The training loop in <code>Dist_Train.py</code> does this same thing 124 million
          weights at a time. <code>loss.backward()</code> computes the slope for every
          weight, using the same chain rule as the autograd examples near the start of
          this project, and <code>optimizer.step()</code> moves each weight against its
          slope. AdamW, the optimizer in that script, is a refinement of the simple update
          you used here. It adjusts the step for each weight using a running average of
          that weight's recent slopes.
        </p>

        <h2>What comes next</h2>
        <p>
          The network of lesson 5 has a hidden layer, and its weights cannot be set by
          comparing the output to the answer directly, because the hidden neurons are not
          the output. The next lesson, <strong>backpropagation</strong>, trains that
          network by passing the slope backward through the layers with the chain rule.
        </p>
      </section>
    </article>
  )
}
