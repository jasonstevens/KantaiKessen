import { describe, expect, it } from 'vitest'
import type { MessageView } from '../../sim/view.ts'
import { linesOf } from '../intel/describe.ts'
import type { AlertAction } from '../../worker/alerts.ts'
import { type Alert, KEPT, NEWS_SECONDS, PROPOSAL, SHOWN, aged, cardKey, latestOf, letGo, proposalLines, shownOf, withProposal, withTold } from './alertStack.ts'

let id = 1
const message = (given: Partial<MessageView> = {}): MessageView => ({ id: id++, time: 1000, side: 'allies', kind: 'typhoon', ...given })
const tell = (alerts: readonly Alert[], action: AlertAction, ...messages: MessageView[]): Alert[] => withTold(alerts, messages.map(each => ({ message: each, action })))
const never = (): boolean => false

describe('the staff\'s proposal of special attack', () => {
  const asked = message({ kind: 'specialAttackProposed', baseId: 'leyte' })
  const asks = (alert: Alert): boolean => alert.key === PROPOSAL

  it('has a card for as long as it waits for an answer, and none once it doesn\'t', () => {
    const told = tell([], 'pause', asked, message())
    expect(withProposal(told, true, [asked])).toBe(told)
    // Put in the log alone by the player's own settings, or a save opened with it unanswered: it is on the stack all the same, and holds no clock.
    expect(withProposal([], true, [message(), asked])).toEqual([{ key: PROPOSAL, messages: [asked], stopped: true, holding: false }])
    expect(withProposal(told, false, [asked]).map(alert => alert.key)).not.toContain(PROPOSAL)
  })

  it('is in view however many other cards have stopped the clock since', () => {
    let alerts = letGo(tell([], 'pause', asked))
    for (let each = 0; each < SHOWN + 3; each++) alerts = letGo(tell(alerts, 'pause', message()))
    expect(shownOf(alerts, asks).map(alert => alert.key)).toContain(PROPOSAL)
  })

  it('gives each of its reasons a line', () => {
    expect(proposalLines('The staff proposes kamikaze attacks: aircraft flown into the enemy\'s ships, their crews not to return. Of 412 aircraft sent against carrier forces in the last 180 days, 268 did not return; 71 in 100 of our aircraft are in squadrons of new crews; the enemy is ashore at Leyte.')).toEqual({
      proposed: 'The staff proposes kamikaze attacks: aircraft flown into the enemy\'s ships, their crews not to return.',
      reasons: ['Of 412 aircraft sent against carrier forces in the last 180 days, 268 did not return.', '71 in 100 of our aircraft are in squadrons of new crews.', 'The enemy is ashore at Leyte.'],
    })
  })
})

describe('one event, one card', () => {
  it('gives a raid\'s card the words of what it did, in its place', () => {
    let alerts = tell([], 'show', message({ kind: 'airRaidDetected', flightId: 7 }), message())
    alerts = tell(alerts, 'show', message({ kind: 'airAttack', flightId: 7, taskForceId: 3 }))
    expect(alerts).toHaveLength(2)
    expect(alerts[0]!.messages.map(each => each.kind)).toEqual(['airAttack'])
  })

  it('stops the clock on a raid\'s card for the first special attack, and keeps the staff\'s proposal of it as a question', () => {
    let alerts = tell([], 'show', message({ kind: 'airRaidDetected', flightId: 7 }))
    alerts = tell(alerts, 'pause', message({ kind: 'airAttack', alertKind: 'firstSpecialAttack', flightId: 7, taskForceId: 3 }))
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({ holding: true, stopped: true })
    expect(cardKey(message({ kind: 'specialAttackProposed', baseId: 'tacloban' }))).toBe('question:specialAttack')
  })

  describe('of an action, and of strikes', () => {
    const claim = (given: Partial<MessageView>): MessageView => message({ kind: 'enemyShipSunk', claim: 'made', detail: 'A battleship of contact 7', ...given })
    const strike = (detail: string, given: Partial<MessageView> = {}): MessageView => message({ kind: 'strikeAttacked', shipName: 'Enterprise', shipNavy: 'unitedStates', contactId: 7, report: 50, detail, ...given })

    it('is one card as an action ends, standing for the claims made with it, and headed by the action', () => {
      const alerts = tell([], 'show', claim({ engagementId: 9 }), claim({ engagementId: 9 }), message({ kind: 'battleEnds', engagementId: 9, taskForceName: 'Task Force 64' }), message({ kind: 'battleEnds', engagementId: 9, taskForceName: 'Task Force 67' }))
      expect(alerts).toHaveLength(1)
      expect(latestOf(alerts[0]!).kind).toBe('battleEnds')
      // A claim made in no action, as a submarine's is, has a card of its own.
      expect(tell(alerts, 'show', claim({}))).toHaveLength(2)
    })

    it('is one card as it begins, naming the forces in it', () => {
      const begins = (taskForceName: string): MessageView => message({ kind: 'battleBegins', engagementId: 9, taskForceName })
      const alerts = tell([], 'pause', begins('Sweeping unit'), begins('Screening unit'), begins('Bombardment unit'))
      expect(alerts).toHaveLength(1)
      expect(linesOf(alerts[0]!.messages).map(line => line.text)).toEqual(['Sweeping unit, Screening unit and Bombardment unit are in action.'])
      expect(linesOf(tell([], 'pause', begins('Sweeping unit'))[0]!.messages)[0]!.text).toBe('Sweeping unit is in action.')
    })

    it('is one card of what the groups of a raid did, though the card that found them is gone', () => {
      const attack = (flightId: number, time: number): MessageView => message({ kind: 'airAttack', flightId, report: 60, time, taskForceName: 'Task Force 16', detail: `${flightId} aircraft: no hits.` })
      const alerts = tell([], 'show', attack(20, 1000), attack(21, 1120))
      expect(alerts).toHaveLength(1)
      expect(linesOf(alerts[0]!.messages)).toHaveLength(2)
      // Two hours on it is another raid.
      expect(tell(alerts, 'show', attack(22, 8200))).toHaveLength(2)
    })

    it('is a line for each of the strikes that went in together, with what it claims sunk, and a later one takes the card', () => {
      const alerts = tell([], 'show', strike('5 bomb hits claimed on a carrier.'), claim({ report: 50, detail: 'A carrier of contact 7' }), strike('No hits claimed.', { time: 1600 }))
      expect(alerts).toHaveLength(1)
      expect(latestOf(alerts[0]!).kind).toBe('strikeAttacked')
      expect(linesOf(alerts[0]!.messages).map(line => line.text)).toEqual(['USS Enterprise\'s strike has attacked contact 7. 5 bomb hits claimed on a carrier. Claimed sunk: a carrier.', 'USS Enterprise\'s strike has attacked contact 7. No hits claimed.'])
      expect(linesOf(tell(alerts, 'show', strike('1 bomb hit claimed on a carrier.', { time: 20_000 }))[0]!.messages)).toHaveLength(1)
    })
  })

  describe('of a raid in groups', () => {
    const group = (flightId: number, bearing: number, given: Partial<MessageView> = {}): MessageView => message({ kind: 'airRaidDetected', flightId, taskForceId: 3, taskForceName: 'Task Force 16', by: 'radar', aircraft: 23, raid: { nmi: 60 + flightId, bearing, fighters: 0 }, ...given })
    const texts = (alert: Alert | undefined): string[] => linesOf(alert?.messages ?? []).map(line => line.text)

    it('is one card for those found in one minute by one force on about one bearing, across north too', () => {
      const alerts = tell([], 'pause', group(1, 241), group(2, 243), group(3, 243))
      expect(alerts).toHaveLength(1)
      expect(texts(alerts[0])).toEqual(['Air raid coming in: about 69 aircraft in 3 groups, 61 nmi off, bearing 241°, found by radar from Task Force 16. No fighters aloft to meet them.'])
      expect(tell([], 'pause', group(1, 355), group(2, 5))).toHaveLength(1)
    })

    it('is another card from another quarter, another minute or another force', () => {
      expect(tell([], 'pause', group(1, 241), group(2, 257), group(3, 241, { time: 1100 }), group(4, 241, { taskForceId: 4 }))).toHaveLength(4)
    })

    it('has a line for what each group has done, and one for those still coming', () => {
      let alerts = tell([], 'pause', group(1, 241), group(2, 243), group(3, 243))
      alerts = tell(alerts, 'show', message({ kind: 'airAttack', flightId: 2, taskForceId: 3, taskForceName: 'Task Force 16', detail: '23 aircraft.' }))
      expect(alerts).toHaveLength(1)
      expect(texts(alerts[0])).toEqual(['Task Force 16 attacked from the air by 23 aircraft.', 'About 46 more aircraft in 2 groups were found with them.'])
    })
  })

  it('tells a ship\'s hits, crippling and loss on one, and two ships\' on two', () => {
    const alerts = tell([], 'show', message({ kind: 'shipHit', shipId: 'a' }), message({ kind: 'shipHit', shipId: 'b' }), message({ kind: 'shipCrippled', shipId: 'a' }), message({ kind: 'shipSunk', shipId: 'a' }))
    expect(alerts.map(alert => latestOf(alert).kind)).toEqual(['shipSunk', 'shipHit'])
  })

  it('keeps a question apart from the ship\'s news, until she sinks', () => {
    let alerts = tell([], 'pause', message({ kind: 'shipDisabled', shipId: 'a' }))
    alerts = tell(alerts, 'show', message({ kind: 'shipHit', shipId: 'a' }))
    expect(alerts.map(alert => latestOf(alert).kind)).toEqual(['shipDisabled', 'shipHit'])
    alerts = tell(alerts, 'pause', message({ kind: 'shipSunk', shipId: 'a' }))
    expect(alerts.map(alert => latestOf(alert).kind)).toEqual(['shipSunk'])
  })

  it('puts the sightings of a minute on one card, a line each, large forces apart from small', () => {
    const at = (time: number, alertKind?: 'largeForceSighted'): MessageView => message({ kind: 'contactSighted', time, contactId: id, ...(alertKind && { alertKind }) })
    const alerts = tell([], 'show', at(600), at(630), at(600, 'largeForceSighted'), at(660))
    expect(alerts.map(alert => alert.messages.length)).toEqual([2, 1, 1])
  })

  it('leaves two of anything else as two', () => {
    expect(cardKey(message({ kind: 'landingBegun', baseId: 'wake' }))).not.toBe(cardKey(message({ kind: 'landingBegun', baseId: 'wake' })))
  })
})

describe('a card that stopped the clock', () => {
  it('holds it until the clock goes again, and stays when it does', () => {
    const alerts = tell([], 'pause', message())
    expect(alerts[0]).toMatchObject({ stopped: true, holding: true })
    expect(letGo(alerts)[0]).toMatchObject({ stopped: true, holding: false })
    const quiet = letGo(alerts)
    expect(letGo(quiet)).toBe(quiet)
  })

  it('stays one when later news takes its words', () => {
    const alerts = letGo(tell([], 'pause', message({ kind: 'airRaidDetected', flightId: 7 })))
    expect(tell(alerts, 'show', message({ kind: 'airAttack', flightId: 7 }))[0]).toMatchObject({ stopped: true, holding: false })
  })

  it('is lowest and in view whatever comes with it or after it, however many there are', () => {
    for (const many of [1, 3, SHOWN, SHOWN + 3]) {
      const holding = Array.from({ length: many }, () => message())
      let alerts = tell([], 'show', message(), message(), message(), message(), message(), message())
      alerts = tell(alerts, 'pause', ...holding)
      alerts = tell(alerts, 'show', message(), message(), message(), message(), message(), message())
      const shown = shownOf(alerts, never).map(alert => latestOf(alert))
      expect(shown.slice(-many)).toEqual(holding)
      expect(shown).toHaveLength(Math.max(SHOWN, many))
    }
  })

  it('is never dropped to make room, nor is one that stopped it before news is', () => {
    const first = message()
    const second = message()
    let alerts = letGo(tell([], 'pause', first))
    alerts = tell(alerts, 'pause', second)
    alerts = tell(alerts, 'show', ...Array.from({ length: KEPT * 2 }, () => message()))
    expect(alerts).toHaveLength(KEPT)
    expect(alerts.slice(0, 2).map(latestOf)).toEqual([first, second])
    const held = tell([], 'pause', ...Array.from({ length: KEPT + 5 }, () => message()))
    expect(held).toHaveLength(KEPT + 5)
  })

  it('is not hidden by news once the clock is going, and the latest news still has a place', () => {
    const stopped = [message(), message(), message()]
    let alerts = letGo(tell([], 'pause', ...stopped))
    const news = [message(), message(), message(), message()]
    alerts = tell(alerts, 'show', ...news)
    expect(shownOf(alerts, never).map(latestOf)).toEqual([...stopped, news.at(-1)])
  })
})

describe('a card of news', () => {
  it('goes after its time, and one that stopped the clock or asks something never does', () => {
    const asking = message()
    let alerts = letGo(tell([], 'pause', message()))
    alerts = tell(alerts, 'show', message(), asking)
    const asks = (alert: Alert): boolean => latestOf(alert) === asking
    let ages = aged(new Map(), alerts, asks, NEWS_SECONDS - 1)
    expect(ages.gone).toEqual([])
    ages = aged(ages.ages, alerts, asks, 1)
    expect(ages.gone).toEqual([alerts[1]!.key])
    expect(aged(ages.ages, alerts, asks, 100_000).gone).toEqual([alerts[1]!.key])
  })

  it('has its time over again when it is given new words', () => {
    const alerts = tell([], 'show', message({ kind: 'airRaidDetected', flightId: 7 }))
    const { ages } = aged(new Map(), alerts, never, NEWS_SECONDS - 1)
    expect(aged(ages, tell(alerts, 'show', message({ kind: 'airAttack', flightId: 7 })), never, 2).gone).toEqual([])
  })
})
