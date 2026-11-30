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
