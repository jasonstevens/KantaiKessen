import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { assembleData } from './assemble.ts'
import { checkData } from './check.ts'
import { readDataFiles } from './readData.ts'

const files = readDataFiles()

describe('the historical data', () => {
  it.each(Object.keys(files).sort())('%s has the shape of its kind', path => {
    // A navy's part of a scenario is read along with the scenario it belongs to.
    const scenario = path.startsWith('scenarios/') ? `${path.slice(0, path.lastIndexOf('/'))}/scenario.json` : path
    expect(() => assembleData({ [scenario]: files[scenario], [path]: files[path] }, true)).not.toThrow()
  })

  it.each(Object.keys(files).sort())('%s says all of it itself, leaning on nothing its schema would fill in', path => {
    // The app takes the files as they are, unparsed (`bundle.ts`), so what only the schema supplied would be missing in play.
    const scenario = path.startsWith('scenarios/') ? `${path.slice(0, path.lastIndexOf('/'))}/scenario.json` : path
    const read = { [scenario]: files[scenario], [path]: files[path] }
    expect(assembleData(structuredClone(read), false)).toStrictEqual(assembleData(structuredClone(read), true))
  })

  it('follows the rules between its entries and against the chart', () => {
    const { mask } = loadWorld()
    expect(checkData(assembleData(files, true), mask)).toEqual([])
  })

  it('refuses a unit formed from one that is not there, is the enemy\'s or came later', () => {
    const { mask } = loadWorld()
    const data = assembleData(files, true)
    data.airUnits['253rd-air-group']!.formedFrom = ['Nobody', 'No. 6 Squadron RAAF']
    data.groundUnits['1st-provisional-marine-brigade']!.formedFrom = ['nobody', 'ija-2nd-division', '6th-marine-division']
    const problems = checkData(data, mask).filter(each => each.includes('it was formed from'))
    expect(problems).toHaveLength(5)
  })
})
