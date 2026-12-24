/** Each speed of the clock by what a second of the player's time covers. One per line, slowest first. */
export const SPEED_LABELS: Record<number, { short: string; long: string }> = {
  1: { short: '1 s', long: 'Real time: 1 second' },
  10: { short: '10 s', long: '10 seconds' },
  60: { short: '1 min', long: '1 minute' },
  600: { short: '10 min', long: '10 minutes' },
  3600: { short: '1 hr', long: '1 hour' },
  14400: { short: '4 hr', long: '4 hours' },
  28800: { short: '8 hr', long: '8 hours' },
}

/** A speed as the strip's keys name it: "1 hr". */
export const speedName = (speed: number): string => SPEED_LABELS[speed]?.short ?? `${speed.toLocaleString('en-GB')}×`
