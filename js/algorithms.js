// The logic behind the playable projects, ported from the C versions. No DOM in here.

// push_swap: returns the list of moves that sorts `ranks` (a shuffled 0..n-1).
function sortMoves(ranks) {
  const a = [...ranks];
  const b = [];
  const moves = [];
  const run = (move) => { applyMove(move, a, b); moves.push(move); };
  const range = a.length > 100 ? 32 : 16;

  for (let i = 0; a.length; ) {
    if (a[0] <= i) { run("pb"); i++; }
    else if (a[0] < i + range) { run("pb"); run("rb"); i++; }
    else run("ra");
  }
  while (b.length) {
    const max = b.length - 1;
    const turn = b.indexOf(max) <= b.length / 2 ? "rb" : "rrb";
    while (b[0] !== max) run(turn);
    run("pa");
  }
  return moves;
}

function applyMove(move, a, b) {
  if (move === "pb") b.unshift(a.shift());
  if (move === "pa") a.unshift(b.shift());
  if (move === "ra") a.push(a.shift());
  if (move === "rb") b.push(b.shift());
  if (move === "rrb") b.unshift(b.pop());
}

// minitalk: every byte is sent lowest bit first. 0 is SIGUSR1, 1 is SIGUSR2.
function toSignals(text) {
  return [...new TextEncoder().encode(text)].flatMap((byte) =>
    Array.from({ length: 8 }, (_, bit) => (byte >> bit) & 1));
}

function fromSignals(bits) {
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(bits.slice(i, i + 8).reduce((byte, on, bit) => byte | (on << bit), 0));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

// Philosophers: each one takes the right fork, then the left, eats, sleeps, repeats.
// With evenWait, even ones start late, which breaks the circular wait.
const DINNER = { reach: 300, eat: 1400, sleep: 1400, die: 7000 };

function createDinner(evenWait, seats = 5) {
  const forks = Array(seats).fill(null); // which philosopher holds each fork
  const people = Array.from({ length: seats }, (_, i) => ({
    state: "thinking", lastMeal: 0, meals: 0, next: evenWait && i % 2 ? DINNER.reach * 2 : 0,
  }));
  const dinner = { forks, people, time: 0, dead: null, step };

  function step(ms) {
    if (dinner.dead !== null) return;
    const now = (dinner.time += ms);
    people.forEach((p, i) => {
      const right = i;
      const left = (i + 1) % seats;
      if (p.state !== "eating" && now - p.lastMeal > DINNER.die) {
        p.state = "dead";
        dinner.dead ??= i;
        return;
      }
      if (now < p.next) return;
      if (p.state === "eating") {
        forks[right] = forks[left] = null;
        p.state = "sleeping";
        p.next = now + DINNER.sleep;
      } else if (forks[right] !== i) {
        p.state = "thinking";
        if (forks[right] === null) { forks[right] = i; p.next = now + DINNER.reach; }
      } else if (forks[left] === null) {
        forks[left] = i;
        p.state = "eating";
        p.lastMeal = now;
        p.meals++;
        p.next = now + DINNER.eat;
      }
    });
  }
  return dinner;
}

if (typeof module !== "undefined") module.exports = { sortMoves, applyMove, toSignals, fromSignals, createDinner };
