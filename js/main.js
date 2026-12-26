const GITHUB = "https://github.com/abdellahayad/";

const video = (p) => `
  <video src="videos/${p.video}.mp4" poster="videos/${p.video}.jpg" width="960" height="600" muted loop playsinline controls
    preload="none" aria-label="${p.name} running" class="block aspect-[8/5] w-full bg-ink object-cover"></video>`;

const links = (p) => `
  <a href="${GITHUB + p.repo}" class="btn btn-main">View on GitHub<span class="sr-only">: ${p.name}</span> <span aria-hidden="true">&rarr;</span></a>
  ${p.play ? `<button type="button" data-play="${p.name}" class="btn">Try the demo</button>` : ""}`;

const tech = (p) => `<ul class="flex flex-wrap gap-2">${p.tech.map((t) => `<li class="tag font-mono text-xs">${t}</li>`).join("")}</ul>`;

const featured = projects.filter((p) => p.featured);
const two = (n) => String(n).padStart(2, "0");
document.getElementById("featured").innerHTML = featured
  .map(
    (p, i) => `
    <article class="reveal grid overflow-hidden rounded-[2rem] border border-line bg-panel lg:min-h-[36rem] lg:grid-cols-[1fr_1.3fr]">
      <div class="flex flex-col p-6 sm:p-10">
        <div class="flex items-center justify-between font-mono text-xs">
          <p class="rounded-full border border-copper/40 px-3 py-1.5 text-copper">${p.area}</p>
          <p class="text-haze">${two(i + 1)} / ${two(featured.length)}</p>
        </div>
        <p class="label mt-6">${p.kicker}</p>
        <h3 class="mt-3 text-5xl leading-none font-medium tracking-[-0.05em] md:text-6xl">${p.name}</h3>
        <p class="mt-5 text-haze">${p.text}</p>
        <div class="mt-auto pt-8">${tech(p)}</div>
        <div class="mt-6 flex flex-wrap gap-3">${links(p)}</div>
      </div>
      <div class="bg-ink/50 flex flex-col justify-center gap-5 border-line p-4 max-lg:border-t sm:p-6 lg:border-l">
        <div class="overflow-hidden rounded-xl border border-white/15 shadow-2xl">${video(p)}</div>
        <p class="tag w-fit bg-ink/70 font-mono text-xs"><i class="mr-2 size-1.5 rounded-full bg-copper"></i>Recorded: ${p.caption}</p>
      </div>
    </article>`
  )
  .join("");

document.getElementById("others").innerHTML = projects
  .filter((p) => !p.featured)
  .map(
    (p) => `
    <article class="reveal flex flex-col overflow-hidden rounded-3xl border border-line bg-panel">
      <div class="border-b border-line">${video(p)}</div>
      <div class="flex flex-1 flex-col p-6">
        <h3 class="text-2xl font-medium tracking-tight">${p.name}</h3>
        <p class="mt-2 mb-5 text-haze">${p.text}</p>
        <div class="mt-auto">${tech(p)}</div>
        <div class="mt-5 flex flex-wrap gap-3">${links(p)}</div>
      </div>
    </article>`
  )
  .join("");

// Videos play only while they are on screen, and not at all by themselves with reduced motion.
if (!reducedMotion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) target.play().catch(() => {}); // the browser may refuse, the controls still work
        else target.pause();
      }
    },
    { threshold: 0.5 }
  );
  document.querySelectorAll("video").forEach((v) => observer.observe(v));
}

// The about text lights up word by word as it scrolls through the screen.
const story = document.getElementById("story");
if (!reducedMotion.matches) {
  for (const node of [...story.childNodes]) {
    const box = node.nodeType === Node.TEXT_NODE ? document.createElement("span") : node;
    const text = node.textContent;
    box.innerHTML = text.replace(/\S+/g, (word) => `<span class="word">${word}</span>`);
    if (box !== node) node.replaceWith(box);
  }
  const words = story.querySelectorAll(".word");
  const light = () => {
    const { top, height } = story.getBoundingClientRect();
    const progress = (innerHeight * 0.85 - top) / (height + innerHeight * 0.3);
    words.forEach((word, i) => { word.style.opacity = progress * words.length > i ? 1 : 0.2; });
  };
  addEventListener("scroll", light, { passive: true });
  addEventListener("resize", light);
  light();
}

// Playable projects open in a dialog. Only the open one runs.
const player = document.getElementById("player");
const stage = document.getElementById("stage");
const controls = document.getElementById("demo-controls");
const statusLine = document.getElementById("demo-status");
let stopDemo;

document.getElementById("work").addEventListener("click", (event) => {
  const name = event.target.closest("[data-play]")?.dataset.play;
  if (!name) return;
  const project = projects.find((p) => p.name === name);
  document.getElementById("demo-name").textContent = name;
  document.getElementById("demo-text").textContent = project.play;
  player.showModal();
  stopDemo = demos[name]({ stage, controls, say: (text) => { statusLine.textContent = text; } });
});
player.addEventListener("click", (event) => { if (event.target === player) player.close(); });
player.addEventListener("close", () => {
  stopDemo();
  stage.replaceChildren();
  controls.replaceChildren();
});

const clock = document.getElementById("clock");
const tick = () => {
  clock.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", minute: "2-digit" });
};
tick();
setInterval(tick, 10000);

const copy = document.getElementById("copy");
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("ayadabdellah08@gmail.com");
    copy.lastElementChild.textContent = "copied";
  } catch {
    copy.lastElementChild.textContent = "select it to copy"; // the browser refused clipboard access
  }
});
