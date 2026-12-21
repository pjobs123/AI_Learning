import { useState } from 'react'
import Slider from '../components/Slider.jsx'
import ValleyMap, { ADAMW_COLOR, PLAIN_COLOR } from '../components/ValleyMap.jsx'
import {
  BETA1,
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

// A setting such as 0.2 or 0.98, without extra zeros.
const num = (v) => String(+v.toFixed(3))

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
  // With weight decay, every weight is multiplied by this before each AdamW step.
  const decayFactor = 1 - adamwRate * decay
  const prevAdamw = steps > 0 ? run.adamw[steps - 1].p : null
  // Momentum: the running average of each weight's slope before this step, and the
  // correction for having started at zero.
  const prevAverage = steps > 0 ? run.adamw[steps - 1].m : null
  const correction = 1 - BETA1 ** steps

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
          of only the latest one. Slopes that flip back and forth cancel out, and a weight
          keeps moving the way its recent slopes have pointed. “How momentum works”, further
          down the page, shows the calculation.
        </li>
        <li>
          <strong>A step size for each weight.</strong> It divides that average by the
          typical size of the weight's recent slopes. A steep weight with big slopes is
          divided by a big number, and a gentle weight by a small one. So every weight takes a
          step of roughly the rate in size, however steep its direction is.
        </li>
        <li>
          <strong>Weight decay</strong> (the W in AdamW). On each step it also shrinks every
          weight a little toward zero, which keeps the weights small. “How weight decay
          works”, further down the page, explains it in more detail.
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

          {steps === 0 && (
            <p className="caption">
              Press “Step”, and tables appear here showing how each method worked out its last
              step.
            </p>
          )}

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
                The typical size is the square root of the average of the recent squared
                slopes. Squaring turns a negative slope into a positive number (−7 × −7 = 49),
                so the typical size is always positive, even when the average slope is
                negative. After the first step, for example, the w1 row shows an average slope
                of −7.00 and a typical size of 7.00. Dividing by a positive number keeps the
                sign, so the average slope decides which way the step moves the weight, and the
                typical size only scales how far. When a weight's slope flips back and forth,
                its positive and negative values cancel out in the average but not in the
                squares. The average shrinks while the typical size stays large, so the step
                gets small.
              </p>
              <p className="caption">
                Both averages start at zero, so for the first few steps AdamW scales them up
                to make up for that.{' '}
                {decay > 0
                  ? `Weight decay is on, so before this step each weight was also multiplied by 1 − ${num(adamwRate)} × ${num(decay)} = ${num(decayFactor)}: w1 went from ${fmt(prevAdamw.w1)} to ${fmt(prevAdamw.w1 * decayFactor)}, and w2 from ${fmt(prevAdamw.w2)} to ${fmt(prevAdamw.w2 * decayFactor)}. The step in the table was then taken from there.`
                  : 'Weight decay is off, so no weight is shrunk before its step.'}
              </p>

              <table className="readout">
                <caption>AdamW: how the average slope was worked out</caption>
                <thead>
                  <tr>
                    <th scope="col">Weight</th>
                    <th scope="col">Running average = 0.9 × old + 0.1 × slope</th>
                    <th scope="col">
                      Correction = 1 − 0.9<sup>n</sup>
                    </th>
                    <th scope="col">Average slope = running average ÷ correction</th>
                  </tr>
                </thead>
                <tbody>
                  {['w1', 'w2'].map((k) => (
                    <tr key={k}>
                      <th scope="row">{k}</th>
                      <td>
                        0.9 × {fmt(prevAverage[k])} + 0.1 × {fmt(last.g[k], 2)} ={' '}
                        {fmt(adamwNow.m[k])}
                      </td>
                      <td>
                        1 − 0.9<sup>{steps}</sup> = {correction.toFixed(4)}
                      </td>
                      <td>
                        {fmt(adamwNow.m[k])} ÷ {correction.toFixed(4)} = {fmt(last.avg[k], 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="caption">
                n is the number of steps so far, {steps} here. The correction is the scaling up
                mentioned above, and the result is the average slope in the table “AdamW: the
                last step”.
                “How momentum works”, further down the page, explains the calculation. The
                numbers in this table are rounded, so a sum worked out by hand from them can
                differ slightly in the last digit.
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
            Watch the tables under the map at steepness 100. The slope for w2 can be in the
            hundreds. Plain gradient descent multiplies it by the rate. AdamW divides it by its
            typical size, so its step stays around the rate.
          </li>
          <li>
            With the starting settings, press “Run 10”, then press “Step” one at a time up to
            about step 25, and watch the w2 row in the table “AdamW: how the average slope was
            worked out”, under the map. The weight w2 passes the valley floor at step 15, but
            its average slope stays negative for several more steps, so it keeps climbing. “How
            momentum works” explains why.
          </li>
          <li>
            Set the weight decay to 0.1 and run 1000 steps. AdamW now ends up a little short
            of the lowest point, pulled toward w1 = 0, w2 = 0. In my test, w1 ended at about
            2.82 instead of 3, and w2 at about 0.99 instead of 1. With a decay of 0.2, w1 ended
            at about 2.60. The second note under the table “AdamW: the last step” shows each
            weight being shrunk before its step.
          </li>
        </ul>

        <h2>How momentum works</h2>
        <p>
          Each AdamW step starts the same way as a plain gradient descent step. The computer
          works out each weight's slope at the current values of the weights. That slope is in
          the Slope column of the table “AdamW: the last step”, which appears under the map once
          you press “Step”. Plain gradient descent steps with that slope directly. AdamW instead
          keeps a running average of each weight's slopes, and updates it with the new slope on
          every step:
        </p>
        <p>
          <code>
            running average<sub>n</sub> = 0.9 × running average<sub>n−1</sub> + 0.1 × slope
            <sub>n</sub>
          </code>
        </p>
        <p>
          Here slope<sub>n</sub> is the slope worked out on step n, and running average
          <sub>n−1</sub> is the running average from the step before. The running average starts
          at 0. Each step keeps 90% of it and adds 10% of the new slope, so the earlier slopes
          stay in it, with smaller and smaller shares. After step 1 it is 0.1 × slope
          <sub>1</sub>. Step 2 keeps 90% of that, which is 0.09 × slope<sub>1</sub>, and adds 0.1
          × slope<sub>2</sub>. Step 3 keeps 90% of both and adds 0.1 × slope<sub>3</sub>, which
          gives:
        </p>
        <p>
          <code>
            running average<sub>3</sub> = 0.081 × slope<sub>1</sub> + 0.09 × slope<sub>2</sub>{' '}
            + 0.1 × slope<sub>3</sub>
          </code>
        </p>
        <p>
          So the running average is all the slopes so far added together, each multiplied by its
          share. The newest slope has the largest share, 0.1, and the shares shrink by a factor
          of 0.9 for each step further back.
        </p>
        <p>
          For w1 at the starting settings, the slopes on the first three steps are −7.00, −6.80
          and −6.60. They change because w1 moves, and each step's slope is worked out where w1
          is at the start of that step. After three steps, the running average is 0.081 × −7.00
          + 0.09 × −6.80 + 0.1 × −6.60 = −1.839. The table “AdamW: how the average slope was worked out” gets
          there one step at a time with the first formula: −0.700 after step 1, −1.310 after
          step 2, and 0.9 × −1.310 + 0.1 × −6.60 = −1.839 after step 3.
        </p>
        <p>
          The running average is not yet the average slope, because the shares add up to less
          than 1: 0.1 after one step, 0.09 + 0.1 = 0.19 after two, and 0.081 + 0.09 + 0.1 = 0.271
          after three. That is why −1.839 is much closer to 0 than any of the three slopes.
        </p>
        <p>
          So AdamW divides the running average by the total of the shares. This is the
          correction,{' '}
          <code>
            1 − 0.9<sup>n</sup>
          </code>
          , where n is the number of steps so far. After three steps it is 1 − 0.9<sup>3</sup> =
          1 − 0.729 = 0.271. Dividing by it makes the shares add up to 1, so the result is a
          proper average of the slopes so far, with the newest counting most. For w1 it gives
          −0.700 ÷ 0.1 = −7.00, −1.310 ÷ 0.19 = −6.89 and −1.839 ÷ 0.271 = −6.79. These are the
          numbers in the Average slope column of the table “AdamW: the last step”, and AdamW
          uses them in place of the slope to work out its steps.
        </p>
        <p>
          After about 50 steps, 0.9<sup>n</sup> is close to 0, the shares add up to almost 1, and
          the correction makes almost no difference. By then the last 10 slopes make up about 65%
          of the running average, and the last 20 about 88%. The 0.9 is the first of AdamW's two
          betas. A larger beta remembers further back.
        </p>
        <p>
          The slopes of w1 are getting less steep, but the average slope trails behind, because it
          still remembers the steeper slopes from before. After three steps it is −6.79, while the
          latest slope is −6.60. That lag is what gives momentum its name: a weight keeps moving
          the way it has been going.
        </p>
        <p>
          The weight w2 passes the valley floor at step 15. From step 16 its slope is
          positive, telling it to come back down, but its average slope stays negative through
          step 23, because it still remembers the large negative slopes from before. So w2 keeps
          rising, to about 1.57 after step 23, before it turns back. Momentum smooths out slopes
          that flip back and forth, but it can also carry a weight past its goal.
        </p>
        <p>
          Classic momentum, often used with plain gradient descent, keeps the whole of each new
          slope instead of a 0.1 share: 0.9 × old + slope. After a while its shares add up to
          almost 10 (1 + 0.9 + 0.81 + …), so steady slopes build up speed. In AdamW, after the
          correction, the shares add up to 1, so the average slope is never bigger than the
          biggest slope it is made from.
        </p>
        <p>
          The typical size is worked out the same way, from the squared slopes, with 0.999 (the
          second beta) in place of 0.9, 0.001 in place of 0.1, and a correction of{' '}
          <code>
            1 − 0.999<sup>n</sup>
          </code>
          . Then the square root is taken. With 0.999 it forgets far more slowly. In a long run,
          such as the GPT-2 run, the last 1,000 squared slopes make up only about 63% of it.
          That long memory is why the weights creep closer to the lowest point in “How weight
          decay works”, below. Neither average includes the weight decay, which is applied
          separately. “Why it is called AdamW” explains why that matters.
        </p>

        <h2>How weight decay works</h2>
        <p>
          Weight decay adds one small change to each AdamW step. Before a weight takes its
          normal step, it is multiplied by <code>1 − rate × decay</code>. With a rate of 0.2
          and a decay of 0.1, for example, that is 1 − 0.2 × 0.1 = 0.98, so every weight
          shrinks by 2% toward zero on every step. A weight of 3 first becomes 2.94, and then
          takes the step worked out from its slope, as in the table “AdamW: the last step”
          under the map. Put together, one AdamW step for each weight is:
        </p>
        <p>
          <code>
            w<sub>n+1</sub> = w<sub>n</sub> × (1 − rate × decay) − rate × average slope ÷
            typical size
          </code>
        </p>
        <p>
          The shrink always pulls a weight toward 0, while the slope pushes it toward the
          lowest point. Near the lowest point the slope gets small, and so does the step it
          gives, but the pull of the decay does not get smaller. So the weights end up where
          the push and the pull are about the same size: a little short of the lowest point, on
          the side toward 0. The larger the decay, the further short they end up. With AdamW
          this balance point also moves slowly. The typical slope size still remembers the big
          slopes from early on, which keeps the steps small, and as it gradually forgets them,
          the weights creep a little closer to the lowest point.
        </p>
        <p>
          Why shrink the weights at all? A network with smaller weights tends to give smoother,
          simpler answers, and is less likely to fit the random noise in its training data.
          Lesson 9 shows this. With 10 training points and a weight decay of 0.003, the loss on
          new points at the end of training was about 0.08, instead of 0.17 without decay.
          Weight decay gives up a little training loss in return for a network that often does
          better on new data.
        </p>

        <h3>Why it is called AdamW</h3>
        <p>
          Before AdamW, weight decay was usually added to Adam by putting a little extra, decay ×
          weight, into each weight's slope. That extra then went through the same averaging,
          and the same division by the typical slope size, as the rest of the slope. So a weight
          with big slopes was shrunk less than a weight with small slopes. AdamW, short for
          Adam with decoupled weight decay, keeps the shrink out of the slope and applies it to
          the weight directly, so every weight is shrunk by the same fraction, however steep its
          direction is. Ilya Loshchilov and Frank Hutter described this in 2017, in the paper{' '}
          <a href="https://arxiv.org/abs/1711.05101" target="_blank" rel="noopener noreferrer">
            Decoupled Weight Decay Regularization
          </a>
          .
        </p>
        <p>
          For plain gradient descent, the two ways give exactly the same result, because nothing
          is divided:
        </p>
        <p>
          <code>w − rate × (slope + decay × w) = w × (1 − rate × decay) − rate × slope</code>
        </p>
        <p>
          Lesson 9 trains with plain gradient descent, so there it makes no difference which way
          the decay is added. It only matters for methods like Adam, which give each weight its
          own step size.
        </p>

        <h2>In the GPT-2 run</h2>
        <p>
          The checkpoint from the GPT-2 run shows how AdamW was set up there. It had a rate of
          0.0003, betas of (0.9, 0.999) and a weight decay of 0.1. The betas set how quickly
          the two averages forget old slopes, and this page uses the same values.
          For every one of the 124 million weights, the checkpoint also stored{' '}
          <code>exp_avg</code>, the average slope, and <code>exp_avg_sq</code>, the average of
          the squared slope, whose square root is the typical size. Those two extra numbers per
          weight are why the checkpoint file was about 1.5 GB, three times the size of the
          weights alone. They are the running averages from “How momentum works”, before the
          correction. The checkpoint also stores the step count, 144,760, which is the n in the
          correction. By then 0.9 and 0.999 raised to that power were essentially 0, so the
          correction no longer made any difference.
        </p>
        <p>
          The weight decay worked the way described above. With a rate of 0.0003 and a decay of
          0.1, each step multiplied every one of the 124 million weights by 1 − 0.0003 × 0.1 =
          0.99997. That is a very small shrink, but the run took 144,760 steps. If the slopes had
          never pushed back, the decay alone would have shrunk a weight to about 1.3% of its
          starting size by the end. The checkpoint also records{' '}
          <code>decoupled_weight_decay: True</code>, which is the W.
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
