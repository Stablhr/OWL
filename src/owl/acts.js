const lift = (y, sx = 1, sy = 1) => `translateY(${y}px) scale(${sx}, ${sy})`
const turn = (deg, y = 0) => `translateY(${y}px) rotate(${deg}deg)`

const HOP = [lift(0, 1.06, 0.93), lift(-30, 0.96, 1.05), lift(0, 1.05, 0.94), lift(0)]
const FLAP = [turn(70), turn(15), turn(70), turn(15)]

/*
 * What Diggy can do. `rank` decides what may interrupt what, `ms` is how long it lasts and `face` is his
 * expression meanwhile. The rest are steps for each moving part; every part starts and ends in its usual pose.
 * Common actions get a small nod. Bigger moves are kept for things worth noticing.
 */
export const ACTS = {
  asleep: { rank: 0, ms: Infinity, face: 'asleep' },
  tap: { rank: 1, ms: 220, head: [turn(0, 4)] },
  type: { rank: 2, ms: 200, face: 'thinking', head: [turn(-3, 3)] },
  hello: { rank: 2, ms: 800, wave: [turn(85), turn(55), turn(85), turn(55)], head: [turn(5), turn(5)] },
  pick: { rank: 2, ms: 360, head: [turn(9)] },
  startled: { rank: 3, ms: 700, face: 'surprised', body: [lift(-10, 0.95, 1.06), lift(0, 1.03, 0.97)], wings: [turn(35), turn(20)] },
  giggle: { rank: 3, ms: 800, face: 'happy', body: [lift(0, 1.05, 0.95), lift(0, 0.97, 1.03), lift(0, 1.04, 0.96)], head: [turn(-7), turn(7), turn(-5)] },
  flap: { rank: 3, ms: 900, face: 'happy', body: HOP, wings: FLAP },
  // Ends after a full turn, which looks like his usual pose. Going back to it would unwind his head.
  whirl: { rank: 3, ms: 1000, face: 'surprised', fullTurn: true, head: [turn(-12), turn(200), turn(372), turn(360)] },
  cheer: { rank: 4, ms: 900, face: 'happy', body: HOP, wings: FLAP },
  salute: { rank: 4, ms: 900, face: 'happy', wave: [turn(140), turn(132), turn(140)], body: [lift(0, 0.98, 1.03), lift(0, 0.98, 1.03)] },
  relief: { rank: 4, ms: 800, face: 'happy', head: [turn(-10), turn(10), turn(-4)], wings: [turn(30), turn(10)] },
  oops: { rank: 4, ms: 650, face: 'concerned', head: [turn(-8), turn(8), turn(-6), turn(4)] },
  party: { rank: 5, ms: 1500, face: 'happy', body: [...HOP, ...HOP], wings: [...FLAP, ...FLAP], coins: true },
}

// Played in turn when someone taps him.
export const TRICKS = ['giggle', 'flap', 'whirl']

export const interrupts = (next, current) => !current || ACTS[next].rank >= ACTS[current].rank
