import { describe, expect, it } from 'vitest'
import { readData } from '../../../sim/data/readData.ts'
import { outlineOf } from '../../../sim/view.ts'
import { paintOf } from '../paint.ts'
import { departuresOf } from './departures.ts'
import { FITS, TRACED, tracedAt } from './records/index.ts'
import { build } from './render.ts'
import { coloursOf, recordOf } from './sprite.ts'

const data = readData()
const options = { extras: true, aircraft: true }

describe('the ships as drawn', () => {
  it('draws every class, from her plan or as a likeness of her type, as parts that lie within her length', () => {
    for (const [classId, shipClass] of Object.entries(data.classes)) {
      const look = { classId, type: shipClass.type, lengthM: shipClass.dimensions.lengthM, beamM: shipClass.dimensions.beamM, outline: outlineOf(data, shipClass), aircraft: { aft: 6, forward: 4 } }
      const record = recordOf(look)
      const items = build(record, coloursOf(paintOf(shipClass.navy, shipClass.type, 0)), options)
      expect(items.length, classId).toBeGreaterThan(1)
      for (const item of items) {
        expect(item.z1, classId).toBeGreaterThanOrEqual(item.z0)
        for (const [x, y] of item.poly) {
          expect(Number.isFinite(x) && Number.isFinite(y), classId).toBe(true)
          expect(x, classId).toBeGreaterThan(-8)
          expect(x, classId).toBeLessThan(108)
          expect(Math.abs(y), classId).toBeLessThan(20)
        }
      }
    }
  })

  it('says, for every part not as her plan draws it, where it lies and what it is taken from instead', () => {
    for (const [classId, shipClass] of Object.entries(data.classes)) {
      const record = recordOf({ classId, type: shipClass.type, lengthM: shipClass.dimensions.lengthM, beamM: shipClass.dimensions.beamM, outline: outlineOf(data, shipClass) })
      for (const departure of departuresOf(record)) {
        expect(departure.source.trim().length, `${classId}: ${departure.what}`).toBeGreaterThan(0)
        if (departure.plan === 'differs') expect(departure.drawn?.trim().length, `${classId}: ${departure.what}`).toBeGreaterThan(0)
        expect(departure.boxes.length, `${classId}: ${departure.what}`).toBeGreaterThan(0)
        for (const [x0, x1, y0, y1] of departure.boxes) expect(x1 >= x0 && y1 >= y0, `${classId}: ${departure.what}`).toBe(true)
      }
    }
  })

  it('keeps a traced record under a class the data has', () => {
    for (const classId of Object.keys(TRACED)) expect(data.classes[classId], classId).toBeDefined()
  })

  it('draws an enemy ship whose class is not known as her type', () => {
    const nagato = data.classes.nagato!
    const look = { type: nagato.type, lengthM: nagato.dimensions.lengthM, beamM: nagato.dimensions.beamM, outline: outlineOf(data, nagato) }
    expect(recordOf(look)).not.toBe(TRACED.nagato)
    expect(recordOf({ ...look, classId: 'nagato' })).toBe(TRACED.nagato)
  })

  it('keeps a class\'s fits in date order, apart, and each her own', () => {
    for (const [classId, fits] of Object.entries(FITS)) {
      expect(TRACED[classId], classId).toBeDefined()
      for (const [index, fit] of fits.entries()) {
        expect(fit.from ?? fit.until, `${classId}: a fit holds for some dates`).toBeDefined()
        if (fit.from !== undefined && fit.until !== undefined) expect(fit.from, classId).toBeLessThan(fit.until)
        expect(fit.record, classId).not.toBe(TRACED[classId])
        const next = fits[index + 1]
        if (next) expect(fit.until !== undefined && next.from !== undefined && fit.until <= next.from, `${classId}: fits overlap`).toBe(true)
      }
    }
  })

  it('draws a class at a date her fit holds from that fit', () => {
    for (const [classId, fits] of Object.entries(FITS)) {
      for (const fit of fits) expect(tracedAt(classId, fit.from ?? fit.until! - 1)).toBe(fit.record)
      expect(tracedAt(classId, undefined)).toBe(TRACED[classId])
    }
  })
})
