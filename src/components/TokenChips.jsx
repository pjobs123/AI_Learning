const COLORS = ['#dbeafe', '#fef3c7', '#dcfce7', '#fce7f3', '#e0e7ff', '#ffedd5']

// Shows spaces as a visible mark so it is clear which token a space belongs to.
export const visible = (token) => token.replace(/ /g, '␣')

// A row of tokens, each in its own colored box. If idOf is given, each box also shows
// the token's ID number underneath. A token with no ID is marked as unknown.
export default function TokenChips({ tokens, idOf, limit = Infinity }) {
  const shown = tokens.slice(0, limit)
  return (
    <div className="token-row">
      {shown.map((t, i) => {
        const id = idOf ? idOf(t) : undefined
        const unknown = idOf && id === null
        return (
          <span
            key={i}
            className={unknown ? 'token unknown' : 'token'}
            style={unknown ? undefined : { background: COLORS[i % COLORS.length] }}
            title={idOf ? (unknown ? 'not in the vocabulary' : `ID ${id}`) : undefined}
          >
            <span className="token-text">{visible(t)}</span>
            {idOf && <span className="token-id">{unknown ? '?' : id}</span>}
          </span>
        )
      })}
      {tokens.length > shown.length && (
        <span className="token-more">… and {(tokens.length - shown.length).toLocaleString()} more</span>
      )}
    </div>
  )
}
