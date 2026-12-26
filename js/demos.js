// The playable projects. Each one gets { stage, controls, say } and returns a function that stops it.
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const control = (text, onclick, main) =>
  el("button", { type: "button", className: `control ${main ? "control-main" : ""}`, textContent: text, onclick });

// Calls tick(ms since last frame) every frame until stopped.
function animate(tick) {
  let last = performance.now();
  let id = requestAnimationFrame(function loop(now) {
    id = requestAnimationFrame(loop);
    tick(Math.min(50, now - last)); // a hidden tab must not cause one huge step
    last = now;
  });
  return () => cancelAnimationFrame(id);
}

const demos = {
  cub3D({ stage, controls, say }) {
    const map = [
      "1111111111111111",
      "1000001000000001",
      "1011101011110101",
      "1010000010000101",
      "1010111110110101",
      "1000100000010001",
      "1110101112011101",
      "1000001000010001",
      "1011111011110111",
      "1000000010000001",
      "1111111111111111",
    ];
    const W = 400, H = 225;
    const canvas = el("canvas", { width: W, height: H, tabIndex: 0, className: "object-cover outline-offset-[-3px]" });
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "First-person view of a brick maze. Move with W A S D or the arrow keys.");
    canvas.style.imageRendering = "pixelated";
    stage.append(canvas);
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(W, H);
    const pixels = new Uint32Array(image.data.buffer);
    const rgb = (r, g, b, k = 1) => (255 << 24) | ((b * k) << 16) | ((g * k) << 8) | (r * k);
    const wall = (x, y) => map[Math.floor(y)][Math.floor(x)];

    let x = 1.5, y = 1.5, angle = 0.35, found = false;
    const held = new Set();

    // Bricks: four rows per wall block, every second row shifted by half a brick.
    function brick(u, v, side, special) {
      const row = Math.floor(v * 4);
      const across = (u * 2 + (row % 2) / 2) % 1;
      if (across < 0.05 || (v * 4) % 1 < 0.09) return [34, 28, 24];
      if (special) return [255, 210, 110];
      return side ? [141, 75, 48] : [193, 126, 93];
    }

    function render() {
      for (let row = 0; row < H; row++) {
        const depth = Math.abs(row - H / 2) / (H / 2);
        pixels.fill(row < H / 2 ? rgb(30, 34, 29, 0.4 + depth * 0.6) : rgb(84, 80, 74, 0.2 + depth * 0.8), row * W, (row + 1) * W);
      }
      const dirX = Math.cos(angle), dirY = Math.sin(angle);
      for (let col = 0; col < W; col++) {
        const camera = (2 * col) / W - 1;
        const rayX = dirX - dirY * 0.7 * camera, rayY = dirY + dirX * 0.7 * camera;
        // DDA: jump from grid line to grid line until a wall is hit.
        let mapX = Math.floor(x), mapY = Math.floor(y), side = 0;
        const stepX = Math.sign(rayX), stepY = Math.sign(rayY);
        const deltaX = Math.abs(1 / rayX), deltaY = Math.abs(1 / rayY);
        let nextX = (rayX < 0 ? x - mapX : mapX + 1 - x) * deltaX;
        let nextY = (rayY < 0 ? y - mapY : mapY + 1 - y) * deltaY;
        while (map[mapY][mapX] === "0") {
          if (nextX < nextY) { nextX += deltaX; mapX += stepX; side = 0; }
          else { nextY += deltaY; mapY += stepY; side = 1; }
        }
        const distance = Math.max(0.05, side ? nextY - deltaY : nextX - deltaX);
        const hit = side ? x + distance * rayX : y + distance * rayY;
        const u = hit - Math.floor(hit);
        const height = (H / distance) * 0.9;
        const top = (H - height) / 2;
        const shade = Math.min(1, 1.6 / (distance * 0.45 + 1));
        const special = map[mapY][mapX] === "2";
        for (let row = Math.max(0, Math.ceil(top)); row < Math.min(H, top + height); row++) {
          const [r, g, b] = brick(u, (row - top) / height, side, special);
          pixels[row * W + col] = rgb(r, g, b, shade);
        }
      }
      ctx.putImageData(image, 0, 0);

      // Minimap, kept inside the part of the picture that narrow screens do not crop.
      const s = 4;
      const left = 8 + Math.max(0, (W - (H * canvas.clientWidth) / canvas.clientHeight) / 2);
      map.forEach((line, r) => [...line].forEach((block, c) => {
        ctx.fillStyle = block === "0" ? "#131612" : block === "2" ? "#ffd26e" : "#ffffff";
        ctx.fillRect(left + c * s, 8 + r * s, s, s);
      }));
      ctx.fillStyle = "#c2452d";
      ctx.fillRect(left + x * s - 1.5, 8 + y * s - 1.5, 3, 3);
    }

    function move(ms) {
      if (!held.size) return;
      const on = (...keys) => keys.some((k) => held.has(k));
      angle += (on("ArrowRight") - on("ArrowLeft")) * ms * 0.0026;
      const forward = (on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown")) * ms * 0.0028;
      const strafe = (on("KeyD") - on("KeyA")) * ms * 0.0022;
      const dx = Math.cos(angle) * forward - Math.sin(angle) * strafe;
      const dy = Math.sin(angle) * forward + Math.cos(angle) * strafe;
      // Each axis is checked alone, so you slide along walls instead of sticking.
      if (wall(x + dx + Math.sign(dx) * 0.2, y) === "0") x += dx;
      if (wall(x, y + dy + Math.sign(dy) * 0.2) === "0") y += dy;
      if (!found && Math.hypot(x - 9.5, y - 6.5) < 1.3) {
        found = true;
        say("You found the golden wall. exit(0);");
      }
      render();
    }

    // event.code is the physical key, so this also works on AZERTY keyboards.
    const KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    canvas.onkeydown = (event) => {
      if (!KEYS.includes(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      held.add(event.code);
    };
    canvas.onkeyup = (event) => held.delete(event.code);
    canvas.onblur = () => held.clear();
    canvas.onclick = () => canvas.focus();

    for (const [label, key] of [["Turn left", "ArrowLeft"], ["Forward", "KeyW"], ["Turn right", "ArrowRight"], ["Back", "KeyS"]]) {
      const button = control(label);
      button.style.touchAction = "none";
      button.onpointerdown = (event) => { button.setPointerCapture(event.pointerId); held.add(key); };
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => held.delete(key);
      button.onkeydown = (event) => { if (event.key === "Enter" || event.key === " ") held.add(key); };
      button.onkeyup = button.onblur = () => held.delete(key);
      controls.append(button);
    }
    say("Find the golden wall. Click the maze, then use W A S D and the arrow keys, or hold the buttons.");
    render();
    return animate(move);
  },

  push_swap({ stage, controls, say }) {
    const COUNT = 80;
    const canvas = el("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Bars of two stacks, A on the left and B on the right, being sorted");
    stage.append(canvas);
    let ctx, width, height, a, b, moves, done, budget = 0, running = false;

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const bar = (height - 48) / COUNT;
      const half = width / 2 - 24;
      ctx.font = "500 14px 'Geist Mono', monospace";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Stack A", 16, 24);
      ctx.fillText("Stack B", width / 2 + 8, 24);
      const paint = (stack, left) => stack.forEach((rank, i) => {
        ctx.fillStyle = `color-mix(in oklab, #e3ab80 ${(rank / COUNT) * 100}%, #6f7a6c)`;
        ctx.fillRect(left, 36 + i * bar, ((rank + 1) / COUNT) * half, Math.max(1, bar - 1));
      });
      paint(a, 16);
      paint(b, width / 2 + 8);
    }
    function shuffle() {
      a = Array.from({ length: COUNT }, (_, i) => i);
      for (let i = COUNT - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      b = [];
      moves = sortMoves(a);
      done = 0;
      say(`${COUNT} numbers, shuffled.`);
    }
    const play = control("Shuffle and sort", () => { shuffle(); running = true; }, true);
    controls.append(play);
    shuffle();
    running = !reducedMotion.matches;
    const unfit = fitCanvas(canvas, (...size) => { [ctx, width, height] = size; draw(); });
    const stop = animate((ms) => {
      if (!running || !ctx) return;
      for (budget += ms * 0.09; budget >= 1 && done < moves.length; budget--) applyMove(moves[done++], a, b);
      running = done < moves.length;
      say(running ? `Move ${done}: ${moves[done - 1] ?? ""}` : `Sorted in ${done} moves.`);
      if (!running) budget = 0;
      draw();
    });
    return () => { stop(); unfit(); };
  },

  Minishell({ stage, say }) {
    const out = el("pre", { className: "whitespace-pre-wrap font-mono", textContent: 'Type "help" to see the commands.\n' });
    out.setAttribute("aria-live", "polite");
    const input = el("input", { id: "term-in", autocomplete: "off", spellcheck: false, className: "min-w-0 flex-1 bg-transparent font-mono outline-none" });
    input.autocapitalize = "off";
    const form = el("form", { className: "flex gap-2" },
      el("label", { htmlFor: "term-in", className: "font-mono text-copper", textContent: "minishell$" }), input);
    const box = el("div", { className: "h-full overflow-y-auto p-5" }, out, form);
    const history = [];
    let at = 0;
    form.onsubmit = (event) => {
      event.preventDefault();
      const line = input.value;
      if (line.trim()) history.push(line);
      at = history.length;
      input.value = "";
      const result = runCommand(line, projects);
      if (result.clear || result.exit) out.textContent = "";
      else out.textContent += `minishell$ ${line}\n${result.text ? result.text + "\n" : ""}`;
      if (result.url) window.open(result.url, "_blank", "noopener");
      box.scrollTop = box.scrollHeight;
    };
    input.onkeydown = (event) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      at = Math.max(0, Math.min(history.length, at + (event.key === "ArrowUp" ? -1 : 1)));
      input.value = history[at] ?? "";
    };
    box.onclick = () => { if (!getSelection().toString()) input.focus({ preventScroll: true }); };
    stage.append(box);
    say("Try: ls, then cat webserv");
    return () => {};
  },

  Philosophers({ stage, controls, say }) {
    const COLORS = { eating: "#e3ab80", sleeping: "#8f9a8c", thinking: "#f3efea", dead: "#e0654a" };
    const canvas = el("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Five philosophers around a table with one fork between each pair");
    stage.append(canvas);
    let ctx, width, height, dinner;

    function circle(x, y, radius) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2, cy = height / 2 + 6;
      const ring = Math.min(width, height) * 0.36;
      const size = ring * 0.4;
      const seat = (i, r) => {
        const t = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        return [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
      };
      circle(cx, cy, ring * 0.45);
      ctx.fillStyle = "#272b26";
      ctx.fill();
      ctx.lineCap = "round";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#ffffff";
      dinner.forks.forEach((owner, i) => {
        // Fork i lies between philosophers i-1 and i, and slides to whoever holds it.
        const place = owner === null ? i - 0.5 : owner === i ? i - 0.24 : i - 0.76;
        const [x1, y1] = seat(place, ring * 0.62);
        const [x2, y2] = seat(place, ring * 0.92);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.textAlign = "center";
      dinner.people.forEach((p, i) => {
        const [px, py] = seat(i, ring);
        circle(px, py, size);
        ctx.fillStyle = COLORS[p.state];
        ctx.fill();
        ctx.fillStyle = "#0b0d1a";
        ctx.font = `700 ${Math.max(11, size * 0.25)}px 'Geist Mono', monospace`;
        ctx.fillText(p.state, px, py + 1);
        ctx.fillText(`${p.meals} ${p.meals === 1 ? "meal" : "meals"}`, px, py + size * 0.36);
      });
    }

    const buttons = [["Even ones wait", true], ["All grab at once", false]].map(([text, wait]) =>
      control(text, () => begin(wait)));
    function begin(wait) {
      dinner = createDinner(wait);
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", (i === 0) === wait));
      say(wait ? "Everyone gets to eat." : "Everyone took one fork. Nobody can take a second.");
    }
    controls.append(...buttons);
    begin(true);
    const unfit = fitCanvas(canvas, (...args) => { [ctx, width, height] = args; draw(); });
    const stop = animate((ms) => {
      if (!ctx || dinner.dead !== null) return;
      dinner.step(ms);
      if (dinner.dead !== null) say(`Deadlock. Philosopher ${dinner.dead + 1} starved.`);
      draw();
    });
    return () => { stop(); unfit(); };
  },

  Minitalk({ stage, controls, say }) {
    const input = el("input", { id: "talk-in", value: "Salam", maxLength: 24, autocomplete: "off", className: "min-h-11 w-full rounded-xl border border-white/40 bg-transparent px-3" });
    const bits = el("div", { className: "flex flex-wrap content-start gap-x-4 gap-y-2" });
    bits.setAttribute("aria-hidden", "true");
    const out = el("output", { className: "font-mono text-3xl font-bold leading-tight wrap-anywhere sm:text-5xl" });
    stage.append(el("div", { className: "flex h-full flex-col gap-6 overflow-y-auto p-5 sm:p-8" },
      el("div", {}, el("p", { className: "text-white/70", textContent: "Server received" }), out), bits));
    let signals = [], sent = 0, budget = 0;

    function send() {
      signals = toSignals(input.value);
      sent = 0;
      bits.replaceChildren();
      out.textContent = "";
    }
    const form = el("form", { className: "flex w-full flex-col gap-3" },
      el("label", { htmlFor: "talk-in", textContent: "Your message" }), input, el("button", { className: "control control-main", textContent: "Send as signals" }));
    form.onsubmit = (event) => { event.preventDefault(); send(); };
    controls.append(form);
    send();
    return animate((ms) => {
      if (sent >= signals.length) return;
      for (budget += ms * 0.03; budget >= 1 && sent < signals.length; budget--) {
        if (sent % 8 === 0) bits.append(el("div", { className: "flex gap-1" }));
        bits.lastChild.append(el("span", { className: `font-mono font-bold ${signals[sent] ? "text-copper" : "text-haze"}`, textContent: signals[sent] }));
        sent++;
      }
      out.textContent = fromSignals(signals.slice(0, sent - (sent % 8)));
      say(sent < signals.length ? `Signal ${sent} of ${signals.length}` : `${sent} signals: 0 is SIGUSR1, 1 is SIGUSR2.`);
    });
  },
};
