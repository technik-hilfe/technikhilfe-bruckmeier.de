// Erst die Jahreszeit wählen, dann für Zettel und Drucker dieselbe Bilddatei laden.
const paper = document.querySelector(".illustrated");
const park = paper.querySelector("img") || new Image(800, 490);
const printedPark = document.querySelector(".printed-park");
const photo = document.querySelector(".photo-save");
const seasons = ["winter", "fruehling", "sommer", "herbst"];

function setParkImage(src) {
  park.src = src;
  printedPark.setAttribute("href", park.src);
}

function showSeason(season) {
  // Bei einem fehlenden Einzelbild einmal auf die gemeinsame Zeichnung zurückgreifen.
  park.onerror = () => {
    park.onerror = null;
    setParkImage(`assets/kurpark.svg#${season}`);
  };
  setParkImage(`assets/kurpark-${season}.svg?v=4`);
  photo.href = `assets/technikhilfe-${season}.jpg`;
}

function showCurrentSeason() {
  // Wechsel zum 1. März, Juni, September und Dezember nach Ortszeit.
  const quarter = Math.floor((new Date().getMonth() + 1) % 12 / 3);
  showSeason(seasons[quarter]);
}

park.alt = "";
showCurrentSeason();
paper.append(park);
window.addEventListener("pageshow", event => {
  if (event.persisted) showCurrentSeason();
});

const header = document.querySelector(".site-header");
const nav = header.querySelector("nav");
const menu = header.querySelector(".menu");
const sections = Array.from(nav.querySelectorAll("a"), link => ({
  link,
  section: document.querySelector(link.hash)
}));

function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
  nav.classList.toggle("open", open);
}

header.classList.add("enhanced");
menu.hidden = false;
menu.addEventListener("click", () => {
  const open = !nav.classList.contains("open");
  toggleMenu(open);
  if (open) nav.querySelector("a").focus({ preventScroll: true });
});
document.addEventListener("click", event => {
  if (nav.classList.contains("open") && !menu.contains(event.target)) toggleMenu(false);
});
header.addEventListener("focusout", event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia("(max-width: 980px)").addEventListener("change", () => toggleMenu(false));

let active;
function highlightSection() {
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const threshold = header.offsetHeight + 80;
  let current;
  for (const item of sections) {
    if (item.section.getBoundingClientRect().top <= threshold) current = item;
  }
  if (atBottom) current = sections.at(-1);
  if (active === current) return;
  active?.link.removeAttribute("aria-current");
  current?.link.setAttribute("aria-current", "location");
  active = current;
}

const portrait = document.querySelector(".portrait");
let travel = 0;
function updateScroll() {
  highlightSection();
  header.classList.toggle("scrolled", window.scrollY > 6);
  const progress = Math.min(1, Math.max(0, window.scrollY / 480));
  if (progress === travel) return;
  travel = progress;
  portrait.style.setProperty("--travel", travel);
}
updateScroll();
window.addEventListener("scroll", updateScroll, { passive: true });
window.addEventListener("resize", updateScroll);

// Auf iPhone und iPad landet ein normaler Download in „Dateien“ statt in „Fotos“.
const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const preview = document.querySelector(".photo-preview");
if (appleTouch && preview.showModal) {
  const image = new Image(1820, 1600);
  image.alt = "Technikhilfe Bruckmeier – Moritz und Elias, 0170 669 17 39";
  photo.addEventListener("click", async event => {
    event.preventDefault();
    const url = photo.href;
    if (navigator.share && navigator.canShare) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          const file = new File([await response.blob()], "Technikhilfe-Bruckmeier.jpg", { type: "image/jpeg" });
          const data = { files: [file] };
          if (navigator.canShare(data)) {
            await navigator.share(data);
            return;
          }
        }
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    // Auch ohne Teilen-Menü (z. B. in der lokalen HTTP-Vorschau) per langem Druck sichern.
    image.src = url;
    preview.prepend(image);
    preview.showModal();
  });
}

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // Gleichmäßiges Schreibtempo auch bei unterschiedlich langen Stiftstrichen.
  let delay = 160;
  for (const stroke of document.querySelectorAll(".signatures path")) {
    const length = Math.ceil(stroke.getTotalLength());
    const duration = Math.max(45, length * 2.2);
    stroke.style.setProperty("--length", length);
    stroke.style.animationDuration = duration + "ms";
    stroke.style.animationDelay = delay + "ms";
    delay += duration + 12;
  }

  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace("waiting", "play");
      reveal.unobserve(entry.target);
    }
  }, { threshold: .22 });
  for (const element of document.querySelectorAll(".signatures, .paper")) {
    element.classList.add("waiting");
    reveal.observe(element);
  }
}

const contact = document.querySelector("#topic-contact");
const topics = document.querySelectorAll(".topic");
topics.forEach(topic => {
  const summary = topic.querySelector("summary");
  const links = contact.content.cloneNode(true);
  const title = summary.querySelector("span").textContent;
  const message = links.querySelector(".secondary");
  message.href += "?text=" + encodeURIComponent(`Hallo Moritz und Elias, ich brauche Hilfe zum Thema „${title}“. `);
  topic.querySelector(".topic-info").append(links);

  // Erst bei einer bewussten Mausbewegung, nicht beim Vorbeiscrollen oder Wischen.
  let hover;
  summary.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || event.buttons || hover) return;
    hover = setTimeout(() => summary.classList.add("previewing"), 140);
  });
  summary.addEventListener("pointerleave", () => {
    clearTimeout(hover);
    hover = undefined;
    summary.classList.remove("previewing");
  });

  topic.addEventListener("toggle", () => {
    if (!topic.open) return;
    // Auch in Browsern ohne Gruppierung per <details name> nur ein Thema anzeigen.
    for (const other of topics) {
      if (other !== topic) other.open = false;
    }
    // Die Kachel im Blick behalten und nur so weit scrollen, wie für die Details nötig.
    const box = topic.getBoundingClientRect();
    if (box.top < header.offsetHeight || box.bottom > window.innerHeight) {
      const fits = box.height <= window.innerHeight - header.offsetHeight;
      topic.scrollIntoView({ block: fits ? "nearest" : "start" });
    }
  });
});
