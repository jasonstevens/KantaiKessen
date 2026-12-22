/** What becomes of the war in progress when another takes its place, for the dialogs that do it. */
export function replacedNote(autosave: boolean, stopped: boolean): string {
  if (stopped) return 'The war in progress is replaced. It stopped on an error, so it is not saved again; its earlier saves stay.'
  return autosave ? 'The war in progress is replaced. It is autosaved first.' : 'The war in progress is replaced. Save it first to keep it: autosave is off.'
}
