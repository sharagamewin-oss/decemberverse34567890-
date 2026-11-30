export const FLAGS = ["🌙", "⭐", "❄️", "🔥", "🌸"];
const KEY = "dv_myboat";

// Today's date (supports ?date=2026-12-14 for testing)
export function getToday() {
  const p = new URLSearchParams(location.search).get("date");
  return p ? new Date(p + "T12:00:00") : new Date();
}
// 0 = before December (harbour), 1-31 = December date, 31 = after
export function decDay() {
  const d = getToday(), y = d.getFullYear(), m = d.getMonth();
  if (y < 2026 || (y === 2026 && m < 11)) return 0;
  if (y > 2026) return 31;
  return d.getDate();
}
export function progress(day) {
  const t = decDay();
  return t === 0 ? 0 : Math.min(1, t / day);
}
export function daysLeft(day) { return Math.max(0, day - decDay()); }

export const DEMO_BOATS = [
  { name: "Demo Luna", day: 5, wish: "To see snow once", style: "lantern", color: "#7c4dff", flag: "❄️" },
  { name: "Demo Arun", day: 12, wish: "A big family dinner", style: "sail", color: "#4fc3f7", flag: "⭐" },
  { name: "Demo Meera", day: 20, wish: "Learn to paint", style: "paper", color: "#ff5fa2", flag: "🌸" },
  { name: "Demo Kabir", day: 20, wish: "A calm, happy year", style: "lantern", color: "#ffb74d", flag: "🌙" },
  { name: "Demo Zoya", day: 25, wish: "Hug everyone I love", style: "sail", color: "#81c784", flag: "🔥" },
  { name: "Demo Ravi", day: 31, wish: "New year, new me", style: "paper", color: "#ba68c8", flag: "⭐" }
].map(b => ({ ...b, demo: true }));

export function loadMine() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function saveMine(b) { localStorage.setItem(KEY, JSON.stringify(b)); }

export function allBoats() {
  const mine = loadMine();
  return mine ? [...DEMO_BOATS, { ...mine, mine: true }] : [...DEMO_BOATS];
}

// Draw one boat. s = scale, t = time (for glow pulse)
export function drawBoat(ctx, x, y, b, s, t, glow = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const pulse = 0.7 + 0.3 * Math.sin(t * 2 + x);
  const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 34);
  g.addColorStop(0, b.color + "cc");
  g.addColorStop(1, b.color + "00");
  ctx.globalAlpha = pulse * glow;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -6, 34, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#1a1f3d";
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(9, 8); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = b.color;
  if (b.style === "paper") {
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, -16); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  } else if (b.style === "sail") {
    ctx.fillRect(-1, -22, 2, 22);
    ctx.beginPath(); ctx.moveTo(2, -22); ctx.lineTo(14, -4); ctx.lineTo(2, -4); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath(); ctx.arc(0, -7, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.font = "11px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(b.flag, 0, -26);
  ctx.restore();
}

// Join form
export function setupJoin(onDone) {
  const $ = id => document.getElementById(id);
  const day = $("f-day"), flag = $("f-flag");
  if (!day.options.length) {
    for (let i = 1; i <= 31; i++) day.add(new Option("December " + i, i));
    FLAGS.forEach(f => flag.add(new Option(f, f)));
  }
  $("f-go").onclick = () => {
    const name = $("f-name").value.trim();
    const wish = $("f-wish").value.trim();
    const msg = $("f-msg");
    if (name.length < 2) return msg.textContent = "Please add a display name.";
    if (!wish) return msg.textContent = "Please write a wish.";
    if (!$("f-consent").checked) return msg.textContent = "Please tick the kindness box.";
    saveMine({
      name, wish, day: +day.value, style: $("f-style").value,
      color: $("f-color").value, flag: flag.value,
      show: $("f-show").checked, born: Date.now()
    });
    msg.textContent = "";
    onDone();
  };
}
