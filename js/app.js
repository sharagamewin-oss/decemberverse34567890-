import { initSea, refreshBoats, celebrateLaunch } from "./sea.js";
import { setupJoin } from "./boat.js";

const pages = document.querySelectorAll(".page");
const info = document.getElementById("info");
let seaStarted = false;

function show(name) {
  pages.forEach(p => { p.classList.remove("show"); p.classList.remove("active"); });
  const page = document.querySelector(`[data-page="${name}"]`);
  page.classList.add("active");
  requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add("show")));
  if (name === "sea" && !seaStarted) {
    seaStarted = true;
    initSea(document.getElementById("sea"), pick);
  }
  if (name === "sea") refreshBoats();
  if (name === "join") setupJoin(() => { location.hash = "#/"; setTimeout(celebrateLaunch, 300); });
}

function pick(b) {
  if (!b) return info.classList.add("hidden");
  info.classList.remove("hidden");
  const when = b.left > 0 ? `${b.left} day(s) until their shore` : "Landed on their shore";
  info.innerHTML = `<b>${esc(b.flag + " " + b.name)}</b><br>Shore: December ${b.day}<br><i>"${esc(b.wish)}"</i><br><small>${when}</small>`;
}
function esc(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function route() { show(location.hash === "#/join" ? "join" : "sea"); }
addEventListener("hashchange", route);
route();
import { initSea, refreshBoats, celebrateLaunch } from "./sea.js";
import { setupJoin } from "./boat.js";
import { setupProfile } from "./profile.js";
import { startLanding, stopLanding, canLand } from "./shore.js";

const $ = id => document.getElementById(id);
const pages = document.querySelectorAll(".page");
const info = $("info");
let seaStarted = false;

function show(name) {
  stopLanding();
  pages.forEach(p => { p.classList.remove("show"); p.classList.remove("active"); });
  const page = document.querySelector(`[data-page="${name}"]`);
  page.classList.add("active");
  requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add("show")));
  $("land-btn").classList.toggle("hidden", !(name === "sea" && canLand()));
  if (name === "sea") {
    if (!seaStarted) { seaStarted = true; initSea($("sea"), pick); }
    else refreshBoats();
  }
  if (name === "join") setupJoin(() => { location.hash = "#/"; setTimeout(celebrateLaunch, 300); });
  if (name === "me") setupProfile();
  if (name === "land") startLanding($("land"), { title: $("land-title"), buttons: $("land-btns") });
}

function pick(b) {
  if (!b) return info.classList.add("hidden");
  info.classList.remove("hidden");
  const when = b.left > 0 ? `${b.left} day(s) until their shore` : "Landed on their shore";
  info.innerHTML = `<b>${esc(b.flag + " " + b.name)}</b><br>Shore: December ${b.day}<br><i>"${esc(b.wish)}"</i><br><small>${when}</small>`;
}
function esc(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

$("bless").onclick = () => { $("land-msg").textContent = "Secret Letters arrive in Phase 5 💌"; };
$("card1").onclick = () => { $("land-msg").textContent = "Soul Card arrives in Phase 6 🎴"; };

function route() {
  const h = location.hash;
  if (h === "#/land" && !canLand()) { location.hash = "#/me"; return; } // not your day yet
  show({ "#/join": "join", "#/me": "me", "#/land": "land" }[h] || "sea");
}
addEventListener("hashchange", route);
route();
