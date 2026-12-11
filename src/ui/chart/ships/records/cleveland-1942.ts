import type { Part, ShipRecord } from '../record.ts'
import { cleveland } from './cleveland.ts'

/**
 * The first Cleveland-class ships as they joined the theatre in 1942-43, before the light-gun fit of 1944-45: the
 * class's record (`cleveland.ts`, Miami's booklet of general plans as corrected to 1946) with the 40 mm mounts the
 * first ships did not have taken off, the after pair of quadruple mounts abreast the after funnel and the two pairs
 * of twin mounts on the main deck. What is left is Columbia's fit as completed by her written record (J. Hays,
 * "Cleveland Class Light Cruiser History", okieboat.com; R. E. Davis, The Ship Model Forum, 2012): two quadruple
 * 40 mm forward of midships, abreast the foremast, and two twin mounts aft of the catapults on the stern.
 *
 * Not drawn, nothing found placing them on Miami's plan: the round bridge these ships had, Miami's square bridge being
 * kept; Cleveland's own four twin 40 mm high on the superstructure; and the three 20 mm beyond the plan's ten.
 */
const LANDED_QUADS = [44.6]
const LANDED_TWINS = [30.75, 71.3]

/** Whether a part is one of the 40 mm mounts or tubs the first ships did not have. */
function isLater(p: Part): boolean {
  if (p.kind === 'tub') return LANDED_QUADS.includes(p.x) || LANDED_TWINS.includes(p.x)
  if (p.kind === 'mount') {
    const middle = Math.round(((p.rect[0] + p.rect[1]) / 2) * 100) / 100
    return LANDED_QUADS.some(x => Math.abs(middle - x) < 0.1) || LANDED_TWINS.includes(middle)
  }
  return false
}

export const cleveland1942: ShipRecord = {
  ...cleveland,
  name: 'Cleveland class (1942)',
  asOf: "1942-43, the first ships as completed: Miami's booklet of general plans with the later 40 mm mounts taken off",
  parts: cleveland.parts.filter(p => !isLater(p)),
}
