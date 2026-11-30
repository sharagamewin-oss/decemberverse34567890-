import { FLAGS, loadMine, saveMine, progress, daysLeft, decDay } from "./boat.js";

export function setupProfile() {
  const $ = id => document.getElementById(id);
  const m = loadMine();
  const box = $("me-box"), empty = $("me-empty");
  if (!m) { box.classList.add("hidden"); empty.classList.remove("hidden"); return; }
  empty.classList.add("hidden"); box.classList.remove("hidden");

  const fl = $("m-flag");
  if (!fl.options.length) FLAGS.forEach(f => fl.add(new Option(f, f)));
  $("m-name").value = m.name; $("m-wish").value = m.wish;
  $("m-style").value = m.style; $("m-color").value = m.color;
  fl.value = m.flag; $("m-show").checked = !!m.show;

  $("me-shore").textContent = "Your shore: December " + m.day;
  $("me-bar").style.width = Math.round(progress(m.day) * 100) + "%";
  const left = daysLeft(m.day);
  $("me-days").textContent = decDay() === 0
    ? "Your boat waits in the misty harbour. Sailing starts 1 December."
    : left > 0 ? `${left} day(s) until your shore ⛵`
    : left === 0 ? "🔥 Today is your shore!" : "";
  if (decDay() > m.day) $("me-days").textContent = "Your boat rests on the sand as a glowing keepsake 🏮";
  $("m-land").classList.toggle("hidden", decDay() !== m.day);

  $("m-save").onclick = () => {
    const name = $("m-name").value.trim(), wish = $("m-wish").value.trim();
    if (name.length < 2 || !wish) return $("m-msg").textContent = "Name and wish can't be empty.";
    saveMine({ ...m, name, wish, style: $("m-style").value, color: $("m-color").value, flag: fl.value, show: $("m-show").checked });
    $("m-msg").textContent = "Saved ✨";
  };
  $("m-land").onclick = () => { location.hash = "#/land"; };
  $("m-card").onclick = () => { $("m-msg").textContent = "Soul Card arrives in Phase 6 🎴"; };
  $("m-del").onclick = () => {
    if (confirm("Delete your boat? This cannot be undone.")) {
      localStorage.removeItem("dv_myboat");
      location.hash = "#/";
    }
  };
}
