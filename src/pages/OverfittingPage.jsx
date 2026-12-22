import { useEffect, useMemo, useState } from 'react'
import FitPlot from '../components/FitPlot.jsx'
import NumberBox from '../components/NumberBox.jsx'
import TrainTestChart, { TEST_COLOR, TRAIN_COLOR } from '../components/TrainTestChart.jsx'
import { initNet, makeData, mse, train } from '../lib/overfit.js'

const LR = 0.05
const MAX_STEPS = 20000
const RECORD_EVERY = 50
const STEPS_PER_FRAME = 100
const MAX_SEED = 99

const DEFAULTS = { seed: 7, nTrain: 10, hidden: 20, decay: 0 }

function freshRun(data, hidden) {
  const net = initNet(hidden, 1)
  const point = { step: 0, train: mse(net, data.train), test: mse(net, data.test) }
  return { net, step: 0, history: [point], best: { net, step: 0, test: point.test } }
}

// Train n more steps, recording both losses every RECORD_EVERY steps and keeping the
// network from the step where the loss on new points was lowest.
function advance(run, data, decay, n) {
  let { net, step, best } = run
  const history = [...run.history]
  const target = Math.min(MAX_STEPS, step + n)
  while (step < target) {
    const chunk = Math.min(RECORD_EVERY, target - step)
    net = train(net, data.train, LR, chunk, decay)
    step += chunk
    const point = { step, train: mse(net, data.train), test: mse(net, data.test) }
    history.push(point)
    if (point.test < best.test) best = { net, step, test: point.test }
  }
  return { net, step, history, best }
}

const fmt = (v) => v.toFixed(3)

export default function OverfittingPage() {
  const [settings, setSettings] = useState(DEFAULTS)
  const data = useMemo(
    () => makeData(settings.seed, { nTrain: settings.nTrain }),
    [settings.seed, settings.nTrain],
  )
  const [run, setRun] = useState(() => freshRun(makeData(DEFAULTS.seed), DEFAULTS.hidden))
  const [playing, setPlaying] = useState(false)
  const [showTruth, setShowTruth] = useState(false)
  const [showBest, setShowBest] = useState(true)

  const done = run.step >= MAX_STEPS

  useEffect(() => {
    if (!playing) return undefined
    let id
    const tick = () => {
      setRun((r) => (r.step >= MAX_STEPS ? r : advance(r, data, settings.decay, STEPS_PER_FRAME)))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, data, settings.decay])

  useEffect(() => {
    if (done && playing) setPlaying(false)
  }, [done, playing])

  // Any change of setting starts over, so runs can be compared fairly.
  function change(next) {
    const merged = { ...settings, ...next }
    setPlaying(false)
    setSettings(merged)
    setRun(freshRun(makeData(merged.seed, { nTrain: merged.nTrain }), merged.hidden))
  }

  function restart() {
    setPlaying(false)
    setRun(freshRun(data, settings.hidden))
  }

  const last = run.history[run.history.length - 1]
  const rising = run.best.step > 0 && run.step - run.best.step >= 1000 && last.test > run.best.test * 1.1

  return (
    <article>
      <h1>
        <a href="https://en.wikipedia.org/wiki/Overfitting" target="_blank" rel="noopener noreferrer">
          Overfitting
        </a>
      </h1>
      <p className="intro">
        A network learns from its training examples, but what matters is how well it does on
        examples it has never seen. <strong>Overfitting</strong> is when it learns the
        training examples too closely, including their random noise, and gets worse on new
        ones. It has memorized the practice questions instead of learning the subject.
      </p>
      <p className="intro">
        Here a network with one input, a layer of hidden neurons and one output learns a curve.
        The <span style={{ color: TRAIN_COLOR, fontWeight: 700 }}>blue points</span> are its
        training examples. They follow a hidden pattern, plus some random scatter. The{' '}
        <span style={{ color: TEST_COLOR, fontWeight: 700 }}>orange circles</span> are new
        points from the same pattern that the network never trains on. They are only used to
        measure how well it does on data it has not seen. The purple line is what the network
        has learned. Training is gradient descent and backpropagation, as in lessons 7 and 8.
      </p>

      <div className="neuron-layout">
        <section aria-label="The fit" className="panel">
          <FitPlot
            data={data}
            net={run.net}
            bestNet={run.best.step > 0 ? run.best.net : null}
            showTruth={showTruth}
            showBest={showBest}
          />
          <p className="caption">
            Blue = training points. Orange circles = new points. Purple = the network now.
            {showBest && ' Green = the network at the step where it did best on the new points.'}
            {showTruth && ' Dashed gray = the hidden pattern itself.'}
          </p>

          <div className={rising ? 'status warning' : 'status'} role="status" aria-live="polite">
            Step {run.step.toLocaleString()} of {MAX_STEPS.toLocaleString()}. Training loss{' '}
            <strong>{fmt(last.train)}</strong>, loss on new points <strong>{fmt(last.test)}</strong>.
            {run.best.step > 0 &&
              ` Lowest loss on new points so far: ${fmt(run.best.test)}, at step ${run.best.step.toLocaleString()}.`}
            {rising && ' The loss on new points is rising while the training loss keeps falling. This is overfitting.'}
          </div>

          <TrainTestChart history={run.history} maxSteps={MAX_STEPS} bestStep={run.best.step} />
          <p className="caption">
            <span style={{ color: TRAIN_COLOR, fontWeight: 700 }}>Blue line</span> = loss on
            the training points.{' '}
            <span style={{ color: TEST_COLOR, fontWeight: 700 }}>Orange line</span> = loss on
            the new points. The loss is the average squared miss, as before. Values above 0.3
            are drawn at the top edge.
          </p>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Train</legend>
            <div className="button-row">
              <button type="button" disabled={done} onClick={() => setPlaying(!playing)}>
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                disabled={done || playing}
                onClick={() => setRun(advance(run, data, settings.decay, 500))}
              >
                Train 500
              </button>
              <button
                type="button"
                disabled={done || playing}
                onClick={() => setRun(advance(run, data, settings.decay, 5000))}
              >
                Train 5000
              </button>
            </div>
            <div className="button-row">
              <button type="button" onClick={restart}>
                Start over
              </button>
            </div>
            <p className="caption">Learning rate {LR}. Training stops at {MAX_STEPS.toLocaleString()} steps.</p>
          </fieldset>

          <fieldset>
            <legend>Show</legend>
            <label className="radio">
              <input type="checkbox" checked={showBest} onChange={(e) => setShowBest(e.target.checked)} />
              The network at its best step (green)
            </label>
            <label className="radio">
              <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} />
              The hidden pattern (dashed gray)
            </label>
          </fieldset>

          <fieldset>
            <legend>Settings</legend>
            <label className="select-row">
              <span>Training points</span>
              <select value={settings.nTrain} onChange={(e) => change({ nTrain: Number(e.target.value) })}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={40}>40</option>
              </select>
            </label>
            <label className="select-row">
              <span>Hidden neurons</span>
              <select value={settings.hidden} onChange={(e) => change({ hidden: Number(e.target.value) })}>
                <option value={2}>2</option>
                <option value={5}>5</option>
                <option value={20}>20</option>
              </select>
            </label>
            <label className="select-row">
              <span>Weight decay</span>
              <select value={settings.decay} onChange={(e) => change({ decay: Number(e.target.value) })}>
                <option value={0}>0 (off)</option>
                <option value={0.003}>0.003</option>
                <option value={0.01}>0.01</option>
              </select>
            </label>
            <label className="select-row">
              <span>Data set number</span>
              <NumberBox
                value={settings.seed}
                min={1}
                max={MAX_SEED}
                onChange={(s) => change({ seed: s })}
              />
            </label>
            <p className="caption">
              Changing a setting starts over. The data set number picks where the random
              points fall. The same number always gives the same points, so runs can be
              repeated and compared. “What the data set number does”, further down the page,
              explains more.
            </p>
          </fieldset>
        </section>
      </div>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            With the starting settings (data set 7, 10 training points, 20 hidden neurons),
            press Play. At first both losses fall together, and the purple line becomes a
            smooth curve. In my test the loss on new points was lowest, about 0.064, near step
            1,750.
          </li>
          <li>
            Keep watching. The training loss keeps falling, but the loss on new points starts
            to rise. By step 20,000 the training loss was about 0.016 and the loss on new
            points about 0.17, more than twice as bad as at its best. The purple line bends to
            pass close to each blue point, and swings away from the orange circles between
            them.
          </li>
          <li>
            Tick “The hidden pattern” to see the curve the points really came from. The green
            line, the network at its best step, follows it much more closely than the purple
            line at the end.
          </li>
          <li>
            Change Training points to 40 and train again. With more examples the network
            cannot bend around each one, and in my test the loss on new points was still about
            0.06 at step 20,000.
          </li>
          <li>
            Go back to 10 points and set Weight decay to 0.003. Weight decay pulls every weight
            a little toward zero on each step, which resists sharp bends. In my test the final
            loss on new points was about 0.08, instead of 0.17.
          </li>
          <li>
            Try 2 hidden neurons with 10 points. You might expect a small network to be safe,
            but in my test it still overfit, ending at about 0.15. With only 10 points, even
            a small network has enough freedom if it trains long enough.
          </li>
          <li>
            Try other data sets. In my tests with 10 points and 20 hidden neurons, 8 of the 12
            data sets numbered 1 to 12 clearly overfit within 20,000 steps. The others overfit
            less, or not yet.
          </li>
        </ul>

        <h2>What the data set number does</h2>
        <p>
          The points are made with random numbers. Each point gets a random place along the
          x axis, between −1 and 1, and then random scatter that moves it up or down from the
          hidden pattern. As with the start number in lesson 8, the data set number is the
          seed for those random numbers. So a given data set number, with a given number of
          training points, always gives the same training points and the same 40 new points,
          and the same run. A different number gives different points from the same hidden
          pattern, with the same amount of scatter.
        </p>
        <p>
          The new points come from their own random numbers, separate from the training
          points, so they stay the same when you change the number of training points. That
          way the loss on new points always measures the same thing, and runs with 10, 20 and
          40 training points can be compared fairly. For a given number of hidden neurons, the
          network also starts from the same weights whatever the data set, so the points are
          the only thing the data set number changes. Trying several data sets shows that how
          much a network overfits also depends on which points it happened to get.
        </p>

        <h2>Why the loss on new points cannot reach 0</h2>
        <p>
          The points have random scatter added to them. Even the hidden pattern itself, which
          is the best possible curve, misses each point by that scatter. Measured on the new
          points, its loss is about 0.04 on average across data sets, and about 0.05 for data
          set 7. A training loss far below that, such as the 0.016 reached by step 20,000,
          means the network is fitting the scatter, not the pattern. That is the clearest sign
          of overfitting.
        </p>

        <h2>What helps</h2>
        <ul>
          <li>
            <strong>More data.</strong> The most reliable fix, as the 40-point run shows.
          </li>
          <li>
            <strong>Stopping early.</strong> Keep the network from the step where the loss on
            new points was lowest. That is the green line.
          </li>
          <li>
            <strong>Weight decay.</strong> Keeps the weights small, so the curve stays
            smoother.
          </li>
          <li>
            <strong>Other methods</strong> not shown here, such as dropout, which switches off
            random neurons during training so the network cannot rely on any single one.
          </li>
        </ul>

        <h2>Validation data and test data</h2>
        <p>
          If you use the new points to decide when to stop, they have influenced the result,
          so they are no longer a fair final check. Real projects split the data three ways.
          The training data is learned from. The <strong>validation</strong> data is used to
          choose settings and when to stop. The <strong>test</strong> data is kept untouched
          until the end, for one honest score. On this page one set of new points plays both
          of the last two roles, to keep it simple.
        </p>

        <h2>Where this showed up in the GPT-2 run</h2>
        <p>
          The quick smoke test of the GPT-2 script trained on only 5 batches per epoch, 20,480
          tokens, and saw the same small sample every epoch. Over its last three epochs the
          training loss fell from 7.39 to 6.85 to 6.69, while the validation loss went 7.87,
          7.85, 7.93.
          Validation loss had started to rise, which was overfitting beginning. In the full run,
          with far more data, validation loss fell every epoch, from 3.80 to 3.41. The{' '}
          <code>weight_decay=0.1</code> setting in its AdamW optimizer is the same idea as the
          weight decay on this page, with a different value.
        </p>
      </section>
    </article>
  )
}
