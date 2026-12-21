// Shared by every page: translations, menu and language choice.
import Translator from "./translator.js?v2.0";

const LANGUAGES = ["de", "en", "fr", "it", "nl"];

export const translator = new Translator({
  persist: true, // remember the chosen language on the next page
  languages: LANGUAGES,
  defaultLanguage: "en",
  detectLanguage: true,
  filesLocation: "/i18n"
});

const langSelect = document.getElementById("langSelect");
// The thank-you page opens in the language used on the form (?lang=nl)
const requested = new URLSearchParams(location.search).get("lang");
const startLanguage = LANGUAGES.includes(requested) ? requested : translator.getCurrentLanguage();
translator.load(startLanguage);

if (langSelect) {
  langSelect.value = startLanguage;
  langSelect.addEventListener("change", () => translator.load(langSelect.value));
}

// Menu on small screens
const menuButton = document.getElementById("menuButton");
const navLinks = document.getElementById("navLinks");
const eventsMenu = document.querySelector(".nav_events");
function setMenu(open) {
  navLinks.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", open);
}
if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
  navLinks.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });
}
document.addEventListener("click", event => {
  if (eventsMenu && !eventsMenu.contains(event.target)) eventsMenu.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (eventsMenu) eventsMenu.open = false;
  if (menuButton && navLinks) setMenu(false);
});

// Lift a postcard out of its envelope while hovering over its stage (route page)
export function refreshPostcardHoverEffects() {
  document.querySelectorAll("[data-postcard-day]").forEach(stat => {
    const card = document.getElementById(`pc${stat.getAttribute("data-postcard-day")}`);
    if (!card) return;
    stat.addEventListener("mouseenter", () => card.classList.add("hover_animate"));
    stat.addEventListener("mouseleave", () => card.classList.remove("hover_animate"));
  });
}
