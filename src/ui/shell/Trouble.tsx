interface TroubleProps {
  title: string
  text: string
  /** What the button does, and its name. */
  action: string
  onAction: () => void
}

/** What stands in place of the game when it can't be opened: what went wrong, and the way on. */
export function Trouble({ title, text, action, onAction }: TroubleProps) {
  return (
    <main className="trouble" role="alert">
      <h1>{title}</h1>
      <p>{text}</p>
      <button type="button" className="primary" onClick={onAction}>{action}</button>
    </main>
  )
}
