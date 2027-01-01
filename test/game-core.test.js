import test from "node:test";
import assert from "node:assert/strict";
import { createState, startRun, moveLane, tick, spawnObject } from "../game-core.js";

test("new state starts centred with two shields", () => {
  const s = createState();
  assert.equal(s.lane, 1); assert.equal(s.shields, 2); assert.equal(s.status, "ready");
});
test("lane movement is clamped and disabled outside a run", () => {
  let s = moveLane(startRun(), -1);
  s = moveLane(s, -1); s = moveLane(s, -1);
  assert.equal(s.lane, 0);
  assert.equal(moveLane(s, -1).lane, 0);
  assert.equal(moveLane(createState(), 1).lane, 1);
});
test("tick increases elapsed time and score without exceeding frame delta cap", () => {
  const { state } = tick(startRun(), 0.02, () => 0.5);
  assert.equal(state.elapsed, 0.02);
  assert.ok(state.score + state.scoreRemainder > 0);
  const capped = tick(startRun(), 10, () => 0.5).state;
  assert.equal(capped.elapsed, 0.05);
});
test("spark collision awards 50 points and removes the spark", () => {
  const s = { ...startRun(), objects: [{ type: "spark", lane: 1, y: 900*.82-10, spin: 0, passed: false }] };
  const result = tick(s, 0.01, () => 0.9);
  assert.equal(result.state.collected, 1);
  assert.equal(result.state.objects.length, 0);
  assert.ok(result.state.score >= 50);
  assert.ok(result.events.some(e => e.type === "collect"));
});
test("glitches consume shields and end the run at zero", () => {
  const obstacle = { type: "glitch", lane: 1, y: 900*.82-10, spin: 0, passed: false };
  let s = { ...startRun(), objects: [obstacle] };
  s = tick(s, 0.01, () => 0.9).state;
  assert.equal(s.shields, 1);
  s = { ...s, objects: [obstacle] };
  const result = tick(s, 0.01, () => 0.9);
  assert.equal(result.state.status, "over");
  assert.equal(result.state.shields, 0);
  assert.ok(result.events.some(e => e.type === "gameover"));
});
test("spawned objects always use a valid lane and known type", () => {
  for (let i=0;i<100;i++) {
    const o = spawnObject(Math.random);
    assert.ok(o.lane >= 0 && o.lane < 3);
    assert.ok(["spark", "glitch"].includes(o.type));
  }
});
