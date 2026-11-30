// Flame + spark particles
const R = (a, b) => a + Math.random() * (b - a);

export function makeFire() {
  const fl = [], sp = [];
  let power = 0;
  return {
    set(p) { power = p; },
    burst(x, y, n) {
      for (let i = 0; i < n; i++) sp.push({ x, y, vx: R(-3, 3), vy: R(-6, -1.5), life: 1, hue: R(20, 50) });
    },
    draw(ctx, x, y, dt) {
      const k = dt * 60;
      const n = Math.round(5 * power * k);
      for (let i = 0; i < n; i++) fl.push({ x: x + R(-16, 16), y, vx: R(-.3, .3), vy: R(-2.4, -1), life: 1, r: R(9, 17) });
      if (Math.random() < .5 * power * k) sp.push({ x: x + R(-10, 10), y: y - 10, vx: R(-.8, .8), vy: R(-3.5, -1.5), life: 1, hue: R(20, 50) });
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = fl.length - 1; i >= 0; i--) {
        const f = fl[i];
        f.x += f.vx * k; f.y += f.vy * k; f.life -= .025 * k;
        if (f.life <= 0) { fl.splice(i, 1); continue; }
        const r = f.r * f.life + 3;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        g.addColorStop(0, `rgba(255,${Math.round(120 + 130 * f.life)},60,${f.life})`);
        g.addColorStop(1, "rgba(255,90,31,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill();
      }
      for (let i = sp.length - 1; i >= 0; i--) {
        const s = sp[i];
        s.x += s.vx * k; s.y += s.vy * k; s.vy += .05 * k; s.vx *= .99; s.life -= .012 * k;
        if (s.life <= 0) { sp.splice(i, 1); continue; }
        ctx.fillStyle = `hsla(${s.hue},100%,65%,${s.life})`;
        ctx.fillRect(s.x, s.y, 2.2, 2.2);
      }
      ctx.restore();
    }
  };
}
