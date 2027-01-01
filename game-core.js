export const LANE_COUNT = 3;
export const MAX_SHIELDS = 2;
export const PLAYER_Y_RATIO = 0.82;

export function createState() {
  return { status: "ready", lane: 1, score: 0, best: 0, shields: MAX_SHIELDS,
    elapsed: 0, speed: 360, spawnIn: 0.45, objects: [], hits: 0, collected: 0, scoreRemainder: 0 };
}
export function moveLane(state, direction) {
  if (state.status !== "playing" || ![-1, 1].includes(direction)) return state;
  return { ...state, lane: Math.max(0, Math.min(LANE_COUNT - 1, state.lane + direction)) };
}
export function startRun(best = 0) {
  return { ...createState(), status: "playing", best: Math.max(0, Number(best) || 0) };
}
export function spawnObject(random = Math.random) {
  const obstacle = random() < 0.58;
  return { lane: Math.floor(random() * LANE_COUNT), y: -35,
    type: obstacle ? "glitch" : "spark", passed: false, spin: random() * Math.PI * 2 };
}
export function tick(state, deltaSeconds, random = Math.random) {
  if (state.status !== "playing") return { state, events: [] };
  const dt = Math.max(0, Math.min(Number(deltaSeconds) || 0, 0.05));
  if (!dt) return { state, events: [] };
  const elapsed = state.elapsed + dt;
  const speed = Math.min(690, 360 + elapsed * 7);
  let spawnIn = state.spawnIn - dt;
  const objects = state.objects.map(o => ({ ...o, y: o.y + speed * dt, spin: o.spin + dt * 1.5 }));
  if (spawnIn <= 0) {
    objects.push(spawnObject(random));
    spawnIn = Math.max(0.43, 1.02 - elapsed * 0.009) * (0.8 + random() * 0.35);
  }
  const scoreProgress = (state.scoreRemainder || 0) + dt * (10 + speed / 70);\n  let score = state.score + Math.floor(scoreProgress);\n  const scoreRemainder = scoreProgress - Math.floor(scoreProgress);
  let shields = state.shields, hits = state.hits, collected = state.collected;
  const events = [];
  const kept = [];
  const hitY = 900 * PLAYER_Y_RATIO;
  for (const object of objects) {
    if (!object.passed && Math.abs(object.y - hitY) < 25 && object.lane === state.lane) {
      if (object.type === "spark") {
        score += 50; collected++; events.push({ type: "collect", lane: object.lane, y: object.y });
        continue;
      }
      shields--; hits++; events.push({ type: "hit", lane: object.lane, y: object.y });
      if (shields <= 0) {
        const finalScore = Math.max(0, score);
        const next = { ...state, status: "over", score: finalScore, best: Math.max(state.best, finalScore),
          shields: 0, hits, collected, elapsed, speed, spawnIn, objects: [], scoreRemainder };
        events.push({ type: "gameover", score: finalScore });
        return { state: next, events };
      }
      continue;
    }
    if (object.y <= 950) kept.push(object);
  }
  return { state: { ...state, score, shields, hits, collected, elapsed, speed, spawnIn, objects: kept, scoreRemainder }, events };
}
