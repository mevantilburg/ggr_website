// Hall of fame: riders of earlier editions and their supporters, from our own copy of their Supporta pages (data/hall-of-fame.json).
// Renders the homepage block (#fameTeaser), the overview (#fameGrid) and one rider's page (#fameRider, hall-of-fame-rider.html?r=<id>).
import { translator } from "./index.js?v2.0";

const DATA = "/data/hall-of-fame.json?v2.2";
// The homepage shows these three riders
const TEASER = ["nathalie-appenzeller", "jos-de-bruyn", "pepijn-duijvestein"];

const lang = () => translator.getCurrentLanguage();
const locale = () => (lang() === "en" ? "en-GB" : lang());
const word = key => translator.getTranslationByKey(lang(), `fame.${key}`);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const euro = n => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const day = d => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
const riderUrl = r => `/hall-of-fame-rider.html?r=${encodeURIComponent(r.id)}`;
const photo = (r, lazy = true) => r.photo
  ? `<img src="/img/hall-of-fame/${esc(r.photo)}" alt="" width="960" height="540"${lazy ? ' loading="lazy"' : ""}>`
  : `<span class="no_photo" aria-hidden="true"></span>`;
// Riders' own text: blank lines make paragraphs, single line breaks stay
const paragraphs = text => esc(text).split(/\n\s*\n/).map(p => `<p>${p.trim().replace(/\n/g, "<br>")}</p>`).join("");

let data;
const load = async () => (data ??= await fetch(DATA).then(r => r.json()));

async function teaser(el) {
  const { riders } = await load();
  el.innerHTML = TEASER.map(id => riders.find(r => r.id === id)).filter(Boolean).map(r =>
    `<a class="fame_card" href="${riderUrl(r)}">${photo(r)}<span class="txt"><b>${esc(r.name)}</b><small>Glorious Glacier Ride ${r.edition}</small></span></a>`).join("");
}

let edition = "all";
async function grid(el) {
  const { riders } = await load();
  const w = { all: await word("all"), donations: await word("donations") };
  const editions = [...new Set(riders.map(r => r.edition))].sort();
  const shown = riders.filter(r => edition === "all" || r.edition === +edition).sort((a, b) => b.raised - a.raised);
  el.innerHTML = `
    <div class="fame_filter" role="group">${["all", ...editions].map(e =>
      `<button type="button" data-edition="${e}" aria-pressed="${String(e) === String(edition)}">${e === "all" ? esc(w.all) : e}</button>`).join("")}</div>
    <div class="fame_grid">${shown.map(r => `
      <a class="fame_card" href="${riderUrl(r)}">${photo(r)}<span class="txt"><b>${esc(r.name)}</b>
        <small>Glorious Glacier Ride ${r.edition}</small>
        <span class="raised">${euro(r.raised)}</span><small>${r.donations.length} ${esc(w.donations)}</small></span></a>`).join("")}
    </div>`;
  el.querySelectorAll("[data-edition]").forEach(b => b.addEventListener("click", () => { edition = b.dataset.edition; grid(el); }));
}

async function rider(el) {
  const { riders } = await load();
  const r = riders.find(x => x.id === new URLSearchParams(location.search).get("r"));
  const back = `<p class="back"><a href="/hall-of-fame.html">← ${esc(await word("back"))}</a></p>`;
  if (!r) { el.innerHTML = back + `<p class="lead">${esc(await word("notFound"))}</p>`; return; }
  const w = Object.fromEntries(await Promise.all(["raised", "donations", "story", "messages", "anonymous", "support"].map(async k => [k, await word(k)])));
  document.title = `${r.name} | Hall of fame | Glorious Glacier Ride`;
  el.innerHTML = `${back}
    <div class="fame_head">${photo(r, false)}
      <div><h1>${esc(r.name)}</h1><p class="edition">Glorious Glacier Ride ${r.edition}</p>
        <p class="stats"><span><b>${euro(r.raised)}</b>${esc(w.raised)}</span><span><b>${r.donations.length}</b>${esc(w.donations)}</span></p>
        ${r.donate ? `<a class="cta_button" href="${esc(r.donate)}" target="_blank" rel="noopener">${esc(w.support)}</a>` : ""}</div>
    </div>
    ${r.story ? `<section class="fame_story"><h2>${esc(w.story)}</h2>${paragraphs(r.story)}</section>` : ""}
    ${r.donations.length ? `<section class="fame_messages"><h2>${esc(w.messages)}</h2><ul>${r.donations.map(d => `
      <li><b>${esc(d.name || w.anonymous)}</b><time datetime="${d.date}">${day(d.date)}</time>${d.message ? `<p>${esc(d.message)}</p>` : ""}</li>`).join("")}
    </ul></section>` : ""}`;
}

const parts = [["fameTeaser", teaser], ["fameGrid", grid], ["fameRider", rider]];
const render = () => parts.forEach(([id, fn]) => { const el = document.getElementById(id); if (el) fn(el); });
render();
// Labels, amounts and dates follow the language switch
let shownLang = document.documentElement.lang;
new MutationObserver(() => {
  if (document.documentElement.lang === shownLang) return;
  shownLang = document.documentElement.lang;
  render();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
