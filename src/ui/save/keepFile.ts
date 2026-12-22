/** Hands a file to the browser to keep, as it would a download. */
export function keepFile({ name, file }: { name: string; file: Blob }): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // The browser has begun to read it by then; until it is let go it is held in memory.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
