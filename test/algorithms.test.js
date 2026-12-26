const test = require("node:test");
const assert = require("node:assert");
const { sortMoves, applyMove, toSignals, fromSignals, createDinner } = require("../js/algorithms.js");

test("push_swap sorts any order", () => {
  for (const n of [0, 1, 2, 5, 60, 150]) {
    for (let round = 0; round < 20; round++) {
      const a = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
      const b = [];
      for (const move of sortMoves(a)) applyMove(move, a, b);
      assert.deepEqual(a, Array.from({ length: n }, (_, i) => i));
      assert.equal(b.length, 0);
    }
  }
});

test("minitalk round trip, lowest bit first", () => {
  assert.deepEqual(toSignals("A"), [1, 0, 0, 0, 0, 0, 1, 0]);
  assert.equal(fromSignals(toSignals("Salam سلام")), "Salam سلام");
});

test("philosophers survive when even ones wait, and deadlock when they do not", () => {
  const safe = createDinner(true);
  for (let t = 0; t < 600000; t += 16) safe.step(16);
  assert.equal(safe.dead, null);
  assert.ok(safe.people.every((p) => p.meals > 50));

  const stuck = createDinner(false);
  for (let t = 0; t < 20000; t += 16) stuck.step(16);
  assert.notEqual(stuck.dead, null);
  assert.ok(stuck.people.every((p) => p.meals === 0));
});
