// Homepage: glacier comparison, ride figures and stage picker.
// Stages come from data/route-data-velo.js (ROUTE_DATA), the profile from data/route-profile.js (ROUTE_PROFILE).
import { translator } from "./index.js?v2.0";

const $ = id => document.getElementById(id);
const days = ROUTE_DATA.days;
const stages = days.slice(0, -1); // the last entry is only the finish town
const words = {};
let current = 1;

const lang = () => translator.getCurrentLanguage();
const locale = () => (lang() === "en" ? "en-GB" : lang());
const number = value => new Intl.NumberFormat(locale(), { useGrouping: "always" }).format(value);
const date = (day, options) => new Date(`${day}T12:00:00`).toLocaleDateString(locale(), options);

$("compareRange").addEventListener("input", event => $("compare").style.setProperty("--x", event.target.value + "%"));

// The warming stripes run from blue in Innsbruck to red in Chamonix; the chosen stage has an orange ridge
function drawProfile() {
  const svg = $("profile"), w = svg.clientWidth, h = svg.clientHeight;
  const { elevations, stageRanges, cols } = ROUTE_PROFILE;
  const small = w < 700, last = elevations.length - 1;
  const x = share => share / 100 * w;
  const y = metres => h - (metres - 200) / 2900 * (h - 34);
  const ridge = "M" + elevations.map((metres, i) => `${(i / last * w).toFixed(1)} ${y(metres).toFixed(1)}`).join("L");
  const area = `${ridge}L${w} ${h}L0 ${h}Z`;
  const [from, to] = stageRanges[current];
  const borders = [...new Set(stageRanges.map(range => range[1]))].slice(0, -1);
  // On a phone the last label would touch the ridge next to it
  const labels = (small ? cols.slice(0, -1) : cols).map(([name, share, metres]) => {
    const label = small ? name : `${name} ${number(metres)} m`;
    return `<text x="${Math.min(w - (small ? 30 : 64), x(share))}" y="${y(metres) - 12}" text-anchor="middle" font-size="14" font-weight="700" fill="#08306b">${label}</text>`;
  });
  const town = y(elevations[Math.round(from / 100 * last)]);
  svg.innerHTML = `
    <clipPath id="stageClip"><rect x="${x(from)}" y="0" width="${x(to - from)}" height="${h}"/></clipPath>
    <clipPath id="areaClip"><path d="${area}"/></clipPath>
    <g clip-path="url(#areaClip)">
      <image href="/img/stripes-h.png" width="${w}" height="${h}" preserveAspectRatio="none"/>
    </g>
    <g clip-path="url(#areaClip)" stroke="#fff" stroke-width="2">${borders.map(share => `<path d="M${x(share)} 0V${h}"/>`).join("")}</g>
    <path d="${ridge}" fill="none" stroke="#08306b" stroke-width="${small ? 1.5 : 2.5}" stroke-linejoin="round"/>
    <path d="${ridge}" fill="none" stroke="#ff8647" stroke-width="${small ? 4 : 6}" stroke-linejoin="round" clip-path="url(#stageClip)"/>
    ${from === to ? `<circle cx="${x(from)}" cy="${town}" r="8" fill="#ff8647" stroke="#08306b" stroke-width="2.5"/>` : ""}
    ${labels.join("")}`;
}

// Click a mountain to open its stage
$("profile").addEventListener("click", event => {
  const box = $("profile").getBoundingClientRect();
  const share = (event.clientX - box.left) / box.width * 100;
  const index = ROUTE_PROFILE.stageRanges.findIndex(([from, to]) => share >= from && share < to);
  if (index >= 0) showStage(index);
});

function showStage(index) {
  current = index;
  const { location, stats } = stages[index];
  const next = days[index + 1].location.city;
  const rest = !stats.distance;
  // A stage that ends where it started is a round trip to its main sight
  const via = next === location.city ? `${stats.points[0].name} – ` : "";
  const route = rest ? `${words.restDay}: ${location.city}` : `${location.city} – ${via}${next}`;
  [...$("days").children].forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  // Per day: one sight with a "card" (postcard from img/cards/home/) and a "photo" of the ride (img/stages/)
  const card = stats.points.find(point => point.card);
  $("stage").innerHTML = `
    <div><p>${date(stats.day, { weekday: "long", day: "numeric", month: "long" })}</p><h3>${route}</h3>
      ${rest ? "" : `<p class="numbers"><b>${stats.distance} km</b>${number(stats.elevation)} m ${words.climbing}</p>`}</div>
    <div><b>${words.onTheWay}</b><ul>${stats.points.map(point => `<li>${point.name}</li>`).join("")}</ul></div>
    <div class="cards">
      <img src="/img/cards/home/${card.card}.jpg" alt="${card.name}" width="640" height="454">
      <figure><img src="/img/stages/${stats.photo}.jpg" alt="" width="720" height="540"><figcaption>${stats.photoCaption}</figcaption></figure>
    </div>`;
  drawProfile();
}

async function render() {
  for (const key of ["restDay", "climbing", "onTheWay"]) {
    words[key] = await translator.getTranslationByKey(lang(), `home.${key}`);
  }
  const total = key => stages.reduce((sum, day) => sum + (day.stats[key] || 0), 0);
  $("factDistance").textContent = `${number(total("distance"))} km`;
  $("factClimb").textContent = `${number(total("elevation"))} m`;
  $("days").innerHTML = stages.map(({ stats }) => {
    const label = stats.distance ? `${stats.distance} km` : words.restDay;
    return `<button type="button"><b>${date(stats.day, { day: "numeric", month: "short" })}</b>${label}</button>`;
  }).join("");
  [...$("days").children].forEach((button, i) => button.addEventListener("click", () => showStage(i)));
  showStage(current);
}

await render();
new ResizeObserver(drawProfile).observe($("profile"));

let shown = document.documentElement.lang;
new MutationObserver(() => {
  if (document.documentElement.lang === shown) return;
  shown = document.documentElement.lang;
  render();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
