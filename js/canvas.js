const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Sizes a canvas to its box and calls draw(ctx, width, height) in CSS pixels on every resize.
function fitCanvas(canvas, draw) {
  const ctx = canvas.getContext("2d");
  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    draw(ctx, w, h);
  });
  observer.observe(canvas);
  return () => observer.disconnect();
}
