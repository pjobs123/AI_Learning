import { useState } from 'react'
import FanInDiagram from '../components/FanInDiagram.jsx'
import GlyphView from '../components/GlyphView.jsx'
import PixelEditor from '../components/PixelEditor.jsx'
import WeightMap from '../components/WeightMap.jsx'
import { BLANK, LETTERS, PIXELS, glyph } from '../lib/glyphs.js'
import {
  countRight,
  extraExamples,
  fires,
  isLearned,
  letterExamples,
  total,
  trainPass,
  trainUntilDone,
  trainingSet,
  zeroState,
} from '../lib/charNeuron.js'

const FIRE_BG = '#bbf7d0'
const QUIET_BG = '#ffffff'

export default function CharacterPage() {
  const [target, setTarget] = useState('A')
  const [state, setState] = useState(zeroState)
  // States from before each training pass, so a pass can be undone.
  const [history, setHistory] = useState([])
  const [testPixels, setTestPixels] = useState(() => glyph('A'))
  const [showOutline, setShowOutline] = useState(true)
  const [withExtras, setWithExtras] = useState(false)

  const examples = trainingSet(target, withExtras)
  const learned = isLearned(state, examples)
  const right = countRight(state, examples)
  const extras = extraExamples()
  const extrasRight = withExtras ? countRight(state, extras) : 0
  const testTotal = total(state, testPixels)
  const testFires = testTotal >= 0

  function restart(next = zeroState()) {
    setState(next)
    setHistory([])
  }

  function chooseTarget(letter) {
    setTarget(letter)
    restart()
  }

  function onePass() {
    setHistory([...history, state])
    setState(trainPass(state, examples))
  }

  function untilDone() {
    const { state: finished, trail } = trainUntilDone(state, examples)
    setHistory([...history, ...trail])
    setState(finished)
  }

  function undo() {
    if (history.length === 0) return
    setState(history[history.length - 1])
    setHistory(history.slice(0, -1))
  }

  function togglePixel(i) {
    setTestPixels(testPixels.map((v, j) => (j === i ? 1 - v : v)))
  }

  function flipRandom() {
    const i = Math.floor(Math.random() * PIXELS)
    togglePixel(i)
  }

  return (
    <article>
      <h1>Recognizing a Character</h1>
      <p className="intro">
        So far a neuron had two inputs. A neuron can have as many inputs as you like. Here
        the input is a small picture, 5 pixels wide and 7 tall, so the neuron has{' '}
        <strong>35 inputs</strong>, one per pixel. Each pixel is either on (1) or off (0).
        The neuron has one weight for each pixel, plus a bias, and follows the same rule as
        before: add up <code>weight × pixel</code> for all 35 pixels, add the bias, and
        fire if the total is 0 or more.
      </p>
      <p className="intro">
        Choose a letter for the neuron to detect. Training shows it ten letters, and it
        should fire for the chosen letter and stay quiet for the other nine. This uses the
        same rule as lesson 4, with a step size of 1. Each time the neuron is wrong about
        a letter, every weight whose pixel is on changes by the error, and so does the
        bias. The error is the correct answer (1 or 0) minus the neuron's answer.
      </p>

      <div className="neuron-layout">
        <section aria-label="Training letters" className="panel">
          <h2 className="panel-title">The ten training letters</h2>
          <div className="letter-grid">
            {letterExamples(target).map(({ key: letter, pixels: x, want: wantBit }) => {
              const out = fires(state, x)
              const want = wantBit === 1
              const ok = out === want
              return (
                <div key={letter} className={ok ? 'letter-card' : 'letter-card wrong-card'}>
                  <GlyphView pixels={x} background={out ? FIRE_BG : QUIET_BG} />
                  <div className="letter-name">{letter}</div>
                  <div className="letter-line">should {want ? 'fire' : 'be quiet'}</div>
                  <div className="letter-line">neuron {out ? 'fires' : 'is quiet'}</div>
                  <div className={ok ? 'letter-result right' : 'letter-result wrong'}>
                    {ok ? '✓ right' : '✗ wrong'}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="caption">
            A green background means the neuron fires for that letter, and white means it
            is quiet. The lines under each letter give the correct answer and the neuron's
            answer.
          </p>

          {withExtras && (
            <p className="caption">
              Extra examples, all of which should stay quiet: a blank grid and the{' '}
              {extras.length - 1} pictures with a single pixel on. The neuron is right about{' '}
              <strong>
                {extrasRight} of {extras.length}
              </strong>{' '}
              of them.
            </p>
          )}

          <div className={learned ? 'status fired' : 'status'} role="status" aria-live="polite">
            {learned
              ? `Learned! The neuron is right about all ${examples.length} examples after ${state.passes} passes.`
              : `${right} of ${examples.length} examples right.`}
          </div>
        </section>

        <section aria-label="Controls" className="panel controls">
          <fieldset>
            <legend>Letter to detect</legend>
            <label className="select-row">
              <span>Detect</span>
              <select value={target} onChange={(e) => chooseTarget(e.target.value)}>
                {LETTERS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>

          <fieldset>
            <legend>Train</legend>
            <div className="button-row">
              <button type="button" disabled={learned} onClick={onePass}>
                Train one pass
              </button>
              <button type="button" disabled={learned} onClick={untilDone}>
                Train until done
              </button>
            </div>
            <div className="button-row">
              <button type="button" disabled={history.length === 0} onClick={undo}>
                Undo last pass
              </button>
              <button type="button" onClick={() => restart()}>
                Reset to zeros
              </button>
            </div>
            <p className="caption">
              One pass shows the neuron every training example once, in order. It changes
              its numbers each time it is wrong.
            </p>
            <label className="radio">
              <input
                type="checkbox"
                checked={withExtras}
                onChange={(e) => {
                  setWithExtras(e.target.checked)
                  restart()
                }}
              />
              Also train on a blank grid and single pixels (all should stay quiet)
            </label>
            <p className="caption">
              Changing this resets the neuron, because the training examples change.
            </p>
          </fieldset>

          <fieldset>
            <legend>The 35 weights</legend>
            <WeightMap weights={state.w} outline={showOutline ? glyph(target) : null} />
            <label className="radio">
              <input
                type="checkbox"
                checked={showOutline}
                onChange={(e) => setShowOutline(e.target.checked)}
              />
              Outline the pixels of the letter {target}
            </label>
            <p className="caption">
              Each square is the weight for that pixel. Blue is positive, so that pixel
              being on pushes the neuron toward firing. Red is negative, so it pushes the
              neuron away from firing. Gray is 0, meaning the pixel is ignored. Squares
              with a dark border are the pixels that are on in the letter {target}. Red
              squares without a border are pixels that other letters use and {target}{' '}
              does not.
            </p>
            <table className="readout">
              <tbody>
                <tr>
                  <th scope="row">Bias</th>
                  <td>{state.b}</td>
                </tr>
                <tr>
                  <th scope="row">Passes so far</th>
                  <td>{state.passes}</td>
                </tr>
                <tr>
                  <th scope="row">Mistakes in the last pass</th>
                  <td>{state.mistakes === null ? '—' : state.mistakes}</td>
                </tr>
              </tbody>
            </table>
          </fieldset>
        </section>
      </div>

      <section aria-labelledby="test-heading" className="panel test-panel">
        <h2 id="test-heading">Test the neuron</h2>
        <p className="caption">
          Click pixels to draw your own picture, or load a letter and then change a few
          pixels. The neuron uses its current weights.
        </p>
        <div className="test-layout">
          <PixelEditor pixels={testPixels} onToggle={togglePixel} />
          <div>
            <div className={testFires ? 'status fired' : 'status'} role="status" aria-live="polite">
              Total = {testTotal}, so the neuron {testFires ? 'fires.' : 'is quiet.'}
            </div>
            <div className="button-row">
              <button type="button" onClick={() => setTestPixels(BLANK)}>
                Clear
              </button>
              <button type="button" onClick={flipRandom}>
                Flip a random pixel
              </button>
            </div>
            <label className="select-row">
              <span>Load a letter</span>
              <select
                value=""
                onChange={(e) => e.target.value && setTestPixels(glyph(e.target.value))}
              >
                <option value="">Choose…</option>
                {LETTERS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="fan-in-box">
            <FanInDiagram
              pixels={testPixels}
              weights={state.w}
              bias={state.b}
              total={testTotal}
              fired={testFires}
            />
            <p className="caption">
              The same picture, drawn the way the neuron sees it. Each of the 35 pixels has
              its own line into the neuron. The line's color is the sign of that pixel's
              weight (blue positive, red negative), and thicker means a larger weight.
              Lines from pixels that are off are faded, because an off pixel is 0 and adds
              nothing. The neuron adds up the weight on each bright line, adds the bias,
              and fires if the total is 0 or more.
            </p>
          </div>
        </div>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Before training, look at the ten letters. With every weight at 0 the total is 0
            for everything, so the neuron fires for all ten.
          </li>
          <li>
            Press “Train one pass” a few times and watch the weight squares and the ten
            letters change. Then try “Undo last pass”.
          </li>
          <li>
            After it has learned, load the letter it detects into the test grid. Then press
            “Flip a random pixel” once or twice. Does the neuron still recognize it?
          </li>
          <li>
            Train for A, clear the test grid, and switch on one pixel in the right column
            below the top row. The neuron fires. Then tick the extra examples box, train again, and repeat the
            test.
          </li>
          <li>
            Try a different letter to detect. Some letters need many passes and others need
            only one.
          </li>
          <li>
            Draw a letter that is not one of the ten, such as an X. It was never shown to
            the neuron, so what it does with it is only a side effect of its weights.
          </li>
        </ul>

        <h2>What the weights are really doing</h2>
        <p>
          You might expect the weight picture to look like the letter, but it usually does
          not. Training stops as soon as the neuron is right about all its training examples, so it
          only learns the pixels that tell the chosen letter apart from the other nine. For
          some letters that is a handful of pixels, and many weights stay at 0. The neuron
          does not know what an A is. It knows what separates this A from these nine other
          letters, and the result is only as good as the examples it was shown.
        </p>

        <h2>Fixing it with better examples</h2>
        <p>
          Train for A without the extra examples, then clear the test grid and switch on
          just one pixel in the right column, anywhere below the top row. The neuron fires,
          even though that is not an A, because it was never shown anything like it. Now tick “Also train on a blank
          grid and single pixels” and train again. The neuron now stays quiet for the blank
          grid and for every single pixel, and it still learns all ten letters. The bias
          becomes more negative, so more of the letter has to be on before the neuron fires.
        </p>
        <p>
          There is a cost. A neuron that demands more of the letter is also less forgiving
          when a pixel is flipped. In my tests, for several letters it recognized a letter
          with one pixel flipped less often with the extra examples than without them. Choosing
          which examples to train on changes what the neuron does, and fixing one weakness can
          expose another.
        </p>

        <h2>Two letters, and real images</h2>
        <p>
          To recognize two letters you would use two neurons, each with its own 35 weights,
          one trained to detect each letter. For all ten you would use ten neurons. This is
          how a network learns the{' '}
          <a
            href="https://en.wikipedia.org/wiki/Fashion-MNIST"
            target="_blank"
            rel="noopener noreferrer"
          >
            FashionMNIST
          </a>{' '}
          pictures, a standard set of small gray pictures of clothing in ten classes. Each
          picture is 28 × 28 = 784 pixels, so a neuron looking at one has 784 weights, and
          the network has one output neuron for each of the ten classes. Choosing the strongest one is
          what softmax from lesson 2 is for.
        </p>
      </section>
    </article>
  )
}
