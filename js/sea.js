import { allBoats, drawBoat, progress, daysLeft, decDay } from "./boat.js";

let cv, ctx, W = 0, H = 0, WW = 0, camX = 0, stars = [], boats = [], onPick;
let launchTime = 0, drag = null, moved = false;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997; }
const clamp = v => Math.max(0, Math.min(WW - W, v));
const shoreX = d => WW * (0.08 + 0.88 * (d - 1) / 30);
const boatX = b => WW * 0.04 + (shoreX(b.day) - WW * 0.04) * progress(b.day);

export function initSea(canvas, pickCb) {
  cv = canvas; ctx = cv.getContext("2d"); onPick = pickCb;
  cv.style.touchAction = "pan-y";
  addEventListener("resize", resize);
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, c: camX }; moved = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) moved = true;
    camX = clamp(drag.c - dx);
  });
  cv.addEventListener("pointerup", e => { if (drag && !moved) tap(e); drag = null; });
  refreshBoats();
  const mine = boats.find(b => b.mine);
  camX = clamp(boatX(mine || { day: Math.max(1, decDay()) }) - W / 2);
  requestAnimationFrame(frame);
}
export function refreshBoats() { boats = allBoats(); if (cv) resize(); }
export function celebrateLaunch() { launchTime = performance.now(); }

function resize() {
  if (!cv || !cv.clientWidth) return;
  const dpr = devicePixelRatio || 1;
  W = cv.clientWidth; H = cv.clientHeight;
  WW = Math.max(W * 3, 1800);           // the sea is 3x wider than the screen
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H * .45, r: Math.random() * 1.4 + .3, p: Math.random() * 6 }));
  camX = clamp(camX);
}

function place(b, t) {
  const lane = 0.58 + 0.34 * hash(b.name);
  b._x = boatX(b) + Math.sin(t + b.day) * 4;
  b._y = H * lane + Math.sin(t * 1.5 + b.day) * 3;
}

function frame(ms) {
  const t = still ? 0 : ms / 1000;
  if (!W) { requestAnimationFrame(frame); return; }
  let g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#070a1f"); g.addColorStop(.45, "#0e1840"); g.addColorStop(.46, "#0a1230"); g.addColorStop(1, "#050818");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#dfe6ff";
  stars.forEach(s => { ctx.globalAlpha = .5 + .5 * Math.sin(t * 2 + s.p); ctx.fillRect(s.x, s.y, s.r, s.r); });
  ctx.globalAlpha = 1;
  // moon (stays in the sky), glow, reflection
  const mx = W * .8, my = H * .14;
  g = ctx.createRadialGradient(mx, my, 5, mx, my, 90);
  g.addColorStop(0, "rgba(223,230,255,.6)"); g.addColorStop(1, "rgba(223,230,255,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 7); ctx.fill();
  ctx.fillStyle = "#f4f6ff"; ctx.beginPath(); ctx.arc(mx, my, 26, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(223,230,255,.12)";
  for (let i = 0; i < 14; i++) {
    const y = H * .46 + i * (H * .04), w = 60 - i * 3 + Math.sin(t * 2 + i) * 8;
    ctx.fillRect(mx - w / 2, y, w, 3);
  }
  // waves move with the camera
  ctx.strokeStyle = "rgba(124,77,255,.25)"; ctx.lineWidth = 1.5;
  for (let r = 0; r < 7; r++) {
    ctx.beginPath();
    const y0 = H * (.5 + r * .075);
    for (let x = 0; x <= W; x += 12) {
      const y = y0 + Math.sin((x + camX) / 40 + t * 1.2 + r) * 4;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  // 31 shore fire pits along the bottom
  const today = decDay();
  ctx.textAlign = "center"; ctx.font = "10px Poppins";
  for (let d = 1; d <= 31; d++) {
    const x = shoreX(d) - camX;
    if (x < -40 || x > W + 40) continue;
    const y = H * .965, lit = d <= today;
    if (lit) {
      g = ctx.createRadialGradient(x, y, 0, x, y, 26);
      g.addColorStop(0, "rgba(255,154,60,.8)"); g.addColorStop(1, "rgba(255,154,60,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
    }
    ctx.fillStyle = lit ? "#ff9a3c" : "#3a3f66";
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
    ctx.fillStyle = d === today ? "#fff" : "rgba(223,230,255,.6)";
    ctx.fillText(d, x, y - 10);
  }
  // boats
  boats.forEach(b => place(b, t));
  [...boats].sort((a, b) => a._y - b._y).forEach(b => {
    const x = b._x - camX;
    if (x < -50 || x > W + 50) return;
    let s = 1;
    if (b.mine) {
      const age = (performance.now() - launchTime) / 1500;
      if (launchTime && age < 1) s = .2 + .8 * age;
      ctx.fillStyle = "#fff"; ctx.font = "10px Poppins"; ctx.textAlign = "center";
      ctx.fillText("YOU", x, b._y + 22);
    }
    drawBoat(ctx, x, b._y, b, s, t);
  });
  // misty harbour before 1 Dec
  if (today === 0) {
    ctx.save(); ctx.translate(-camX, 0);
    g = ctx.createLinearGradient(0, 0, WW * .12, 0);
    g.addColorStop(0, "rgba(200,210,255,.4)"); g.addColorStop(1, "rgba(200,210,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, H * .45, WW * .12, H * .55);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

function tap(e) {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left + camX, y = e.clientY - r.top;
  let best = null, bd = 40;
  boats.forEach(b => { const d = Math.hypot(b._x - x, b._y - y); if (d < bd) { bd = d; best = b; } });
  onPick(best && { ...best, left: daysLeft(best.day) });
}
