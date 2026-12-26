// The hero: the name is drawn from small code characters that move away from the pointer and scatter on click.
{
  const GLYPHS = [..."01{}[]<>/=+*&#$%?abdehx"];
  const COLORS = ["#ffffff", "#f3efea", "#f3efea", "#e3ab80"];
  const canvas = document.getElementById("letters");
  const hero = document.getElementById("top");
  const title = document.getElementById("title");
  const pointer = { x: -999, y: -999 };
  let ctx, width, height, cellW, cellH, dots = [], sprites = [], frame, last;

  // Reads which grid cells the letters of the title cover, and puts one character in each.
  function build() {
    const box = canvas.getBoundingClientRect();
    const style = getComputedStyle(title);
    const mask = new OffscreenCanvas(Math.ceil(width), Math.ceil(height)).getContext("2d", { willReadFrequently: true });
    mask.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    mask.letterSpacing = style.letterSpacing;
    for (const line of title.querySelectorAll("span")) {
      const at = line.getBoundingClientRect();
      mask.fillText(line.textContent.toUpperCase(), at.left - box.left, at.top - box.top + mask.measureText("A").fontBoundingBoxAscent);
    }
    const { data } = mask.getImageData(0, 0, mask.canvas.width, mask.canvas.height);
    cellW = Math.max(3, parseFloat(style.fontSize) / 29);
    cellH = cellW * 1.4;
    const spread = reducedMotion.matches ? 0 : 1;
    dots = [];
    for (let y = cellH / 2; y < height; y += cellH) {
      for (let x = cellW / 2; x < width; x += cellW) {
        if (data[(Math.floor(y) * mask.canvas.width + Math.floor(x)) * 4 + 3] < 120) continue;
        dots.push({
          homeX: x, homeY: y, vx: 0, vy: 0, sprite: Math.floor(Math.random() * GLYPHS.length * COLORS.length),
          x: x + spread * (Math.random() - 0.5) * width, y: y + spread * (Math.random() - 0.5) * height,
        });
      }
    }
    // Every character is drawn once per colour, then copied: much faster than fillText for each dot.
    sprites = COLORS.flatMap((color) => GLYPHS.map((glyph) => {
      const sprite = new OffscreenCanvas(Math.ceil(cellW * 2 * devicePixelRatio), Math.ceil(cellH * 2 * devicePixelRatio));
      const c = sprite.getContext("2d");
      c.font = `600 ${cellH * 1.3 * devicePixelRatio}px "Geist Mono", monospace`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = color;
      c.fillText(glyph, sprite.width / 2, sprite.height / 2);
      return sprite;
    }));
  }

  function draw(now) {
    frame = null;
    const dt = Math.min(2, (now - (last ?? now)) / 16.7);
    last = now;
    ctx.clearRect(0, 0, width, height);
    const reach = cellW * 14;
    let moving = false;
    for (const d of dots) {
      const dx = d.x - pointer.x, dy = d.y - pointer.y;
      const near = Math.hypot(dx, dy) || 1;
      if (near < reach) {
        const push = ((reach - near) / reach) * 2.4 * dt;
        d.vx += (dx / near) * push;
        d.vy += (dy / near) * push;
      }
      d.vx = (d.vx + (d.homeX - d.x) * 0.018 * dt) * 0.86 ** dt;
      d.vy = (d.vy + (d.homeY - d.y) * 0.018 * dt) * 0.86 ** dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.homeX - d.x) + Math.abs(d.homeY - d.y) > 0.15) moving = true;
      ctx.drawImage(sprites[d.sprite], d.x - cellW, d.y - cellH, cellW * 2, cellH * 2);
    }
    if (moving) redraw();
    else last = null;
  }
  function redraw() { frame ??= requestAnimationFrame(draw); }

  // The title stays as normal text until its fonts are here and the characters can replace it.
  Promise.allSettled([document.fonts.load('700 100px "Geist"'), document.fonts.load('600 12px "Geist Mono"')]).then(() => {
    title.style.color = "rgb(243 239 234 / 0.16)"; // a faint shape under the characters keeps the name readable
    fitCanvas(canvas, (context, w, h) => {
      [ctx, width, height] = [context, w, h];
      build();
      draw(performance.now());
    });
    if (reducedMotion.matches) return;
    hero.addEventListener("pointermove", (event) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      if (ctx) redraw();
    });
    hero.addEventListener("pointerleave", () => { pointer.x = pointer.y = -999; if (ctx) redraw(); });
    hero.addEventListener("click", (event) => {
      if (!ctx || event.target.closest("a, button")) return;
      for (const d of dots) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 12 + Math.random() * 34;
        d.vx += Math.cos(angle) * speed;
        d.vy += Math.sin(angle) * speed;
      }
      redraw();
    });
  });
}
