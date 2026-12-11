import type { ReactNode } from 'react'

interface SwitchProps {
  /** What it switches: its name. */
  label: string
  /** Shorter words to show, where the name is long for its place. */
  text?: string
  /** Said on hover. */
  title?: string
  /** What is drawn before the words: the staff mark, or a track and knob. */
  mark: ReactNode
  on: boolean
  onChange: (on: boolean) => void
  /** The kind of switch, for its look. */
  className: string
}

/**
 * The interface's one kind of switch: a button with the `switch` role, its mark and its words, lit while it is on.
 * It is the same size on as off, so nothing beside it moves (`CLAUDE.md`).
 */
export function Switch({ label, text, title, mark, on, onChange, className }: SwitchProps) {
  return (
    <button type="button" role="switch" className={`switch ${className}`} aria-checked={on} aria-label={label} title={title} onClick={() => onChange(!on)}>
      {mark}
      <span>{text ?? label}</span>
    </button>
  )
}
