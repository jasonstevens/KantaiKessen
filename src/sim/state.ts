import type { SimTime } from './core/clock.ts'
import type { RandomState } from './core/random.ts'
import type { SpecialAttack } from './air/special.ts'
import type { AirOrder, Flight, Squadron } from './air/types.ts'
import type { Command } from './command.ts'
import type { GameData, ShipType } from './data/schema.ts'
import { type StaffEstimate, newEstimate } from './ai/estimate.ts'
import type { Contest } from './ai/contest.ts'
import type { StaffPlan } from './ai/plans.ts'
import type { LookOut } from './intel/looks.ts'
import type { Passage, Repair } from './logistics/passage.ts'
import type { EnemyAttacked } from './detect/afterAction.ts'
import type { Struck } from './detect/battleClaims.ts'
import type { Contact } from './detect/contacts.ts'
import type { DiaryEntry } from './diary.ts'
import type { Message } from './detect/messages.ts'
import type { AdmiralState } from './unit/admiral.ts'
import type { FleetState } from './unit/fleet.ts'
import type { Side, TaskForce } from './unit/taskForce.ts'
import type { Position } from './world/geometry.ts'
import type { LandMask } from './world/landMask.ts'

/**
 * Raised whenever the shape of the state changes, or the world it is played on does (18: the weather's lows
 * sharpened, their cold fronts narrow with a dry slot behind, and typhoons' cloud thinner outside their centres, so a
 * war's weather is not what it was; 19: the land mask rebuilt from GSHHG, which moves routes, bases and positions; 20:
 * the cold fronts curved, tapering and breaking up along their length; 21: the land mask's finer level from
 * OpenStreetMap's coast in the harbours and straits, which moves routes and positions there; 22: fuel at sea, tows,
 * dry ships and rendezvous, and ships starting with their tanks as history had them; 23: ships in port at their
 * berths, and sunk or beached where they lie; 24: the wartime coast at Kure and Yokosuka, which moves the land mask
 * there; 25: the line merged from GitHub, which numbered its own changes 16 to 18 apart from these: the admirals
 * commanding task forces, the night action's light, fires and smoke, and strikes flown section by section with their
 * meetings and attacks kept; 26: carriers' forces turn into the wind, a task force's order to hold its course and its
 * run into the wind kept; 27: raids on bases and harbours flown section by section, a raid's attack kept with its
 * base, its runs on a field and its fighters strafing; 28: admirals travel to a new post and fly their flags ashore,
 * and a run or covering force has its arrival timed by night or day; 29: an admiral's time ashore since he was last at
 * sea, which the staff's choice of admiral weighs; 30: surface battles: what each ship sees for herself, secondary
 * batteries, a force's confusion at night, ships fallen out, and ships disabled and what is to be done with them;
 * 31: the side a ship last fired her side tubes on, when she last fired torpedoes, and since when a carrier's hangar
 * has been alight; 32: fleets, and the one each task force is in; 33: the hits a ship had already taken when she went
 * into action; 34: carrier battles as `doc/simulation/air.md` has them: the track a contact has made good, a strike's
 * navigation, deckloads and waves, strikes held armed and their loads, patrols' heights, air actions, scouts' lines and
 * what they hold in sight; 35: the theatre staffs' picture of the enemy and their plans; 36: damage as `doc/damage-design.md`
 * has it: machinery spaces divided by a centreline bulkhead, holes above the waterline, the girder, petrol and ordnance, and
 * salvage parties; 38: a carrier force's run clear of enemy warships; 39: bases as `doc/bases-design.md` has them, their
 * guns, fields, ground and unloading, and 37 was theirs before the two were joined; 42: looks into enemy bases and what the
 * staffs' plans rest on; 43: armies on the road between bases, bridges blown, when each side's ships last called at a base,
 * its water and its hunger, and the men each side has had taken prisoner; 47: a hulk sunk by torpedoes, guns or sea valves that
 * may not sink her, or left adrift; 48: ships of the home islands' trade, those of them in port between voyages, what its forces draw
 * at a home port, and convoys in port for a typhoon, 44 to 46 being other branches'; 49: when ships bound for a base were last
 * stopped; 50: what a field's aircraft are armed with for ships, and the torpedoes flown off it; 51: where each side's heavy
 * ships were lately torpedoed by submarines; 52: word of a base that has grown; 57: a ship's
 * shafts thrown by a torpedo; 58: what is wrong with a ship in a yard's hands, those being patched for passage, and the
 * work a patched ship still wants; 61: what each side's last carrier raid on a base found and cost; 63: the air war's new
 * records (`doc/simulation/air.md`); 66: the submarine war as `doc/simulation/submarines.md` has it: boats' approaches, attacks
 * with real torpedoes, hunts, crews and refits, 53 to 56, 59, 60, 62, 64 and 65 being other branches'; 67: what a side has been told of a contact and of a capital ship hit;
 * 68: the ship each claim was truly made on, what a ship in action believes of those she has fired on, where a force lay, the men taken off a beach and the war diary; 69: what the diary reports of each action; 70: a landing that waits for the guns over its beach to be shelled; 71:
 * kamikaze attacks, whether Japan has come to them and what they have cost and done, the strikes each side has flown at forces with a carrier
 * and lost by the day, for a year and a half, and aircraft crashing into ships and reported so; 72: merchant ships in forward harbours, and what ships draw from a base); a save from another format is refused, not converted.
 */
export const STATE_FORMAT = 72

/** A command as it was applied, so a war can be replayed from its seed and this log. */
export interface LoggedCommand {
  time: SimTime
  command: Command
}

/**
 * A ship in the war, by its id in the data. It is in a task force, or at a base (able to sail unless laid up), or
 * still outside the theatre.
 */
export interface ShipState {
  id: string
  side: Side
  /** The fuel in her tanks, in tons. */
  fuelTons: number
  /** Oil carried over and above her tanks, in drums or spare spaces, for her own tanks and her force's small ships (`logistics/atSea.ts`). */
  extraOilTons?: number
  taskForceId?: number
  base?: string
  /** Her berth at her base, where the scenario gives it: its name and her place in it, 0 inboard. Gone when she sails. */
  berth?: { name: string; slot?: number }
  /** Sunk or beached where she lies at her base until this time (`doc/interface.md`, "Ships in port"). */
  settled?: { how: 'beached' | 'sunk'; until: SimTime }
  /** Unable to sail until this time, and why. */
  laidUp?: { until: SimTime; why: string }
  /** A merchant ship made out of a count for a raid while unloading: what is still aboard her, and where she came from (`logistics/harbours.ts`). */
  hold?: { oilTons: number; suppliesTons: number; home: string; since: SimTime }
  /** What the yard has in hand of her while she is laid up with damage, and her being got ready to go on before it is mended (`logistics/passage.ts`). */
  repair?: Repair
  passage?: Passage
  /** She is to be mended where she lies: the player has said so, or the staff found no way to send her on. */
  staysInYard?: true
  /**
   * Outside the theatre: where, and when and where it joins, if it does. One coming out from the Atlantic reaches
   * the chart `through` the Panama Canal or round Cape Horn at that time, and steams on to the base (`logistics/canal.ts`).
   */
  elsewhere?: { where: string; arrives?: { time: SimTime; base: string; through?: 'canal' | 'horn' } }
  /** Her own motion and gunnery, while her task force is in an engagement. */
  battle?: ShipBattle
  /** Unset while she is undamaged. */
  damage?: ShipDamage
  /** Rounds left for each gun of each turret; unset until she first fires. */
  rounds?: number[]
  /** Rounds left for each gun of each battery that fires at ships; unset until one first fires (`combat/secondary.ts`). */
  secondaryRounds?: number[]
  /** Torpedoes in the tubes of each mount group and the reloads for it; unset until she first launches. */
  tubes?: number[]
  reloads?: number[]
  /** For each mount group carried along her sides, the side it was last fired on, whose tubes are empty; gone when they are loaded again. */
  firedSides?: ('port' | 'starboard' | null)[]
  /** Star shell left for her guns; unset until she first fires one (`combat/light.ts`). */
  starShells?: number
  /** When the tubes will have been reloaded. */
  reloadAt?: SimTime
  /** The player has her conn: her helm, target and torpedoes are theirs. */
  conned?: boolean
  /** When her own crew is closed up, where her force was caught unready and she has been hit. Gone when the action ends. */
  readyAt?: SimTime
  /** The captain's orders while conned. */
  helm?: { heading: number; speedKnots: number }
  orderedTargetId?: string
  /** `seen`: the enemy had her force in sight when she went, so he knows of it. */
  sunk?: { time: SimTime; position: Position; how: string; seen?: boolean }
  /** A submarine's battery, 0 to 1; unset, it is full. */
  battery?: number
  /** A submarine: the patrols she has finished, which make her crew (`combat/submarinePractice.ts`). */
  patrols?: number
  /** A submarine: she has been on her station since she was last in port, and is due a refit there (`logistics/patrols.ts`). */
  patrolled?: true
  /** A submarine hurt by the escorts: she goes home, and is easier sunk until she is mended. */
  shaken?: true
  /** A submarine: when the next torpedo is loaded at each end, as she reloads one at a time (`combat/torpedo.ts`). */
  loadsAt?: (SimTime | null)[]
  /** Depth charges she has left; unset, all she carries (`combat/submarineHunt.ts`). */
  depthCharges?: number
  /** Ordered out of the theatre: she goes when she is next in port. */
  withdraw?: boolean
  /** In a yard being rebuilt: the class she comes out as, and when (`logistics/rebuild.ts`). */
  rebuilding?: { class: string; until: SimTime }
  /**
   * In a yard for a minor refit: the class she comes out as, when, and what laid her up before it, to go back to if
   * the refit is put off (`logistics/refit.ts`).
   */
  refitting?: { class: string; until: SimTime; laidUp?: { until: SimTime; why: string } }
  /** Her side has put off her refit until she next sails from port (`logistics/refit.ts`). */
  refitDeferred?: boolean
  /** Her side keeps her in the theatre for good, whatever recall comes (`logistics/recall.ts`). */
  kept?: boolean
}

export interface RepairParty {
  compartment: number
  /** 1 at full strength; men are lost with the spaces they are in. */
  strength: number
  task: 'fire' | 'flood' | 'idle'
}

/** One per line, in name order. */
export const DECISION_KINDS = [
  'abandonShip',
  'counterFlood',
  'floodMagazine',
  'jettisonTorpedoes',
  'salvageParty',
] as const

export type DecisionKind = (typeof DECISION_KINDS)[number]

/** A decision the damage control officer has put to the captain. */
export interface Decision {
  id: number
  kind: DecisionKind
  /** The spaces it would flood, where it floods any. */
  compartments: number[]
  /** The officer's reason and estimate. */
  reason: string
  raised: SimTime
  /** Left unanswered past this, the ship decides. */
  deadline: SimTime
}

/** A ship's damage, by compartment and system in the order of her model's (`combat/shipModel.ts`). There are no hit points. */
export interface ShipDamage {
  /** Water in each compartment, in cubic metres. */
  flood: number[]
  /** The area of the holes open to the sea in each compartment, in square metres. */
  breach: number[]
  /** The area by which each compartment's bulkheads leak to its neighbours. */
  leak: number[]
  /** The area of the holes in the side of each compartment above the waterline, in square metres: they pass the sea only when it reaches them. */
  riddled: number[]
  /** How much of that is in her port side; the rest is in her starboard. A list puts one under and lifts the other clear. */
  riddledPort: number[]
  /** Set at her first hit: whether her doors, hatches and scuttles stand open, as they do in a ship caught unready, and until when. */
  doors?: { open: boolean; until: SimTime }
  /** What is torn between two compartments, in square metres, by their numbers as "3/7", the lower first. */
  torn: Record<string, number>
  /** The engine rooms open to the sea by the tunnel of a shaft thrown out of line, which no party can stop. */
  tunnel: number[]
  /** The seconds a party has given to making each flooded compartment's boundaries tight. */
  boundary: number[]
  /** What torpedoes and mines have cut of the hull's strength amidships: where, in metres from the bow, the share of it, and how long a hole. */
  girder: { atM: number; loss: number; holeM: number }[]
  /** The end she has lost, and the section it is gone from. */
  ends?: { bow?: number; stern?: number }
  /** How her petrol for aircraft stood when she was first hit; since when it has leaked from her tanks, and how full of its vapour she is, 0 to 1; whether it has burnt or exploded; and the compartment of the tanks that leak. */
  fuel?: { state: 'inUse' | 'purged' | 'secured'; leakingSince?: SimTime; vapour: number; spent?: true; tanks?: number }
  /** Armed aircraft, and weapons lying loose, where a hangar fire can reach them. */
  ordnance?: number
  /** When one last went off. */
  ordnanceAt?: SimTime
  /** What there is in a carrier's hangar to burn, 0 to 1: the most any bomb found there. */
  hangarLoad?: number
  /** The sprinklers in her hangar have been got on. */
  sprinklers?: true
  /** The water put into her fighting fires, by hoses, sprinklers and cut mains, in tons: what the pumps have since lifted is not taken off. */
  fireWaterTons: number
  /** How fiercely each compartment burns, 0 to 1. */
  fire: number[]
  /** How much of what could burn in each compartment has, 0 to 1. */
  burnt: number[]
  /** How near each magazine compartment is to exploding from the heat, 0 to 1. */
  heat: number[]
  /** Each system's state: 1 working, 0 destroyed. */
  systems: number[]
  /** Compartments flooded on purpose: counter-flooding and magazines. */
  deliberate: number[]
  /** Those of them that have filled, and whose valves to the sea are shut again. */
  shut: number[]
  parties: RepairParty[]
  /** The machinery spaces whose watch the fire above has driven out. */
  smokedOut: number[]
  /** When each cut riser of the fire main was cut, by its system: it pours until it is shut off. */
  risersCut: Record<number, SimTime>
  crewLost: number
  shellHits: number
  torpedoHits: number
  bombHits: number
  /** Bombs that burst inside her, holds a torpedo, mine or near miss laid open, and the sections whose machinery the water has stood in: the yard's work (`combat/damage/repair.ts`). */
  bombsInside: number
  opened: number
  drowned: number[]
  /** A carrier's flight deck is holed and can't work aircraft until this time. */
  deckOutUntil?: SimTime
  /** Days of yard work heavy weather has made of her hull: sprung plates, buckled frames, a folded flight deck. */
  stormDays?: number
  /** When she was patched for passage: her holes are stopped, and nothing more is mended (`logistics/passage.ts`). */
  patched?: SimTime
  /** The yard's work still owed on her where some of it is done or more was found, in days at a fleet base, and what her damage as it stood then came to by itself. */
  owed?: { days: number; bill: number }
  /** When her side was last told of what the weather did to her. */
  toldStorm?: SimTime
  /** Degrees, positive to starboard. */
  list: number
  /** Metres by the bow, negative by the stern. */
  trimM: number
  floodTons: number
  decisions: Decision[]
  /** Decisions turned down, not to be put again until a time. */
  declined: { kind: DecisionKind; until: SimTime }[]
  jettisoned: boolean
  /** Her list, trim and the water in her at the last few looks, the oldest ten minutes ago, for whether she is getting worse. */
  readings: { time: SimTime; list: number; trimM: number; tons: number }[]
  /** Since when her fires have been beyond what there is to fight them with. */
  hopelessSince?: SimTime
  /** Since when a carrier's hangar has been alight from end to end. */
  ablazeSince?: SimTime
  abandoned?: SimTime
  /** Ships of her side lie alongside with hoses, pumps and power (`combat/disabled.ts`). */
  alongside?: true
  /** Of her bomb and torpedo hits, those that were an aircraft flown into her on purpose. */
  crashHits?: { bombs: number; torpedoes: number }
  /** Of the shells and torpedoes that have hit her, those her own side fired to sink her. */
  ownHits?: { shells: number; torpedoes: number }
  /** Her sea valves were opened to sink her. */
  seaValves?: true
  /** Who is sinking her, while it is being done to a hulk, as her loss is told: "Scuttled by Mustin". */
  finishing?: string
  /** Since when all but a salvage party have been off her: she is still her side's, with fewer hands. */
  salvageParty?: SimTime
  /** When her side was last told she had been hit, and whether it has been told she is crippled. */
  toldHit?: SimTime
  toldCrippled?: boolean
  /** Of a carrier, battleship or battlecruiser: when her side was last told so as news of its own, and the enemy's hits on her by then. */
  toldStruck?: { time: SimTime; bombs: number; crashes?: number; shells: number; torpedoes: number }
  log: { time: SimTime; text: string }[]
}

/** A ship in an engagement: her own place and motion, and her gunnery. */
export interface ShipBattle {
  position: Position
  heading: number
  speedKnots: number
  orderedHeading: number
  orderedSpeed: number
  /** The hits she had taken when she went into this action, which are no news of the enemy in it. Unset, none. */
  hitsBefore?: number
  /** Degrees a second, positive to starboard. */
  turnRate: number
  targetId?: string
  /** How good the fire control solution on the target is, 0 to 1. */
  solution: number
  /** When each turret can next fire. */
  nextFire: SimTime[]
  /** When her guns last fired, which lights her up at night. */
  firedAt?: SimTime
  /** Turning to comb torpedo tracks until this time. */
  combingUntil?: SimTime
  /** Whether any enemy ship can see her now. */
  seen?: boolean
  /** Seen by radar alone: the enemy has her on a screen, not in sight. */
  seenByRadar?: boolean
  /** Lit at night by star shell, a searchlight or her own fires, so she is seen and ranged on as by day. */
  lit?: boolean
  /** The enemy ship her searchlight is trained on, while it is on. */
  searchlight?: string
  /** When she last switched her searchlight on: it is held a minute, then kept dark a while (`combat/light.ts`). */
  searchlightAt?: SimTime
  /** When she last fired star shell. */
  starShellAt?: SimTime
  /**
   * The enemy ships she can make out herself, by id, and how: by eye, by the flash of their guns alone, or by her own
   * gunnery radar alone. She fires on no other.
   */
  sees?: Record<string, SightKind>
  /** Her secondary guns' target, solution and when each battery can next fire (`combat/secondary.ts`). */
  secondary?: { targetId?: string; solution: number; nextFire: SimTime[] }
  /** What she believes of the enemy ships she has fired on, by id (`detect/battleClaims.ts`). */
  struck?: Record<string, Struck>
  /** When she last fired torpedoes in this action. */
  torpedoesAt?: SimTime
  /** When those she last fired at each enemy ship should reach her, by the watch. */
  torpedoesDue?: Record<string, SimTime>
  /** Hurt too badly to keep her place: she steers clear of the enemy by herself. */
  fallenOut?: true
}

/** How one ship makes out another in action. One per line, in name order. */
export type SightKind =
  | 'eye'
  | 'flash'
  | 'radar'

/** A salvo in flight: an event, not an object. */
export interface Salvo {
  landsAt: SimTime
  firerId: string
  targetId: string
  gun: string
  shells: number
  rangeYards: number
  solution: number
  /** The target's heading when it was fired, to tell whether she has turned under it. */
  targetHeading: number
  /** Laid by radar ranges. */
  radar?: true
  /** When it was fired, and where from, for its flight to be drawn. */
  firedAt: SimTime
  from: Position
}

/** A star shell, from when it is fired: it bursts over where it was aimed and burns under its parachute (`combat/light.ts`). */
export interface StarShell {
  side: Side
  firerId: string
  /** Where it bursts. */
  position: Position
  firedAt: SimTime
  burstAt: SimTime
  burnsOutAt: SimTime
}

/** A puff of smoke laid by a ship: it spreads as it drifts down the wind, and hides what is behind it from the eye. */
export interface SmokePuff {
  /** Where it was laid, and when; it drifts from there with the wind of that time. */
  at: Position
  laidAt: SimTime
  until: SimTime
  /** The way it drifts, in degrees true, and how fast. */
  driftTo: number
  driftKnots: number
}

export interface Torpedo {
  id: number
  side: Side
  firerId: string
  torpedo: string
  position: Position
  course: number
  knots: number
  runLeftNmi: number
  /** How far it has yet to run before its exploder arms, in nautical miles. */
  armsInNmi?: number
  /** Sighted by the other side. */
  sighted?: boolean
  /** Dropped by an aircraft: its flight, and which section of its attack, by index. */
  air?: { flightId: number; section: number }
  /** Fired by a submarine: the spread it is of (`combat/submarineAction.ts`). */
  spread?: number
  /** Its rudder has jammed and it runs in a circle: how far it turns, in degrees a second. */
  circles?: number
}

/** A submarine's place in an attack: close on a force, whose ships have places of their own while it lasts. */
export interface SubmarineAction {
  boatsId: number
  targetId: number
  opened: SimTime
  /** The boat of the force that makes it. */
  boatId: string
  /** The ship she is after. */
  shipId?: string
  /** She is making it on the surface, by night. */
  surfaced?: true
  /** The range of her target a minute ago, in yards, and the course that ship was on. */
  yards?: number
  course?: number
  /** She has fired, or been found: she is getting clear. */
  done?: true
}

/** A spread of torpedoes a submarine has fired, until the last of them has run out. */
export interface Spread {
  id: number
  boatsId: number
  boatId: string
  targetId: number
  /** The ship it was fired at, and what she was. */
  shipId: string
  type: ShipType
  fired: number
  /** The torpedoes that went off on each ship, and those that struck and failed. */
  hits: Record<string, number>
  duds: number
  sighted?: true
  at: SimTime
  from: Position
  night: boolean
  surfaced: boolean
  knots: number
  /** How far off she fired, and how good her solution was. */
  yards: number
  solution: number
}

/** Something to draw for a few seconds: where a salvo fell, a hit. */
export interface BattleEffect {
  time: SimTime
  kind: 'hit' | 'splash' | 'torpedoHit'
  position: Position
  /** The side that caused it, which always sees it. */
  side: Side
  calibreMm?: number
}

/** Opposing task forces near enough, with one aware of the other, for every ship to move on her own. */
export interface Engagement {
  id: number
  taskForceIds: number[]
  opened: SimTime
  /** Where it opened, which its light and weather are taken at. */
  at: Position
  /** When guns or torpedoes were last fired in it; unset until the first. */
  lastFire?: SimTime
  /** When the firing began that is going on, or has just died away: for the report of it, and read by nothing else. */
  firedFrom?: SimTime
  /** What the forces that have left it say of it, for the same. */
  left?: Partial<Record<Side, { taskForceIds: number[]; attacked: EnemyAttacked[] }>>
}

/** Troops of a formation in one place: a base's garrison, a landing's men ashore, or a task force's passengers. */
export interface Troops {
  /** The formation, by its id in the data. */
  unitId: string
  men: number
}

/** A flotilla: small craft of one class, counted, never told apart. In port, or with a task force at sea. */
export interface FlotillaState {
  id: number
  side: Side
  name: string
  /** Its class, by its id in the data's craft. */
  craft: string
  count: number
  base?: string
  taskForceId?: number
  /** On passage on its own between two of its side's bases, with what supplies it carries. */
  sea?: { position: Position; heading: number; speedKnots: number; route: Position[]; to: string; suppliesTons: number; /** Men it carries, and the base they left: craft that land them on an enemy's go back there. */ troops?: Troops[]; from?: string }
}

/** How one side's men on a base being fought for are fighting (`ai/ashore.ts`). */
export interface LandForce {
  /** They are attacking; else they hold where they are, dug in. */
  attacks?: boolean
  /** The men the attack began with, or has been built up to. */
  began?: number
  /** When they last went over to holding. */
  heldSince?: SimTime
  /** The player's order; unset, the staff decides. */
  ordered?: boolean
}

/** What has happened to one entry of a base's guns (`land/guns.ts`). */
export interface BatteryState {
  /** Which entry of the base's `guns`. */
  entry: number
  /** Mounts destroyed. */
  lost: number
  /** Mounts knocked out, each by when it is back in action. */
  out: SimTime[]
  /** Rounds left a barrel, for a gun that fires on ships; unset, it has them all. */
  rounds?: number
}

/** A field of a base as the war has it (`land/fields.ts`). */
export interface FieldState {
  /** Its name in the base's `airfield.fields`, or the base's own for one the record doesn't name. */
  name: string
  /** Days of work done on it. */
  work: number
  open: boolean
}

/** A base as the war has it: who holds it now, and what it has. */
export interface BaseState {
  id: string
  side: Side
  /** Oil in its tanks, and ammunition and stores in its dumps, in tons. */
  oilTons: number
  suppliesTons: number
  /** Merchant ships lying there, by class: a count, until a convoy takes them to sea. */
  shipping: Record<string, number>
  /** Those of the home trade lying in port after a voyage, and when each lot can sail again (`logistics/trade.ts`). */
  turning?: { classId: string; count: number; until: SimTime; /** Back from a run for the forces, not in the trade. */ forces?: true }[]
  /** Merchant ships in its harbour with a convoy the staff sent, unloading what is still aboard or waiting to sail home (`logistics/harbours.ts`). */
  visiting?: { classId: string; count: number; oilTons: number; suppliesTons: number; home: string; since: SimTime; /** There is no more room ashore for what she has left, and it goes home with her. */ over?: true }[]
  /** What its staff makes of it as a forward harbour, worked out each day: the cargo ships based there, those of them to be lying ready, and the stores it keeps for the bases it serves. */
  based?: { ships: number; keep: number; tons: number }
  /** Where the last convoy to its harbour came from: ships called back go there. */
  rear?: string
  /** When its staff last thought it too dangerous for merchant ships to wait in; unset, it is used. */
  shunned?: SimTime
  /** At a port whose supplies are ore and coal: the tons of them that are stores brought by sea. */
  stores?: number
  /** At a port whose country uses supplies: the tons its forces have drawn there that aren't yet counted in what the country uses (`logistics/supply.ts`). */
  drawn?: number
  garrison: Troops[]
  /** The enemy's troops ashore and fighting for it, since they first landed. */
  ashore?: LandForce & { side: Side; troops: Troops[]; since: SimTime; suppliesTons: number; /** The staff has given them up and means to bring them away. */ takeOff?: boolean; /** They held the base and fell back from it when it was lost. */ fellBack?: true; /** They came by road, from this base, which feeds them and which they go back to. */ byRoad?: string }
  /** How its garrison is fighting them. */
  defence?: LandForce
  /** Its fields for land aircraft, in use or to be built (`land/fields.ts`). */
  fields?: FieldState[]
  /** What has happened to its guns: only those hit, or that have fired on ships. */
  batteries?: BatteryState[]
  /** What its aircraft have drawn from its stores in about a week, in tons (`logistics/supply.ts`). */
  flownTons?: number
  /** What ships have drawn from it in about a week, in tons: oil for their tanks and what they burn lying there, and stores and ammunition. */
  fleet?: { oilTons: number; suppliesTons: number }
  /** The fire that has fallen on each side's men here since the last day's fight, in bombers that bomb well (`land/targets.ts`). */
  fire?: Partial<Record<Side, number>>
  /** When its guns last fired on each task force, by id: the two are told once an action (`combat/shore.ts`). */
  firedOn?: Record<number, SimTime>
  /** When each side last lost it: the guns it had there went with it. */
  lostAt?: Partial<Record<Side, SimTime>>
  /** Since when a convoy for it has waited for an escort (`logistics/convoy.ts`). */
  convoyWaits?: SimTime
  /** When a convoy last waited here for an escort: the escorts that come in are kept for it. */
  wantsEscorts?: SimTime
  /** How badly its airfield is cratered, 0 to 1; land aircraft can't fly from it past a half. */
  airfieldDamage?: number
  /** Aerial torpedoes flown off its field that had not been made up at a time (`air/torpedoStock.ts`). */
  torpedoesDrawn?: { count: number; asOf: SimTime }
  /** When its airfield was last bombed; unset until it first is. */
  bombed?: SimTime
  /** When it last changed hands; unset while it has its first holder. */
  taken?: SimTime
  /** When a ship of each side last came in or went out, or put men or stores ashore or took men off: unset, not since the war opened (`land/roads.ts`). */
  lastShip?: Partial<Record<Side, SimTime>>
  /** When ships of each side's bound there with something to put ashore were last stopped by the enemy, and how (`land/roads.ts`). */
  shipStopped?: Partial<Record<Side, { time: SimTime; how: 'held' | 'sunk' | 'turnedBack' }>>
  /** Its garrison marched out and left it with nobody in it, then (`land/march.ts`). */
  leftEmpty?: SimTime
  /** When a garrison beaten elsewhere last came to it, or set out for it, by road. */
  refuge?: SimTime
  /** Since when it has had no supplies left at the day's end. */
  noSupplies?: SimTime
  /** Since when the enemy ashore has been strong enough to be across its water, and since when that is cut (`land/surrender.ts`). */
  waterFrom?: SimTime
  waterCut?: SimTime
  /** When the enemy last put men ashore on it under its present holder; unset until he does. */
  landedOn?: SimTime
  /** The Panama Canal's locks, where it holds them, shut: the hits on them, when they shut, and until when (`logistics/canal.ts`). */
  canalShut?: { hits: number; since: SimTime; until: SimTime }
}

/** An army on the road between two bases (`land/march.ts`). */
export interface March {
  id: number
  side: Side
  /** The road, by its id in the data, and the bases it left and is going to. */
  road: string
  from: string
  to: string
  troops: Troops[]
  suppliesTons: number
  /** Miles done from `from`. */
  doneNmi: number
  began: SimTime
  /** Stopped until then: rivers to bridge, or boats to gather at a crossing. */
  heldUntil?: SimTime
  /** Since when it has been at the water, where the road ends at a crossing. */
  atWater?: SimTime
  /** Halted by order. */
  halted?: true
  /** Falling back beaten: it gives up if it is cut off. */
  beaten?: true
  /** At a crossing, its staff would have it wait for the men coming up behind it (`ai/ashore.ts`). */
  waits?: true
  /** The order to cross or to hold at a crossing, as `LandForce.ordered`. */
  ordered?: boolean
}

/** The whole truth of a war. Plain data only, so it can be saved and restored as it is. */
export interface SimState {
  format: number
  seed: number
  /** The scenario the war opened from, where it opened from one. */
  scenario?: string
  /** The what-ifs chosen at its start, whose ships come into it (`doc/simulation/what-ifs.md`). */
  whatIfs?: string[]
  /** The side a player commands, whose task forces wait for orders in battle; every other task force fights on its own. */
  human?: Side
  /** Ships are close enough to fight, or shells or torpedoes are on their way, so the war steps a second at a time. */
  hot?: boolean
  startTime: SimTime
  time: SimTime
  nextId: number
  random: RandomState
  taskForces: TaskForce[]
  ships: ShipState[]
  bases: BaseState[]
  /** The armies on the road, the first to set out first (`land/march.ts`). */
  marches: March[]
  /** The roads whose bridges are blown: by whom, when, and from which of its bases. */
  roads: Record<string, { blown: { by: Side; at: SimTime; from: string } }>
  /** How many men of each side have been taken prisoner. */
  prisoners: Record<Side, number>
  /** The flag officers of both sides in the war so far, and what has become of them (`unit/admiral.ts`). */
  admirals: AdmiralState[]
  /** The fleets each side has formed, the first formed first (`unit/fleet.ts`). */
  fleets: FleetState[]
  /** What each side knows of the other's task forces. */
  contacts: Contact[]
  /** What each side's staff believes of the enemy (`ai/estimate.ts`). */
  estimates: Record<Side, StaffEstimate>
  /** The bases being fought over, as each side's staff sees it, by side and then base (`ai/contest.ts`). */
  contests: Contest[]
  /** The looks into enemy bases ordered and not yet over with, their films among them (`intel/looks.ts`). */
  looks: LookOut[]
  /** What each side's staff intends, holds back from or has ordered (`ai/plans.ts`). */
  plans: StaffPlan[]
  /** What each side has been told, the oldest first. */
  messages: Message[]
  /** What of it is kept for the whole war (`diary.ts`): written as it is told, and read by nothing but the view. */
  diary: DiaryEntry[]
  /** Set when the war is over, with the side beaten outright if one was. The clock stops there. */
  ended?: { time: SimTime; beaten?: Side }
  engagements: Engagement[]
  /**
   * Pairs of opposing task forces that have broken off an action, by their two ids (the lower first, joined by a
   * dash), with how far apart they were in nautical miles. They are not in action again until one closes the other.
   */
  brokenOff: Record<string, number>
  salvos: Salvo[]
  torpedoes: Torpedo[]
  /** Task forces at sea under air attack, since when, and when a raid was last coming in on each (`air/action.ts`). */
  airActions: { taskForceId: number; began: SimTime; pressed: SimTime }[]
  /** Submarines close in on a force to fire on it, and the spreads they have in the water (`combat/submarineAction.ts`). */
  submarineActions: SubmarineAction[]
  spreads: Spread[]
  /** What each side has found and hit in each of the waters it patrols, by id: each loses half its worth in a month (`logistics/patrols.ts`). */
  patrolLog: Record<Side, Record<string, { seen: number; hit: number; at: SimTime }>>
  effects: BattleEffect[]
  starShells: StarShell[]
  smoke: SmokePuff[]
  flotillas: FlotillaState[]
  /** What the human side's staff runs for it; the other side's staff runs everything. */
  staff: { airMoves: boolean; convoys: boolean; looks: boolean; operations: boolean; submarines: boolean; troopMoves: boolean }
  /** Aircraft with crews each side has waiting to join its squadrons. */
  airPool: Record<Side, number>
  /** When each side's staff last sent its carriers on a raid; the war's start until it has. */
  lastRaid: Record<Side, number>
  /**
   * The last operation Japan's staff mounted to bring the American carriers to battle (`doc/ai.md`, "Drawing out the
   * carriers"): the base it went against, when, and whether the Allies' codebreakers had warning of it.
   */
  drawOut?: { base: string; time: number; known: boolean }
  /** The ships rebuilt or refitted in this war and the class each now is, by ship (`logistics/rebuild.ts`, `logistics/refit.ts`). */
  rebuilt?: Record<string, string>
  /** Special attack: whether the side whose practice has it has come to it (`air/special.ts`). Unset until there is something to keep. */
  special?: SpecialAttack
  /** The aircraft each side sent against forces with a carrier and did not get back, by the day their flights ended, for the last year and a half (`air/special.ts`). */
  strikeDays: { day: number; side: Side; sent: number; lost: number }[]
  squadrons: Squadron[]
  /** The air units that have come into the theatre during this war, by id (`air/arrivals.ts`). */
  airUnitsIn?: string[]
  flights: Flight[]
  airOrders: AirOrder[]
  /** Where the enemy's fighters have lately cut up a side's strikes and raids, and when (`air/effort.ts`). */
  cutUp?: { side: Side; position: Position; time: SimTime }[]
  /** The local day on which each home last flew its morning search or its raid, by its key. */
  airDays: Record<string, number>
  log: LoggedCommand[]
  /** The bases with guns that fire on ships and an enemy force near enough to come within reach in the hour (`combat/shore.ts`). */
  shoreWatch?: string[]
  /** The tropical storms each side has been told of, by id (`combat/heavyWeather.ts`), while they last. */
  typhoonsTold?: Record<Side, string[]>
}

/** What the simulation reads but never changes, and so is not part of a save. */
export interface World {
  mask: LandMask
  data: GameData
}

/** A new war with nothing in it yet. */
export function createState(seed: number, startTime: SimTime): SimState {
  return { format: STATE_FORMAT, seed, startTime, time: startTime, nextId: 1, random: {}, taskForces: [], ships: [], bases: [], marches: [], roads: {}, prisoners: { allies: 0, japan: 0 }, admirals: [], fleets: [], contacts: [], estimates: { allies: newEstimate(), japan: newEstimate() }, contests: [], looks: [], plans: [], messages: [], diary: [], engagements: [], brokenOff: {}, salvos: [], torpedoes: [], submarineActions: [], spreads: [], patrolLog: { allies: {}, japan: {} }, effects: [], starShells: [], smoke: [], flotillas: [], staff: { airMoves: false, convoys: true, looks: false, operations: false, submarines: true, troopMoves: false }, airPool: { allies: 0, japan: 0 }, lastRaid: { allies: startTime, japan: startTime }, strikeDays: [], squadrons: [], flights: [], airActions: [], airOrders: [], airDays: {}, log: [] }
}
