/** The player's order to their men in a fight ashore, in the order of its keys. */
export const LAND_ORDERS = [
  { label: 'Attack', attack: true, line: 'Your men attack each day until you say otherwise, whatever it costs. Those attacked are dug in.' },
  { label: 'Hold', attack: false, line: 'Your men hold where they are, dug in. If the enemy holds too, few are lost on either side.' },
  { label: 'Leave to the staff', attack: null, line: 'The staff attacks where it believes it has half as many men again as the enemy, and breaks off when one in eight is lost.' },
] as const
