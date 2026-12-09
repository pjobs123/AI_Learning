import { useState } from 'react'
import BlockDiagram from '../components/BlockDiagram.jsx'
import { ANIMALS, POSITION_SENTENCES, PRESETS, parameterCount, whoChased } from '../lib/transformer.js'

const link = (href, text) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {text}
  </a>
)

const n = (v) => v.toLocaleString()
const share = (part, total) => `${((100 * part) / total).toFixed(1)}%`
const VECTOR_SIZES = [64, 128, 256, 512, 768, 1024, 1280, 1600, 2048]

function PositionDemo({ sentence, withPosition }) {
  const r = whoChased(sentence, withPosition)
  const winner = r.output[0] > r.output[1] + 0.05 ? 'cat' : r.output[1] > r.output[0] + 0.05 ? 'dog' : null
  return (
    <div className="position-card">
      <p className="position-sentence">“{sentence}”</p>
      <table className="readout">
        <caption>Attention of the final “.”</caption>
        <tbody>
          {r.ws.map((w, j) => (
            <tr key={j}>
              <th scope="row">{w}</th>
              <td className="weight-cell">
                <span className="weight-bar" style={{ width: `${r.weights[j] * 100}%` }} />
              </td>
              <td>{Math.round(r.weights[j] * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Output: cat {r.output[0].toFixed(2)}, dog {r.output[1].toFixed(2)}.{' '}
        <strong>{winner ? `The ${winner} did the chasing.` : 'Cannot tell who chased whom.'}</strong>
      </p>
    </div>
  )
}

export default function TransformerPage() {
  const [withPosition, setWithPosition] = useState(false)
  const [size, setSize] = useState(PRESETS[0])
  const c = parameterCount(size)
  const perHead = size.d / size.heads

  // While a number box is being edited, its text is kept as typed, so it can be cleared
  // and retyped. The count updates whenever the text is a whole number in range.
  const [draft, setDraft] = useState({})
  const set = (field, value) => setSize({ ...size, name: null, [field]: value })
  const numberBox = (field, min, max) => ({
    type: 'number',
    min,
    max,
    value: draft[field] ?? size[field],
    onChange: (e) => {
      setDraft({ ...draft, [field]: e.target.value })
      const v = Number(e.target.value)
      if (e.target.value !== '' && Number.isInteger(v) && v >= min && v <= max) set(field, v)
    },
    onBlur: () => setDraft({ ...draft, [field]: undefined }),
  })
  const choosePreset = (p) => {
    setDraft({})
    setSize(p)
  }

  return (
    <article>
      <h1>{link('https://en.wikipedia.org/wiki/Transformer_(deep_learning_architecture)', 'The Transformer Block')}</h1>
      <p className="intro">
        The last few lessons built the pieces. Text becomes tokens (lesson 11). The model's job
        is to give a probability to every possible next token (lesson 12). Attention lets each
        token draw on the earlier ones (lesson 13). A <strong>transformer</strong> joins these
        with a few more parts into a <strong>block</strong>, and stacks identical blocks one
        after another. This page goes through GPT-2's design from top to bottom.
      </p>

      <div className="neuron-layout">
        <section aria-label="Diagram of GPT-2" className="panel">
          <BlockDiagram />
        </section>
        <section aria-label="What each part does" className="panel block-notes">
          <h2 className="panel-title">The parts, top to bottom</h2>
          <ol>
            <li>
              <strong>Token vector.</strong> Each token ID picks one row of a table, 768
              numbers long. These are learned versions of the hand-set vectors in lesson 10.
              GPT-2's table has 50,257 rows, one per token.
            </li>
            <li>
              <strong>Position vector.</strong> A second table has one row for each position, 256
              in the GPT-2 run. The row for the token's position is added to its token vector.
              The next section shows why.
            </li>
            <li>
              <strong>Layer norm.</strong> Shifts and scales each token's 768 numbers so that
              their average is 0 and their typical size is 1, then multiplies them by learned
              weights and adds learned biases. This keeps the numbers in a steady range as they
              pass through many blocks.
            </li>
            <li>
              <strong>Attention</strong> (lesson 13), with 12 heads. This is the only step
              where tokens share information.
            </li>
            <li>
              <strong>Add the input back in.</strong> Attention's result is added to the vector
              that went into the step, instead of replacing it. This is called a{' '}
              {link('https://en.wikipedia.org/wiki/Residual_neural_network', 'residual connection')}.
              Each step only has to make a correction. During training, the slopes from lesson 8
              also pass straight back through the addition, which helps a network with many
              layers learn.
            </li>
            <li>
              <strong>Feed-forward network.</strong> The same small network is applied to every
              token on its own: 768 inputs, 3,072 hidden neurons and 768 outputs. It is the
              same kind of network as in lessons 5 to 8. Its activation function is GELU, the
              smoother relative of ReLU mentioned in lesson 2. Its result is also added back in.
            </li>
            <li>
              <strong>Repeat.</strong> Each token comes out of a block as 768 numbers, the same
              shape it went in, so the next block can take it. GPT-2 small has 12 blocks, the{' '}
              <code>n_layer=12</code> setting. Each block has its own weights.
            </li>
            <li>
              <strong>Scores and softmax.</strong> After a final layer norm, each token's vector
              is compared with every row of the token table, giving 50,257 scores. Softmax
              (lesson 2) turns them into the probabilities from lesson 12.
            </li>
          </ol>
          <p className="caption">
            Because each token can only see earlier tokens, the model makes a prediction at
            every position at once. A row of 256 tokens gives 255 predictions, each scored
            against the token that really came next. That is why the training script passes{' '}
            <code>labels=input_ids</code>.
          </p>
        </section>
      </div>

      <section className="panel test-panel" aria-labelledby="position-heading">
        <h2 id="position-heading" className="panel-title">
          Why position vectors are needed
        </h2>
        <p>
          In lesson 13, attention scores depended only on what the words were. Here the final “.”
          looks for the animal that did the chasing. Without position, cat and dog look exactly
          the same to it in both sentences, so it cannot tell them apart. With position vectors,
          each word's key also says how near the start it is. The “.” looks for an animal near
          the start, which in these sentences is the one doing the chasing. These numbers are set
          by hand. GPT-2 learns its position vectors in training.
        </p>
        <label className="radio">
          <input
            type="checkbox"
            checked={withPosition}
            onChange={(e) => setWithPosition(e.target.checked)}
          />
          Add position vectors
        </label>
        <div className="progress-grid" aria-live="polite">
          {POSITION_SENTENCES.map((s) => (
            <PositionDemo key={s} sentence={s} withPosition={withPosition} />
          ))}
        </div>
        <p className="caption">
          Without position vectors, both sentences give the same output: {ANIMALS.join(' and ')}{' '}
          get 40% each. Swapping the words only swaps the rows.
        </p>
      </section>

      <section className="panel test-panel" aria-labelledby="count-heading">
        <h2 id="count-heading" className="panel-title">
          Where the weights are
        </h2>
        <p>
          The training script printed <code>Model parameters: 123.8M</code>. This calculator
          counts every learned number for a given size. PyTorch gives exactly the same totals
          for all five GPT-2 sizes below.
        </p>
        <div className="button-row" role="group" aria-label="Model sizes">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className={size.name === p.name ? 'pressed' : undefined}
              aria-pressed={size.name === p.name}
              onClick={() => choosePreset(p)}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="calc-fields">
          <label>
            Vocabulary
            <input {...numberBox('vocab', 1, 500000)} />
          </label>
          <label>
            Context (positions)
            <input {...numberBox('context', 1, 100000)} />
          </label>
          <label>
            Vector size
            <select value={size.d} onChange={(e) => set('d', Number(e.target.value))}>
              {VECTOR_SIZES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label>
            Blocks
            <input {...numberBox('layers', 1, 200)} />
          </label>
          <label>
            Heads
            <input {...numberBox('heads', 1, 64)} />
          </label>
        </div>
        <p className="caption">
          {Number.isInteger(perHead)
            ? `Each head works with ${size.d} ÷ ${size.heads} = ${perHead} of the numbers. The number of heads does not change the count, because the heads split the same numbers between them.`
            : `${size.d} numbers cannot be split evenly between ${size.heads} heads, so a real model could not use this setting. The count below ignores heads.`}
        </p>

        <table className="readout">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">How it is counted</th>
              <th scope="col">Weights</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Token table</th>
              <td>
                {n(size.vocab)} × {size.d}
              </td>
              <td>{n(c.token)}</td>
              <td>{share(c.token, c.total)}</td>
            </tr>
            <tr>
              <th scope="row">Position table</th>
              <td>
                {n(size.context)} × {size.d}
              </td>
              <td>{n(c.position)}</td>
              <td>{share(c.position, c.total)}</td>
            </tr>
            <tr>
              <th scope="row">Attention, all blocks</th>
              <td>
                {size.layers} × {n(c.attention)}
              </td>
              <td>{n(size.layers * c.attention)}</td>
              <td>{share(size.layers * c.attention, c.total)}</td>
            </tr>
            <tr>
              <th scope="row">Feed-forward, all blocks</th>
              <td>
                {size.layers} × {n(c.feedForward)}
              </td>
              <td>{n(size.layers * c.feedForward)}</td>
              <td>{share(size.layers * c.feedForward, c.total)}</td>
            </tr>
            <tr>
              <th scope="row">Layer norms</th>
              <td>
                {size.layers} × {n(c.norms)} + {n(c.finalNorm)}
              </td>
              <td>{n(size.layers * c.norms + c.finalNorm)}</td>
              <td>{share(size.layers * c.norms + c.finalNorm, c.total)}</td>
            </tr>
            <tr>
              <th scope="row">Scores for every token</th>
              <td>reuses the token table</td>
              <td>0</td>
              <td>0%</td>
            </tr>
            <tr className="total-row">
              <th scope="row">Total</th>
              <td />
              <td>{n(c.total)}</td>
              <td>100%</td>
            </tr>
          </tbody>
        </table>
        <p className="caption">
          Attention in one block has four tables of {size.d} × {size.d}: one each to make the
          queries, keys and values, and one to combine the heads. The feed-forward network has
          two tables of {size.d} × {n(4 * size.d)}. Both also have a bias for each output.
        </p>
      </section>

      <section className="try-this">
        <h2>Try this</h2>
        <ul>
          <li>
            Tick “Add position vectors”. The “.” now puts 62% of its attention on the first
            animal in each sentence, so the two sentences give different answers.
          </li>
          <li>
            In the calculator, compare the GPT-2 run with GPT-2 small. The only difference is the
            context, 256 positions instead of 1,024, so only the position table changes. GPT-2
            small has 124,439,808 weights, the “124 million” it is known by.
          </li>
          <li>
            Look at the shares for the GPT-2 run. The token table alone is 31% of the weights.
            Inside each block, two thirds of the weights are in the feed-forward network and one
            third are in attention.
          </li>
          <li>
            Start from the GPT-2 run and change the vector size from 768 to 1,600. Each block
            grows about 4.3 times, not 2 times, because its tables are vector size by vector
            size, so they grow with the square of the vector size. GPT-2 XL uses 1,600 numbers
            and 48 blocks, which gives 1.56 billion weights.
          </li>
          <li>
            Change the number of blocks. With 768 numbers per token, every extra block adds
            7,087,872 weights.
          </li>
        </ul>

        <h2>What has not changed since lesson 1</h2>
        <p>
          Every one of these weights is an ordinary weight or bias, like the ones in lesson 1. The
          network is trained the same way as in lessons 7 to 9: work out the cross-entropy loss
          from lesson 12, find every weight's slope with backpropagation, and move each weight a
          little with AdamW. Lesson 15 follows the GPT-2 training script through those steps.
        </p>
      </section>
    </article>
  )
}
