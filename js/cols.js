// Col to Action: a horizontal strip of the eleven cards above the warming-stripes profile.
// The cols in view are marked on the route; hover or tap a number to find its card.
import { translator } from "./index.js?v2.0";

const $ = id => document.getElementById(id);
const track = $("cocTrack"), svg = $("cocProfile");
const cards = [...track.children];
// Position on the route (% of data/Ride_velo.gpx) and height of each col, in card order.
// Bettmeralp has no road: its mark is where the route passes below it, near Betten.
const COLS = [
  ["Norbertshöhe", 16.4, 1405], ["Reschenpass", 16.8, 1504], ["Passo dello Stelvio", 23.4, 2757],
  ["Passo di Foscagno", 28.3, 2291], ["Albulapass", 38.1, 2312], ["Oberalppass", 54.5, 2044],
  ["Furkapass", 58.2, 2429], ["Bettmeralp", 63.7, 1950], ["Barrage de Moiry", 83.7, 2249],
  ["Col de la Forclaz", 96.6, 1527], ["Col des Montets", 98.5, 1461]
];
const visible = new Set();
let hover = -1;

function draw() {
  const w = svg.clientWidth, h = svg.clientHeight;
  if (!w) return;
  const { elevations } = ROUTE_PROFILE, last = elevations.length - 1;
  const small = w < 700, r = small ? 10 : 15, gap = r * 2 + (small ? 2 : 8), top = r + 4;
  const x = share => share / 100 * w;
  const at = share => elevations[Math.round(share / 100 * last)];
  const y = metres => h - (metres - 200) / 2700 * (h - top - r - 26);
  const ridge = "M" + elevations.map((m, i) => `${(i / last * w).toFixed(1)} ${y(m).toFixed(1)}`).join("L");
  // Spread the numbers so neighbouring cols (Reschen, Forclaz/Montets) never overlap
  const bx = COLS.map(c => x(c[1]));
  for (let i = 0; i < bx.length; i++) bx[i] = Math.max(bx[i], i ? bx[i - 1] + gap : r);
  for (let i = bx.length - 1; i >= 0; i--) bx[i] = Math.min(bx[i], i < bx.length - 1 ? bx[i + 1] - gap : w - r);
  const shown = [...visible].sort((a, b) => a - b);
  const from = shown.length ? x(COLS[shown[0]][1]) - 8 : 0, to = shown.length ? x(COLS[shown.at(-1)][1]) + 8 : 0;
  const marks = COLS.map(([name, share, metres], i) => {
    const px = x(share), py = y(at(share)), on = visible.has(i), hot = hover === i;
    const fill = hot ? "#ff8647" : on ? "#08306b" : "#fff", ink = hot ? "#08306b" : on ? "#fff" : "#08306b";
    return `<g class="coc_mark" data-col="${i}" tabindex="-1">
      <title>${name} ${metres} m</title>
      <path d="M${bx[i]} ${top + r}L${px} ${py}" stroke="#08306b" stroke-width="1" stroke-dasharray="${on || hot ? "" : "3 3"}" opacity="${on || hot ? 1 : .5}"/>
      <circle cx="${px}" cy="${py}" r="${small ? 3 : 4}" fill="#08306b"/>
      <circle cx="${bx[i]}" cy="${top}" r="${r}" fill="${fill}" stroke="#08306b" stroke-width="2"/>
      <text x="${bx[i]}" y="${top + (small ? 4 : 5)}" text-anchor="middle" font-size="${small ? 11 : 14}" font-weight="700" fill="${ink}">${i + 1}</text>
    </g>`;
  });
  const label = hover >= 0 ? COLS[hover] : null;
  svg.innerHTML = `
    <clipPath id="cocArea"><path d="${ridge}L${w} ${h}L0 ${h}Z"/></clipPath>
    <clipPath id="cocShown"><rect x="${from}" y="0" width="${Math.max(0, to - from)}" height="${h}"/></clipPath>
    <g clip-path="url(#cocArea)"><image href="/img/stripes-h.png" width="${w}" height="${h}" preserveAspectRatio="none"/></g>
    <path d="${ridge}" fill="none" stroke="#08306b" stroke-width="${small ? 1.5 : 2.5}" stroke-linejoin="round"/>
    <path d="${ridge}" fill="none" stroke="#ff8647" stroke-width="${small ? 4 : 6}" stroke-linejoin="round" clip-path="url(#cocShown)"/>
    ${marks.join("")}
    ${label ? `<text x="${Math.min(Math.max(x(label[1]), 90), w - 90)}" y="${h - 10}" text-anchor="middle" font-size="${small ? 13 : 15}" font-weight="700" fill="#fff" paint-order="stroke" stroke="#08306b" stroke-width="4">${label[0]} · ${label[2]} m</text>` : ""}`;
}

// Which cards are in the strip right now
const seen = new IntersectionObserver(entries => {
  for (const e of entries) {
    const i = +e.target.dataset.col;
    e.isIntersecting ? visible.add(i) : visible.delete(i);
  }
  draw();
}, { root: track, threshold: .6 });
cards.forEach(c => seen.observe(c));

const setHover = i => { if (hover !== i) { hover = i; draw(); } };
cards.forEach((c, i) => {
  c.addEventListener("mouseenter", () => setHover(i));
  c.addEventListener("mouseleave", () => setHover(-1));
});
const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
// Remember where the arrows are heading, so quick repeated clicks keep moving
let target = null;
const go = d => {
  const max = Math.round((track.scrollWidth - track.clientWidth) / step());
  target = Math.min(max, Math.max(0, (target ?? Math.round(track.scrollLeft / step())) + d));
  track.scrollTo({ left: target * step(), behavior: "smooth" });
};
track.addEventListener("scrollend", () => { target = null; });
$("cocPrev").addEventListener("click", () => go(-1));
$("cocNext").addEventListener("click", () => go(1));
// Click (or tap) a number or the ridge: bring the nearest col's card into view
svg.addEventListener("click", event => {
  const mark = event.target.closest(".coc_mark");
  let i = mark ? +mark.dataset.col : -1;
  if (i < 0) {
    const share = (event.clientX - svg.getBoundingClientRect().left) / svg.clientWidth * 100;
    i = COLS.reduce((best, c, k) => Math.abs(c[1] - share) < Math.abs(COLS[best][1] - share) ? k : best, 0);
  }
  track.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
  setHover(i);
});
svg.addEventListener("mousemove", event => {
  const mark = event.target.closest(".coc_mark");
  if (mark) setHover(+mark.dataset.col);
});
svg.addEventListener("mouseleave", () => setHover(-1));
new ResizeObserver(draw).observe(svg);

// Click a card to see it larger; arrows and the keyboard step through the cols
const zoom = document.createElement("dialog");
zoom.className = "coc_zoom";
zoom.innerHTML = `<img alt="">
  <button type="button" class="coc_close" data-i18n="colToAction.close" data-i18n-attr="ariaLabel" aria-label="Close">&times;</button>
  <button type="button" class="coc_prev" data-i18n="colToAction.prev" data-i18n-attr="ariaLabel" aria-label="Previous cols">&larr;</button>
  <button type="button" class="coc_next" data-i18n="colToAction.next" data-i18n-attr="ariaLabel" aria-label="Next cols">&rarr;</button>`;
document.body.append(zoom);
// The dialog is added after the page was translated: label its buttons in the current language
const label = async () => {
  const lang = translator.getCurrentLanguage();
  for (const b of zoom.querySelectorAll("button")) b.setAttribute("aria-label", await translator.getTranslationByKey(lang, b.dataset.i18n));
};
let open = 0;
const show = i => {
  open = (i + cards.length) % cards.length;
  const img = cards[open].querySelector("img");
  zoom.querySelector("img").src = img.currentSrc || img.src;
  zoom.querySelector("img").alt = img.alt;
  track.scrollTo({ left: cards[open].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
  setHover(open);
};
cards.forEach((c, i) => c.addEventListener("click", () => { show(i); zoom.showModal(); label(); }));
zoom.querySelector(".coc_prev").addEventListener("click", () => show(open - 1));
zoom.querySelector(".coc_next").addEventListener("click", () => show(open + 1));
zoom.querySelector(".coc_close").addEventListener("click", () => zoom.close());
zoom.addEventListener("click", e => { if (e.target === zoom) zoom.close(); });
zoom.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") show(open - 1);
  if (e.key === "ArrowRight") show(open + 1);
});
zoom.addEventListener("close", () => setHover(-1));
