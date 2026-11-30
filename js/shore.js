import { allBoats, drawBoat, decDay, loadMine } from "./boat.js";
import { makeFire } from "./fire.js";

// Simple filter: blocks links, contact details, rude words
const BAD = /\b(stupid|idiot|hate|kill|ugly|dumb|loser)\b/i;
export function clean(s, fallback = "a secret wish ✨") {
  return /http|www\.|\.com|@|\d{6,}/i.test(s) || BAD.test(s) ? fallback : s;
}
export function canLand() { const m = loadMine(); return !!m && decDay() === m.day; }

let cv, ctx, W, H, fire, raf, t0, prev, mine, twins, wishes, rise, nextWish, wi, ui, stars = [];
let bound = false, run = false;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const R = (a, b) => a + Math.random() * (b - a);
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export function startLanding(canvas, ui_) {
  stopLanding();
  cv = canvas; ctx = cv.getContext("2d"); ui = ui_;
  mine = loadMine(); if (!mine) return;
  twins = allBoats().filter(b => b.day === mine.day && !b.mine);
  wishes = [mine, ...twins].map(b => ({ name: b.name, txt: clean(b.wish) }));
  fire = makeFire(); rise = []; wi = 0; nextWish = 7;
  ui.title.textContent = "HAPPY BIRTHDAY, " + mine.name.toUpperCase();
  ui.title.classList.remove("show"); ui.buttons.classList.remove("show");
  if (!bound) {
    bound = true;
    addEventListener("resize", resize);
    cv.addEventListener("pointerdown", e => { // Easter egg: tap fire = sparks jump
      const r = cv.getBoundingClientRect();
      if (run && Math.hypot(e.clientX - r.left - W * .5, e.clientY - r.top - H * .74) < 70) fire.burst(W * .5, H * .74 - 10, 40);
    });
  }
  resize(); run = true; t0 = prev = performance.now();
  raf = requestAnimationFrame(frame);
}
export function stopLanding() { run = false; cancelAnimationFrame(raf); }

function resize() {
  if (!cv || !cv.clientWidth) return;
  const dpr = devicePixelRatio || 1;
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: 70 }, () => ({ x: R(0, W), y: R(0, H * .36), r: R(.4, 1.5), p: R(0, 6) }));
}

function frame(ms) {
  if (!run) return;
  const dt = Math.min(.05, (ms - prev) / 1000); prev = ms;
  const T = (ms - t0) / 1000 + (still ? 30 : 0), k = dt * 60;
  const hy = H * .4, sy = H * .62, fx = W * .5, fy = H * .76;

  // sky
  let g = ctx.createLinearGradient(0, 0, 0, hy);
  g.addColorStop(0, "#070a1f"); g.addColorStop(1, "#14205a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
  ctx.fillStyle = "#dfe6ff";
  stars.forEach(s => { ctx.globalAlpha = .4 + .5 * Math.sin(T * 2 + s.p); ctx.fillRect(s.x, s.y, s.r, s.r); });
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f4f6ff"; ctx.beginPath(); ctx.arc(W * .82, H * .1, 20, 0, 7); ctx.fill();
  // water
  g = ctx.createLinearGradient(0, hy, 0, sy);
  g.addColorStop(0, "#0a1230"); g.addColorStop(1, "#0e1840");
  ctx.fillStyle = g; ctx.fillRect(0, hy, W, sy - hy);
  ctx.strokeStyle = "rgba(124,77,255,.3)"; ctx.lineWidth = 1.5;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = hy + (r + 1) * (sy - hy) / 5 + Math.sin(x / 40 + T + r) * 3;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  // sand
  g = ctx.createLinearGradient(0, sy, 0, H);
  g.addColorStop(0, "#3a2f45"); g.addColorStop(1, "#1a1426");
  ctx.fillStyle = g; ctx.fillRect(0, sy, W, H - sy);
  ctx.strokeStyle = "rgba(223,230,255,.3)";
  ctx.beginPath();
  for (let x = 0; x <= W; x += 10) { const y = sy + Math.sin(x / 30 + T * 1.5) * 3; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();

  // my boat glides in, bumps the sand, lantern dims
  const p = ease(T / 3.5);
  const bx = -40 + (W * .25 + 40) * p, by = H * .52 + H * .11 * p;
  const glow = T < 3.5 ? 1 : Math.max(.25, 1 - (T - 3.5) * .4);
  drawBoat(ctx, bx, by, mine, 1.5, T, glow);
  ctx.fillStyle = "#dfe6ff"; ctx.font = "11px Poppins"; ctx.textAlign = "center";
  ctx.fillText("YOU", bx, by + 26);

  // twins gather as little lights
  twins.forEach((b, i) => {
    const a = twins.length > 1 ? Math.PI * i / (twins.length - 1) : Math.PI / 2;
    const tx = fx + Math.cos(a) * 110, ty = fy + Math.sin(a) * 38 + 18;
    const al = Math.min(1, Math.max(0, (T - 3.5 - i * .4) / 1));
    if (!al) return;
    const gg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 16);
    gg.addColorStop(0, b.color); gg.addColorStop(1, b.color + "00");
    ctx.globalAlpha = al * (.7 + .3 * Math.sin(T * 3 + i));
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(tx, ty, 16, 0, 7); ctx.fill();
    ctx.globalAlpha = al; ctx.fillStyle = "#dfe6ff"; ctx.font = "10px Poppins";
    ctx.fillText(b.name, tx, ty + 24);
    ctx.globalAlpha = 1;
  });

  // fire pit + logs
  ctx.strokeStyle = "#5a4d66"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(fx, fy + 4, 42, 12, 0, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(fx, fy); ctx.fillStyle = "#3b2a1e";
  ctx.rotate(.4); ctx.fillRect(-30, -4, 60, 8); ctx.rotate(-.8); ctx.fillRect(-30, -4, 60, 8);
  ctx.restore();

  // bonfire lights up at 5s
  const power = ease((T - 5) / 2);
  fire.set(power);
  fire.draw(ctx, fx, fy, dt);
  if (power > 0) {
    const fl = .85 + .1 * Math.sin(T * 17) + .05 * Math.sin(T * 29);
    g = ctx.createRadialGradient(fx, fy - 20, 10, fx, fy - 20, Math.max(W, H) * .7);
    g.addColorStop(0, `rgba(255,154,60,${.45 * power * fl})`); g.addColorStop(1, "rgba(255,90,31,0)");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // wishes burn and rise one by one
  if (power > .5 && T >= nextWish) {
    const w = wishes[wi++ % wishes.length];
    nextWish = T + 1.8;
    rise.push({ t: `${w.name}: ${w.txt}`, x: fx + R(-W * .2, W * .2), y: fy - 40, life: 1 });
    fire.burst(fx, fy - 20, 25);
  }
  ctx.font = "13px Poppins"; ctx.textAlign = "center";
  rise.forEach(r => {
    r.y -= .7 * k; r.life -= dt / 6;
    const x = Math.min(W * .7, Math.max(W * .3, r.x + Math.sin(T * 2 + r.y / 30) * 6));
    ctx.globalAlpha = Math.max(0, Math.min(1, r.life * 2));
    ctx.shadowColor = "#ff9a3c"; ctx.shadowBlur = 10; ctx.fillStyle = "#ffd9a0";
    ctx.fillText(r.t, x, r.y, 2 * Math.min(x, W - x) - 10);
  });
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  rise = rise.filter(r => r.life > 0);

  // birthday text + spark confetti
  if (T >= 7) {
    ui.title.classList.add("show");
    if (Math.random() < .06 * k) fire.burst(fx + R(-W * .3, W * .3), fy - R(0, 60), 3);
  }
  if (T >= 9) ui.buttons.classList.add("show");
  raf = requestAnimationFrame(frame);
}
