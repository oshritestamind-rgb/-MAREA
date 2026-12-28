"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const units = {
  a: {
    name: "דירת 3 חדרים",
    rooms: 3,
    inside: 94,
    outside: 18,
    floor: "1–3",
    facing: "מערב וצפון",
    description: "שני חדרי שינה ומרפסת שמתעגלת סביב הסלון. ליד פינת האוכל יש מקום לשולחן עבודה מול הים.",
  },
  b: {
    name: "דירת 4 חדרים",
    rooms: 4,
    inside: 128,
    outside: 26,
    floor: "2–4",
    facing: "מערב ודרום",
    description: "שלושה חדרי שינה באגף נפרד. מהסלון יוצאים למרפסת דרום־מערבית עם מקום לשולחן אוכל גדול.",
  },
  c: {
    name: "פנטהאוז 5 חדרים",
    rooms: 5,
    inside: 188,
    outside: 76,
    floor: "5",
    facing: "מערב, צפון ודרום",
    description: "ארבעה חדרי שינה בקומה העליונה. מרפסת הגג מקיפה את הסלון, עם בריכה פרטית שפונה לים.",
  },
};
const asset = (name) => "assets/" + name;
const photos = [
  ["coast", "הבניין מול הים", "מרפסות האבן והחוף בשעת שקיעה"],
  ["entry", "חצר הכניסה", "עץ זית מול דלתות עץ וספסל אבן"],
  ["salon", "הסלון", "אור אחר הצהריים בסלון הפונה לים"],
  ["night", "אחרי השקיעה", "הסלון בתאורת ערב"],
  ["dusk", "מרפסת הפנטהאוז", "בריכה פרטית על גג הפנטהאוז מול הים"],
];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motionButton = $("#motion-toggle");
const hero = $("#home");
const coverFrame = $(".landscape");
let paused = false;
try {
  paused = localStorage.getItem("marea-motion") === "paused";
} catch {
  // Storage is optional in the portable version.
}
function motionEnabled() {
  return document.documentElement.dataset.motion === "on";
}
function updateMotion() {
  document.documentElement.dataset.motion = paused || reducedMotion.matches ? "off" : "on";
  motionButton.hidden = reducedMotion.matches;
  const label = paused ? "הפעלת התנועה" : "השהיית התנועה";
  motionButton.setAttribute("aria-label", label);
  motionButton.title = label;
}
updateMotion();

const easeOut = "cubic-bezier(.18,.72,.22,1)";
const effects = new Map();
function animateOnce(el, keyframes, duration, delay = 0) {
  if (!motionEnabled() || !el.animate) return;
  effects.get(el)?.cancel();
  const effect = el.animate(keyframes, { duration, delay, easing: easeOut, fill: "backwards" });
  effects.set(el, effect);
  effect.oncancel = effect.onfinish = () => {
    if (effects.get(el) === effect) effects.delete(el);
  };
}
function lift(el, delay = 0, distance = 32) {
  animateOnce(
    el,
    [
      { opacity: 0.08, transform: "translateY(" + distance + "px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    850,
    delay,
  );
}
// Small, transparent reflections. Coordinates follow each shot's horizon and waterline.
// Only the light is drawn here. The photograph and the architecture stay intact.
const reflections = document.createElement("canvas");
reflections.setAttribute("aria-hidden", "true");
const water = reflections.getContext("2d");
const verticalShot = matchMedia("(max-aspect-ratio: 1/1)");
let waveFrame,
  lastWave = 0,
  phase = 0;
function fitSea() {
  const tall = verticalShot.matches;
  reflections.width = tall ? 585 : 1275;
  reflections.height = tall ? 1236 : 717;
  water?.setTransform(1.5, 0, 0, 1.5, 0, 0);
}
function updateSea() {
  cancelAnimationFrame(waveFrame);
  if (
    !water ||
    !motionEnabled() ||
    hero.classList.contains("away") ||
    !reflections.isConnected ||
    document.hidden ||
    document.querySelector("dialog[open]")
  )
    return;
  lastWave = performance.now();
  waveFrame = requestAnimationFrame(swell);
}
function swell(now) {
  waveFrame = requestAnimationFrame(swell);
  if (now - lastWave < 40) return;
  phase += Math.min(0.085, (now - lastWave) / 1000);
  lastWave = now;
  const tall = verticalShot.matches;
  const horizon = tall ? 279 : 372;
  const depth = tall ? 218 : 107;
  water.clearRect(0, horizon - 4, 400, depth + 8);
  water.fillStyle = "#fff0b5";
  // Travelling ripples converge at the horizon. The golden reflection is strongest beside the sun.
  for (let n = 1; n < 460; n++) {
    const d = (n * 0.618034 + phase * 0.022) % 1;
    const x = (n * 47.61) % 149;
    const y = horizon + d * d * depth + Math.sin(n * 0.67 + phase * 1.9) * d;
    const spread = 45 + d * 90;
    if (x > spread || (tall && y < 360 && x > 68)) continue;
    const glint = (0.5 + 0.5 * Math.sin(phase * 3.4 + n * 77.26 + Math.sin(n * 12 + phase * 1.35))) ** 4;
    const strength = (1 - x / spread) ** 2 * glint * Math.min(1, d * 7);
    if (strength < 0.025) continue;
    water.globalAlpha = strength * 0.82;
    water.fillRect(x, y, (1.5 + 6 * glint) * (0.48 + d), 0.42 + 1.02 * d);
  }
  // Fine foam advances along the curving beach and disperses as the next swell arrives.
  water.fillStyle = "#fff6e6";
  for (let band = 0; band < 2; band++) {
    for (let i = 0; i < 255; i++) {
      const u = i / 255;
      const t = (phase * 0.19 + 0.5 * band + 0.026 * Math.sin(u * 13 + phase * 0.52) + 0.025 * u) % 1;
      const x = tall ? 84 + u * 279 : 348 - u * 185;
      const y = tall ? 325 + u * 99 + u * u * 18 : 414 + u * 48 + u * u * 16;
      const crest = Math.sin(Math.PI * t);
      const grain = Math.sin(i * 48.2 + phase * 4) * 0.5 + 0.5;
      const ripple = Math.sin(34 * u + phase * 2) * 0.9 + Math.sin(7 * u + phase) * 1.2 + grain * 1.4;
      water.globalAlpha = crest * crest * (0.13 + 0.51 * grain) * Math.sin(u * Math.PI) ** 0.6;
      water.fillRect(x, y + (t - 0.82) * (tall ? 25 : 18) + ripple, 1.8, 0.5 + grain);
    }
  }
}
fitSea();
verticalShot.addEventListener("change", fitSea);
document.addEventListener("visibilitychange", updateSea);

function frameIn(img) {
  if (!motionEnabled()) return;
  img.classList.add("cinema");
  if (water && !reflections.isConnected && img.closest("picture").querySelector("source")) {
    reflections.className = "cinema";
    img.closest("picture").after(reflections);
  }
  updateSea();
}
frameIn($("#cover"));
animateOnce(
  $("#name .logo"),
  [
    { transform: "translateY(96%) rotate(2deg)", opacity: 0.4 },
    { transform: "none", opacity: 1 },
  ],
  1260,
  45,
);
lift($(".identity p"), 220, 24);
lift($(".primary"), 370, 21);

const header = $("header"),
  menu = $("#menu");
function toggleMenu(open) {
  header.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? "סגירת תפריט" : "פתיחת תפריט");
}
menu.onclick = () => {
  const open = !header.classList.contains("open");
  toggleMenu(open);
  if (open) $("nav a").focus({ preventScroll: true });
};
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
header.onfocusout = (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
};
const links = all("nav a");
function onScroll() {
  header.classList.toggle("solid", window.scrollY > 80);
  let active = links.filter((a) => $(a.hash).getBoundingClientRect().top <= innerHeight * 0.33).pop();
  if (scrollY + innerHeight >= document.body.scrollHeight - 3) active = links.at(-1);
  links.forEach((a) => a.classList.toggle("active", active === a));
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  if (innerWidth > 860) toggleMenu(false);
  onScroll();
});
onScroll();

function swipe(area, fn) {
  let x, y;
  area.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || e.target.closest("button,a")) {
        x = null;
        return;
      }
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  area.addEventListener(
    "touchend",
    (e) => {
      if (x == null) return;
      const dx = e.changedTouches[0].clientX - x,
        dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) fn(dx < 0 ? 1 : -1);
      x = null;
    },
    { passive: true },
  );
}
let slide = 0,
  request = 0;
const sequence = [0, 2, 4];
async function changeSlide(delta) {
  slide = (slide + delta + 3) % 3;
  const token = ++request;
  const [file, title, alt] = photos[sequence[slide]];
  const incoming = new Image();
  const picture = document.createElement("picture");
  if (!slide) {
    const source = document.createElement("source");
    source.media = "(max-aspect-ratio: 1/1)";
    source.srcset = asset("portrait.webp");
    picture.append(source);
  }
  picture.append(incoming);
  incoming.src = asset(file + ".webp");
  incoming.alt = alt;
  try {
    await incoming.decode();
  } catch {
    if (token === request) $("#slide-state").textContent = "לא ניתן לטעון את התמונה";
    return;
  }
  if (token !== request) return;
  const old = $("#cover");
  old.removeAttribute("id");
  old.alt = "";
  incoming.id = "cover";
  reflections.remove();
  coverFrame.append(picture);
  frameIn(incoming);
  animateOnce(
    picture,
    [
      { opacity: 0.08, transform: "translateX(" + (delta > 0 ? 4 : -4) + "%)" },
      { opacity: 1, transform: "none" },
    ],
    980,
  );
  if (motionEnabled()) setTimeout(() => old.parentNode?.remove(), 1050);
  else old.parentNode?.remove();
  lift($("#slide-state"), 0, 9);
  $(".hero").dataset.scene = file;
  $("#slide-state").textContent = title;
  $(".all-photos img").src = asset(photos[sequence[(slide + 1) % 3]][0] + "-thumb.webp");
}
$("#next").onclick = () => changeSlide(1);
$("#prev").onclick = () => changeSlide(-1);
swipe($(".hero"), changeSlide);
const viewer = $("#viewer"),
  panel = $("#panel"),
  content = $("#content");
for (const modal of [viewer, panel]) {
  modal.addEventListener("close", updateSea);
  modal.querySelector(".close").onclick = () => modal.close();
  modal.addEventListener("click", (e) => {
    const b = modal.getBoundingClientRect();
    if (
      e.target === modal &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      modal.close();
  });
}
let current = 0;
function view(index) {
  current = (index + photos.length) % photos.length;
  const [file, title, alt] = photos[current];
  $(".large").src = asset(file + ".webp");
  $(".large").alt = alt;
  animateOnce(
    $(".large"),
    [
      { opacity: 0.45, transform: "scale(.97)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    530,
  );
  $(".caption span").textContent = title + "  ·  " + (current + 1) + " מתוך " + photos.length;
  all("#thumbs button").forEach((b, i) => b.setAttribute("aria-pressed", current === i));
}
all("[data-gallery]").forEach(
  (button) =>
    (button.onclick = () => {
      if (header.classList.contains("open")) {
        toggleMenu(false);
        menu.focus();
      }
      if (!$("#thumbs").children.length)
        photos.forEach(([file, title], i) => {
          const b = document.createElement("button");
          b.innerHTML = '<img alt="' + title + '" src="' + asset(file + "-thumb.webp") + '">';
          b.onclick = () => view(i);
          $("#thumbs").append(b);
        });
      view(button.dataset.gallery ? Number(button.dataset.gallery) : sequence[slide]);
      viewer.showModal();
      updateSea();
    }),
);
$(".previous").onclick = () => view(current - 1);
$(".following").onclick = () => view(current + 1);
viewer.onkeydown = (e) => {
  if (e.key === "ArrowRight") view(current + 1);
  if (e.key === "ArrowLeft") view(current - 1);
};
swipe(viewer, (d) => view(current + d));
function openPanel(title, html, wide = false) {
  panel.classList.toggle("wide", wide);
  $("#panel-title").textContent = title;
  content.innerHTML = html;
  panel.showModal();
  updateSea();
  lift(content, 0, 16);
  panel.scrollTop = 0;
  panel.querySelector(".close").focus({ preventScroll: true });
}
const entries = Object.entries(units);
let selected,
  planVisible = false,
  planShown = false;
const valid = (id) => (Object.hasOwn(units, id) ? id : "a");
const requested = () => new URL(location.href).searchParams.get("unit");
function unitUrl(id) {
  const url = new URL(location.href);
  url.search = "";
  url.searchParams.set("unit", id);
  url.hash = "residences";
  return url;
}

// Trace only local plan geometry. Keep the actual image in place as a faint underdrawing.
let planMotion;
function cancelPlan() {
  planMotion?.abort();
  planMotion = null;
}
async function drawPlan(img) {
  cancelPlan();
  if (!motionEnabled() || !img?.naturalWidth || !img.animate) return;
  const run = (planMotion = new AbortController());
  const src = img.currentSrc || img.src;
  try {
    const file = ["a", "b", "c"]
      .map((id) => asset("plan-" + id + ".svg"))
      .find((url) => new URL(url, document.baseURI).href === src);
    if (!file) return;
    const response = await fetch(file, { signal: run.signal, cache: "force-cache" });
    if (!response.ok) return;
    const data = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
    if (run.signal.aborted || src !== img.src || !motionEnabled() || data.localName !== "svg") return;
    const svg = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
    const layer = svg("svg");
    layer.setAttribute("viewBox", data.getAttribute("viewBox"));
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText =
      "position:absolute;inset:0;padding:inherit;width:100%;height:100%;pointer-events:none;fill:none;stroke:#244a46";
    const groups = [5, 3.8, 1.9].map((weight) => {
      const g = svg("g");
      g.setAttribute("stroke-width", weight);
      g.setAttribute("stroke-dasharray", "1 1");
      layer.append(g);
      return g;
    });
    // Normalize lengths for the outline, internal walls, then fittings. No imported markup or IDs.
    const terrace = data.querySelector("svg > path");
    for (const shape of data.querySelectorAll("path, rect, ellipse")) {
      if (shape.closest("defs") || shape.getAttribute("stroke") === "none") continue;
      const line = svg(shape.localName);
      for (const attr of ["d", "x", "y", "width", "height", "rx", "ry", "cx", "cy"]) {
        if (shape.hasAttribute(attr)) line.setAttribute(attr, shape.getAttribute(attr));
      }
      let transform = "";
      for (let node = shape; node !== data; node = node.parentElement) {
        if (node.hasAttribute("transform")) transform = node.getAttribute("transform") + " " + transform;
      }
      if (transform) line.setAttribute("transform", transform);
      line.setAttribute("pathLength", "1");
      const weight = Number(shape.getAttribute("stroke-width"));
      const group = weight >= 16 || shape === terrace ? 0 : weight >= 12 ? 1 : 2;
      groups[group].append(line);
    }
    if (!groups[0].childElementCount) return;
    const animations = [];
    run.signal.addEventListener(
      "abort",
      () => {
        layer.remove();
        animations.forEach((a) => a.cancel());
      },
      { once: true },
    );
    img.after(layer);
    groups.forEach((group, i) =>
      animations.push(
        group.animate(
          { strokeDashoffset: ["1", "0"] },
          {
            duration: [815, 660, 510][i],
            delay: [0, 225, 485][i],
            easing: "cubic-bezier(.31,.05,.15,1)",
            fill: "both",
          },
        ),
      ),
    );
    animations.push(
      layer.animate([{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], {
        duration: 1270,
        fill: "forwards",
      }),
    );
    const color = img.animate([{ opacity: 0.09 }, { opacity: 0.16, offset: 0.54 }, { opacity: 1 }], 1270);
    animations.push(color);
    await color.finished;
  } catch {
    // An interrupted or unavailable trace always leaves the static plan intact.
  } finally {
    if (planMotion === run) cancelPlan();
  }
}

function select(id, sync = true) {
  if (selected === valid(id)) return;
  cancelPlan();
  planShown = false;
  selected = valid(id);
  const unit = units[selected];
  all("[data-type]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.type === selected));
  $("#plan").src = asset("plan-" + selected + ".svg");
  $("#plan").alt = "תכנית " + unit.name;
  $("#unit-info").innerHTML =
    "<h3>" +
    unit.name +
    "</h3><p>" +
    unit.description +
    "</p><dl>" +
    [
      ["שטח פנים", unit.inside + " מ״ר"],
      ["מרפסת", unit.outside + " מ״ר"],
      ["קומה", '<bdi dir="ltr">' + unit.floor + "</bdi>"],
      ["כיווני אוויר", unit.facing],
    ]
      .map(([key, value]) => "<div><dt>" + key + "</dt><dd>" + value + "</dd></div>")
      .join("") +
    "</dl>";
  if (sync) lift($("#unit-info"), 0, 16);
  $("#share-result").replaceChildren();
  if (sync && /^https?:$/.test(location.protocol)) history.replaceState(null, "", unitUrl(selected));
}
select(requested(), false);
window.addEventListener("popstate", () => select(requested(), false));
all("[data-type]").forEach((b) => (b.onclick = () => select(b.dataset.type)));
$("#zoom").onclick = () => {
  const unit = units[selected];
  openPanel(
    unit.name,
    '<div class="zoom-body"><img class="expanded" src="' +
      $("#plan").getAttribute("src") +
      '" alt="תכנית ' +
      unit.name +
      '"></div><button id="magnify" class="text-button">הגדלה נוספת +</button><small>מערב משמאל · ' +
      unit.inside +
      " מ״ר פנים · " +
      unit.outside +
      " מ״ר מרפסת · להמחשה בלבד, ללא קנה מידה</small>",
    true,
  );
  $("#magnify").onclick = (e) => {
    e.target.textContent = $(".zoom-body").classList.toggle("big") ? "חזרה לתכנית המלאה −" : "הגדלה נוספת +";
  };
};
$("#compare").onclick = () => {
  const rows = [
    ["חדרים", "rooms"],
    ["פנים במ״ר", "inside"],
    ["מרפסת במ״ר", "outside"],
    ["קומה", "floor"],
    ["כיוונים", "facing"],
  ];
  const cells = (fn) =>
    entries
      .map(([id, u]) => '<td class="' + (id === selected ? "chosen" : "") + '">' + fn(id, u) + "</td>")
      .join("");
  openPanel(
    "השוואת דירות",
    '<table><thead><tr><th scope="col">טיפוס</th>' +
      entries
        .map(([id, u]) => '<th scope="col">' + (id === "c" ? "פנטהאוז" : u.rooms + " חדרים") + "</th>")
        .join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          ([label, key]) =>
            '<tr><th scope="row">' +
            label +
            "</th>" +
            cells((id, u) => "<bdi>" + u[key] + "</bdi>") +
            "</tr>",
        )
        .join("") +
      '<tr><th scope="row">תכנית</th>' +
      cells(
        (id, u) => '<button aria-label="לבחירה · ' + u.name + '" data-pick="' + id + '">לבחירה</button>',
      ) +
      "</tr></tbody></table><small>נתוני הדירות להמחשה בלבד.</small>",
    true,
  );
  all("[data-pick]").forEach(
    (b) =>
      (b.onclick = () => {
        select(b.dataset.pick);
        panel.close();
        $('[data-type="' + selected + '"]').focus({ preventScroll: true });
        $(".selector").scrollIntoView();
      }),
  );
};
$("#share-unit").onclick = async () => {
  const box = $("#share-result"),
    link = unitUrl(selected).href;
  const title = "MAREA · " + units[selected].name;
  if (location.protocol === "file:" || location.protocol === "blob:") {
    box.textContent = "שיתוף בקישור זמין בגרסת האינטרנט.";
    return;
  }
  try {
    if (navigator.share) {
      await navigator.share({ title, url: link });
      return;
    }
    await navigator.clipboard.writeText(link);
    box.textContent = "הקישור לדירה הועתק";
  } catch (e) {
    if (e.name === "AbortError") return;
    box.innerHTML = '<label>קישור להעתקה<input type="text" dir="ltr" readonly></label>';
    const field = box.querySelector("input");
    field.value = link;
    field.select();
  }
};
const draft =
  "mailto:Oshri.testamind@gmail.com?subject=" +
  encodeURIComponent("אתר לפרויקט נדל״ן בעקבות MAREA") +
  "&body=" +
  encodeURIComponent(
    "שלום אושרי,\nראיתי את MAREA ואשמח לשוחח על אתר לפרויקט שלנו.\nשם הפרויקט והמיקום: \nשלב השיווק: \nהכי נוח לחזור אליי ב: ",
  );
$("#email").href = draft;
const studioLink =
  '<a class="deep cta" href="' +
  draft +
  '">פתיחת טיוטת מייל לאושרי <svg aria-hidden="true"><use href="#out"/></svg></a><a class="mail" dir="ltr" href="mailto:Oshri.testamind@gmail.com">Oshri.testamind@gmail.com</a>';
function contact() {
  openPanel(
    "נדבר על הפרויקט שלכם?",
    '<p class="sheet-copy">MAREA הוא פרויקט דמיוני. אם אתם יזמים שרוצים אתר כזה, כתבו לי מה אתם בונים ואיפה.</p>' +
      studioLink +
      '<button class="text-button" id="demo">להתנסות בפנייה על דירה ←</button>',
  );
  $("#demo").onclick = buyer;
}
function buyer() {
  const unit = units[selected];
  openPanel(
    "בירור על דירה",
    '<p class="sheet-copy">זהו טופס הדגמה. אפשר לנסות עם פרטים לדוגמה. דבר לא יישלח או יישמר.</p><div class="picked">' +
      unit.name +
      " · " +
      unit.inside +
      " מ״ר + " +
      unit.outside +
      " מ״ר מרפסת</div>" +
      '<form autocomplete="off"><label for="person">שם</label><input id="person" required pattern=".*\\S.*" maxlength="60" placeholder="שם לדוגמה"><label for="address">דוא״ל לחזרה</label><input type="email" dir="ltr" id="address" required placeholder="name@example.com"><button class="deep cta">לתצוגה מקדימה של הפנייה</button></form><button id="real" class="text-button">יזמים? ליצירת קשר עם אושרי ←</button>',
  );
  $("#real").onclick = contact;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const person = $("#person").value.trim(),
      address = $("#address").value;
    openPanel(
      "כך תיראה הפנייה",
      '<p class="picked" id="summary"></p><small>הדגמה בלבד. לא נשלחה פנייה ולא נשמרו פרטים.</small><p class="sheet-copy">רוצים מסלול כזה באתר שלכם?</p>' +
        studioLink,
    );
    $("#summary").textContent =
      "שלום, כאן " +
      person +
      ". אשמח לשמוע על " +
      unit.name +
      " בפרויקט MAREA, " +
      unit.inside +
      " מ״ר עם מרפסת של " +
      unit.outside +
      " מ״ר. אפשר לחזור אליי בכתובת " +
      address;
  };
}
panel.onclose = () => content.replaceChildren();
all("[data-contact]").forEach((b) => (b.onclick = b.dataset.contact ? buyer : contact));
const time = $("#time");
$("#evening").addEventListener("error", () => {
  $(".dimmer").hidden = true;
  $(".dimmer").style.display = "none";
  $(".light-copy p").textContent = "הדמיית הערב אינה זמינה כרגע.";
});
time.oninput = () => {
  const value = Number(time.value);
  $("#evening").style.opacity = value / 100;
  time.setAttribute(
    "aria-valuetext",
    value < 5 ? "אחר הצהריים" : value > 95 ? "לילה" : "דמדומים, " + value + " אחוזים לכיוון הלילה",
  );
};
// Interactions always take priority over the first sunset.
let lightFrame,
  lightTouched = false,
  lightVisible = false,
  sunsetStarted = false;
function stopLight() {
  cancelAnimationFrame(lightFrame);
  lightFrame = 0;
}
function adjustLight(target, duration) {
  stopLight();
  const from = Number(time.value);
  const start = performance.now();
  function step(now) {
    const t = motionEnabled() ? Math.min(1, Math.max(0, now - start) / duration) : 1;
    const progress = t * t * (3 - 2 * t);
    time.value = Math.round(from + (target - from) * progress);
    time.oninput();
    if (t < 1) lightFrame = requestAnimationFrame(step);
    else lightFrame = 0;
  }
  step(start);
}
function interruptLight() {
  lightTouched = true;
  stopLight();
}
for (const event of ["pointerdown", "focusin", "keydown", "input"]) {
  $(".dimmer").addEventListener(event, interruptLight);
}
all("[data-time]").forEach(
  (b) =>
    (b.onclick = () => {
      interruptLight();
      adjustLight(Number(b.dataset.time), 920);
    }),
);
async function sunset() {
  if (sunsetStarted || lightTouched || !motionEnabled()) return;
  try {
    await Promise.all(all("#light > img").map((img) => img.decode()));
  } catch {
    return;
  }
  if (sunsetStarted || !lightVisible || lightTouched || !motionEnabled()) return;
  sunsetStarted = true;
  adjustLight(100, 3680);
}

function revealPlan() {
  const plan = $("#plan");
  if (!planVisible || !plan.complete || !plan.naturalWidth || planShown) return;
  planShown = true;
  drawPlan(plan);
}
$("#plan").addEventListener("load", revealPlan);
const courtyard = $(".courtyard");
const light = $("#light");
const entrance = $(".courtyard img");
const intro = $(".identity");
let scrollFrame = 0;
// The offset follows the actual scroll position. Native scrolling stays in charge.
function setDepth() {
  scrollFrame = 0;
  if (!motionEnabled()) return;
  const end = hero.offsetHeight;
  const rect = courtyard.getBoundingClientRect();
  const room = light.getBoundingClientRect();
  const progress = (box) => Math.min(1, Math.max(0, (innerHeight - box.top) / (innerHeight + box.height)));
  const y = Math.min(end, Math.max(0, scrollY));
  coverFrame.style.transform = "translate3d(0," + y * 0.19 + "px,0)";
  intro.style.translate = "0 " + y * 0.072 + "px";
  entrance.style.translate = "0 " + (progress(rect) - 0.5) * 13 + "%";
  light.style.setProperty("--room-scale", 1.086 - 0.083 * progress(room));
}
function requestDepth() {
  if (motionEnabled() && !scrollFrame) scrollFrame = requestAnimationFrame(setDepth);
}
addEventListener("scroll", requestDepth, { passive: true });
addEventListener("resize", requestDepth);
requestDepth();

if ("IntersectionObserver" in window) {
  const reveals = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        reveals.unobserve(target);
        if (boundingClientRect.bottom <= 0) continue;
        if (target === courtyard) {
          animateOnce(
            courtyard,
            [{ clipPath: "inset(13% 9% 13% 9%)" }, { clipPath: "inset(0% 0% 0% 0%)" }],
            1350,
          );
          animateOnce(entrance, [{ scale: "1.27" }, { scale: "1.14" }], 1750);
        } else if (target.matches(".story, .light-copy, .pitch")) {
          [...target.children].forEach((child, i) => lift(child, i * 115, i ? 24 : 45));
        } else lift(target);
      }
    },
    { rootMargin: "0px 0px -6% 0px" },
  );
  all(".story,.courtyard,.choose,.light-copy,.end h2,.pitch").forEach((el) => reveals.observe(el));

  const scenes = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect, intersectionRect } of entries) {
        // Allow for short landscape viewports and tall objects.
        const fraction = intersectionRect.height / Math.min(innerHeight, boundingClientRect.height);
        if (target === hero) {
          hero.classList.toggle("away", !isIntersecting);
          updateSea();
        } else if (target === light) {
          lightVisible = isIntersecting && fraction >= 0.44;
          if (lightVisible) sunset();
          if (!isIntersecting) stopLight();
        } else {
          planVisible = isIntersecting && fraction >= 0.18;
          if (planVisible) revealPlan();
          if (!isIntersecting) cancelPlan();
        }
      }
    },
    { threshold: [0, 0.05, 0.1, 0.18, 0.25, 0.33, 0.4, 0.45, 0.6, 1] },
  );
  [hero, light, $("#plan")].forEach((el) => scenes.observe(el));
}
function applyMotion() {
  updateMotion();
  updateSea();
  if (motionEnabled()) {
    frameIn($("#cover"));
    requestDepth();
    if (lightVisible) sunset();
  } else {
    stopLight();
    cancelPlan();
    effects.forEach((effect) => effect.cancel());
    coverFrame.style.removeProperty("transform");
    intro.style.removeProperty("translate");
    entrance.style.removeProperty("translate");
    light.style.removeProperty("--room-scale");
  }
}
motionButton.onclick = () => {
  paused = !paused;
  try {
    localStorage.setItem("marea-motion", paused ? "paused" : "playing");
  } catch {}
  applyMotion();
};
reducedMotion.addEventListener("change", applyMotion);
