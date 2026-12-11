import { useState } from 'react'
import Slider from '../components/Slider.jsx'
import ValleyMap, { ADAMW_COLOR, PLAIN_COLOR } from '../components/ValleyMap.jsx'
import {
  START,
  adamwStart,
  adamwStep,
  distance,
  loss,
  plainStep,
  slope,
} from '../lib/optimizers.js'

const MAX_STEPS = 1000
const NEAR = 0.05
const HUGE = 1e6

const DEFAULTS = { steep: 25, plainRate: 0.07, adamwRate: 0.2, decay: 0 }

function freshRun() {
  return { plain: [{ ...START }], adamw: [adamwStart({ ...START })] }
}

const blownUp = (p) => !Number.isFinite(p.w1) || !Number.isFinite(p.w2) || Math.abs(p.w2) > HUGE

// Show 0 instead of -0.000, and very large numbers in a readable form.
function fmt(v, d = 3) {
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v) >= 1e5) return v.toExponential(1)
  return (Math.abs(v) < 5 * 10 ** (-d - 1) ? 0 : v).toFixed(d)
}

// The first step at which a path came within NEAR of the lowest point, or -1.
function firstNear(points) {
  return points.findIndex((p) => !blownUp(p) && distance(p) < NEAR)
}

export default function StepsPage() {
  const [settings, setSettings] = useState(DEFAULTS)
  const [run, setRun] = useState(freshRun)

  const { steep, plainRate, adamwRate, decay } = settings
  const steps = run.plain.length - 1
  const plainNow = run.plain[steps]
  const adamwNow = run.adamw[steps]
  const plainBlown = run.plain.some(blownUp)

  function change(next) {
    setSettings({ ...settings, ...next })
    setRun(freshRun())
  }

  function advance(n) {
    const plain = [...run.plain]
    const adamw = [...run.adamw]
    for (let i = 0; i < n && plain.length - 1 < MAX_STEPS; i++) {
      const p = plain[plain.length - 1]
      plain.push(blownUp(p) ? p : plainStep(p, plainRate, steep))
      adamw.push(adamwStep(adamw[adamw.length - 1], adamwRate, decay, steep))
    }
    setRun({ plain, adamw })
  }

  function describe(points, isPlain) {
    const now = points[points.length - 1]
    if (isPlain && plainBlown) {
      const at = points.findIndex(blownUp)
      return `blew up at step ${at}. The steps grew bigger each time, so the weights ran off the map.`
    }
    const near = firstNear(points)
    const where = `w1 = ${fmt(now.w1, 2)}, w2 = ${fmt(now.w2, 2)}, loss ${fmt(loss(now, steep))}`
    return near > 0 ? `${where}. Reached the lowest point (within ${NEAR}) at step ${near}.` : `${where}.`
  }

  // The last step each method took, for the tables.
  const prevPlain = run.plain[steps - 1]
  const plainSlope = steps > 0 && !blownUp(prevPlain) ? slope(prevPlain, steep) : null
  const last = adamwNow.last

  return (
    <article>
      <h1>Taking Steps: Gradient Descent and AdamW</h1>
      <p className="intro">
        Training a network means adjusting its weights so the loss gets smaller. For each
        weight, the computer works out the <strong>slope</strong> of the loss: how much the
        loss changes if that weight changes a little. Lesson 8 shows how those slopes are
        found in a network. This lesson is about the next step: deciding how far to move each
        weight.
      </p>
      <p className="intro">
        Here the loss depends on just two weights, w1 and w2, so it can be drawn as a map as
        shown below with w1 on the x axis and w2 on the y axis. The rings are like the contour
        lines on a topographic map showing the z axis. Each ring joins points with the same
        loss, and the green dot is the lowest point that the final weights should reach. In
        this example, the valley is long and narrow: gentle along w1 and steep across w2. Real
        networks have this problem on a huge scale. Some weights are very sensitive and others
        hardly matter.
      </p>

      <h2>
        <a
          href="https://en.wikipedia.org/wiki/Gradient_descent"
          target="_blank"
          rel="noopener noreferrer"
        >
          Plain gradient descent
        </a>
      </h2>
      <p className="intro">
        Every weight follows the same rule,{' '}
        <code>
          w<sub>n+1</sub> = w<sub>n</sub> − rate × slope
        </code>
        , with the same rate used for all weights. The rate must be small enough that the steepest
        weight does not jump further past its goal with each step, but large enough that the
        weight with the smallest slope can reach the goal in a reasonable number of
        iterations.
      </p>

      <h2>
        <a
          href="https://docs.pytorch.org/docs/2.15/generated/torch.optim.AdamW.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          AdamW
        </a>
      </h2>
      <p className="intro">
        AdamW is the method the GPT-2 training run used. It changes the rule in three ways:
      </p>
      <ol className="intro">
        <li>
          <strong>Momentum.</strong> It uses an average of each weight's recent slopes instead
          of only the latest one. Slopes that flip back and forth cancel out, and slopes that
          keep pointing the same way build up.
        </li>
        <li>
          <strong>A step size for each weight.</strong> It divides that average by the
          typical size of the weight's recent slopes. A steep weight with big slopes is
          divided by a big number, and a gentle weight by a small one. So every weight takes a
          step of roughly the rate in size, however steep its direction is.
        </li>
        <li>
          <strong>Weight decay</strong> (the W in AdamW). On each step it also shrinks every
          weight a little toward zero, which keeps the weights small. Lesson 9 shows why that
          can help.
        </li>
      </ol>

      <div className="neuron-layout">
        <section aria-label="Valley map" className="panel">
          <ValleyMap steep={steep} plainPath={run.plain} adamwPath={run.adamw.map((s) => s.p)} />
          <p className="caption">
            Both methods start at the gray dot. The{' '}
            <span style={{ color: PLAIN_COLOR, fontWeight: 700 }}>blue path</span> is plain
            gradient descent and the{' '}
            <span style={{ color: ADAMW_COLOR, fontWeight: 700 }}>purple path</span> is AdamW.
            The green dot is the lowest point.
          </p>

          <div className="status" role="status" aria-live="polite">
            <p className="status-line">
              <strong>Step {steps}.</strong>
            </p>
            <p className="status-line">
              <span style={{ color: PLAIN_COLOR, fontWeight: 700 }}>Plain:</span>{' '}
              {describe(run.plain, true)}
            </p>
            <p className="status-line">
              <span style={{ color: ADAMW_COLOR, fontWeight: 700 }}>AdamW:</span>{' '}
              {describe(run.adamw.map((s) => s.p), false)}
            </p>
          </div>

          {steps > 0 && (
            <div className="step-tables">
              <table className="readout">
                <caption>Plain: the last step</caption>
                <thead>
                  <tr>
                    <th scope="col">Weight</th>
                    <th scope="col">Slope</th>
                    <th scope="col">Step = rate × slope</th>
                  </tr>
                </thead>
                <tbody>
                  {['w1', 'w2'].map((k) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td>{plainSlope ? fmt(plainSlope[k], 2) : '—'}</td>
                      <td>{plainSlope ? fmt(plainRate * plainSlope[k], 3) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <table className="readout">
                <caption>AdamW: the last step</caption>
                <thead>
                  <tr>
                    <th scope="col">Weight</th>
                    <th scope="col">Slope</th>
                    <th scope="col">Average slope</th>
                    <th scope="col">Typical size</th>
                    <th scope="col">Step = rate × average ÷ size</th>
                  </tr>
                </thead>
                <tbody>
                  {['w1', 'w2'].map((k) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td>{fmt(last.g[k], 2)}</td>
                      <td>{fmt(last.avg[k], 2)}</td>
                      <td>{fmt(last.size[k], 2)}</td>
                      <td>{fmt(last.step[k], 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="caption">
                Both averages start at zero, so for the first few steps AdamW scales them up
                to make up for that. The weight decay shrink is applied as well, but is not
                shown in the table.
              </p>
            </div>
          )}
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Take steps</legend>
            <div className="button-row">
              <button type="button" disabled={steps >= MAX_STEPS} onClick={() => advance(1)}>
                Step
              </button>
              <button type="button" disabled={steps >= MAX_STEPS} onClick={() => advance(10)}>
                Run 10
              </button>
              <button type="button" disabled={steps >= MAX_STEPS} onClick={() => advance(100)}>
                Run 100
              </button>
            </div>
            <div className="button-row">
              <button type="button" onClick={() => setRun(freshRun())}>
                Start over
              </button>
            </div>
            <p className="caption">Both methods take each step together. Up to {MAX_STEPS} steps.</p>
          </fieldset>

          <fieldset>
            <legend>Valley</legend>
            <label className="select-row">
              <span>Steepness of w2</span>
              <select value={steep} onChange={(e) => change({ steep: Number(e.target.value) })}>
                <option value={10}>10 (wide valley)</option>
                <option value={25}>25</option>
                <option value={100}>100 (narrow valley)</option>
              </select>
            </label>
          </fieldset>

          <fieldset>
            <legend>Plain gradient descent</legend>
            <Slider
              label="Rate"
              value={plainRate}
              min={0.005}
              max={0.2}
              step={0.005}
              digits={3}
              color={PLAIN_COLOR}
              onChange={(v) => change({ plainRate: v })}
            />
          </fieldset>

          <fieldset>
            <legend>AdamW</legend>
            <Slider
              label="Rate"
              value={adamwRate}
              min={0.05}
              max={0.5}
              step={0.05}
              color={ADAMW_COLOR}
              onChange={(v) => change({ adamwRate: v })}
            />
            <label className="select-row">
              <span>Weight decay</span>
              <select value={decay} onChange={(e) => change({ decay: Number(e.target.value) })}>
                <option value={0}>0 (off)</option>
                <option value={0.1}>0.1</option>
                <option value={0.2}>0.2</option>
              </select>
            </label>
          </fieldset>
          <p className="caption">Changing any setting starts over.</p>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            With the starting settings, press “Run 10” a few times. The blue path zigzags
            across the valley, because w2 overshoots the floor on every step. The purple path
            takes a smoother curve. In my test, plain gradient descent reached the lowest point
            after 69 steps and AdamW after 89. On a mild valley, a well-chosen plain rate can
            be quicker.
          </li>
          <li>
            Raise the plain rate to 0.08. The blue path bounces across the valley forever and
            never settles. At 0.085 it blows up. With steepness 25, any rate of 0.08 or more
            fails, because the steep direction cannot take bigger steps.
          </li>
          <li>
            Set the steepness to 100. With a plain rate of 0.07 the blue path now blows up
            within 8 steps. It needs a rate below 0.02, and at 0.015 it took 327 steps,
            crawling along w1. AdamW still reached the lowest point at step 89. Its path is
            practically the same at every steepness, because dividing by the typical slope
            size cancels the steepness out.
          </li>
          <li>
            Set the steepness to 10. Now plain gradient descent can use a bigger rate, and at
            0.18 it took only 25 steps. The advantage of AdamW is not that it always wins. It
            is that one rate works for every weight, however steep, so it does not need to be
            tuned for the steepest one.
          </li>
          <li>
            Watch the tables at steepness 100. The slope for w2 can be in the hundreds. Plain
            gradient descent multiplies it by the rate. AdamW divides it by its typical size,
            so its step stays around the rate.
          </li>
          <li>
            Turn on weight decay and run 1000 steps. AdamW now ends up a little short of the
            lowest point, pulled toward w1 = 0, w2 = 0. The stronger the decay, the further
            short it ends up. Decay gives up a little training loss to keep the weights small.
          </li>
        </ul>

        <h2>In the GPT-2 run</h2>
        <p>
          The checkpoint from the GPT-2 run shows how AdamW was set up there. It had a rate of
          0.0003, betas of (0.9, 0.999) and a weight decay of 0.1. The betas set how quickly
          the two averages forget old slopes, and this page uses the same values.
          For every one of the 124 million weights, the checkpoint also stored{' '}
          <code>exp_avg</code>, the average slope, and <code>exp_avg_sq</code>, the average of
          the squared slope, whose square root is the typical size. Those two extra numbers per
          weight are why the checkpoint file was about 1.5 GB, three times the size of the
          weights alone.
        </p>
        <p>
          AdamW uses only slopes. It does not measure how the slope itself changes, which
          would mean finding second derivatives. The typical slope size plays a loosely similar
          role: it tells each weight how cautiously to move.
        </p>
      </section>
    </article>
  )
}
