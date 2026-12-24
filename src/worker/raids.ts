import type { Message } from '../sim/detect/messages.ts'

/** What tells one raid's groups from another raid: who found them, when and where. */
type Found = Pick<Message, 'baseId' | 'id' | 'kind' | 'raid' | 'side' | 'taskForceId' | 'time'>

/** Groups found on bearings this near each other are one raid. */
const SAME_BEARING_DEGREES = 15

/** Whether two groups of aircraft are one raid as the player is told of it: found in one minute by one force or base, on about one bearing, or both overhead. */
export function sameRaid(one: Found, other: Found): boolean {
  if (one.kind !== 'airRaidDetected' || other.kind !== 'airRaidDetected' || one.side !== other.side) return false
  if (Math.floor(one.time / 60) !== Math.floor(other.time / 60) || one.taskForceId !== other.taskForceId || one.baseId !== other.baseId) return false
  if (!one.raid || !other.raid) return one.raid === other.raid
  return Math.abs(((one.raid.bearing - other.raid.bearing + 540) % 360) - 180) <= SAME_BEARING_DEGREES
}

/** The first group told of the raid this one is part of, if it isn't the first itself: each is measured against the first, so a raid doesn't creep round the compass. */
export function firstOfRaid<T extends Found>(message: Found, messages: readonly T[]): T | undefined {
  if (message.kind !== 'airRaidDetected') return undefined
  const firsts: T[] = []
  for (const each of messages) {
    if (each.id >= message.id || each.kind !== 'airRaidDetected' || Math.floor(each.time / 60) !== Math.floor(message.time / 60)) continue
    if (!firsts.some(first => sameRaid(first, each))) firsts.push(each)
  }
  return firsts.find(first => sameRaid(first, message))
}
