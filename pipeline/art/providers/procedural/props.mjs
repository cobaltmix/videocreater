// Props and badge icons from Twemoji (graphics CC BY 4.0, https://github.com/jdecked/twemoji),
// plus our own drawings in the same 36x36 unit style (CUSTOM).
// Props get the house thick black outline (a dilated silhouette), so they match Nib.
// Icons (inside chapter badges) are used as-is, like the reference's full-colour badge icons.
//
// Props v2 (docs/asset-spec.md §3): every prop has two variants, a and b, usually a story state pair
// (full / empty, closed / open, off / on, whole / bitten). Library ids: prop/<name> and prop/<name>__b.
import fs from "node:fs";
import path from "node:path";

// name -> { a, b, tags, icon? }. a/b: an emoji (Twemoji) or "custom:<key>" (CUSTOM below).
// icon: optional emoji for the badge icon when variant a is not a good badge (default: variant a).
const P = (a, b, tags, icon) => (icon ? { a, b, tags, icon } : { a, b, tags });
export const CATALOG = {
  // ---- sleep & time
  alarm: P("⏰", "custom:alarm_ringing", ["sleep", "time"]),
  clock: P("🕒", "🕰️", ["time"]),
  hourglass: P("⏳", "⌛", ["time"]),
  calendar: P("custom:calendar", "custom:calendar_marked", ["time"]),
  bed: P("🛏️", "🛌", ["sleep", "home"]),
  pillow: P("custom:pillow", "custom:pillow_fight", ["sleep", "home"]),
  eye_mask: P("custom:eye_mask", "custom:eye_mask_pink", ["sleep"]),
  moon: P("🌙", "🌕", ["sleep", "sky"]),
  sun: P("☀️", "🌤️", ["sky", "weather"]),
  zzz: P("custom:sleep_cloud", "custom:dream_sheep", ["sleep"]),
  owl: P("🦉", "custom:owl_asleep", ["animal", "sleep"]),
  candle: P("🕯️", "custom:candle_out", ["home", "light"]),
  teddy_bear: P("🧸", "custom:teddy_heart", ["sleep", "toy"]),

  // ---- drinks
  coffee: P("☕", "custom:coffee_togo", ["drink", "caffeine"]),
  mug: P("custom:mug", "custom:mug_spilled", ["drink", "caffeine"]),
  tea: P("🍵", "custom:tea_bag_cup", ["drink", "caffeine"]),
  teapot: P("🫖", "custom:teapot_pouring", ["drink"]),
  energy_drink: P("custom:energy_can", "custom:energy_can_crushed", ["drink", "caffeine"]),
  soda: P("custom:cola_glass", "custom:soda_can_crushed", ["drink"]),
  cup: P("🥤", "🧋", ["drink"]),
  beer: P("🍺", "🍻", ["drink", "alcohol"]),
  wine: P("🍷", "custom:wine_glass_empty", ["drink", "alcohol"]),
  water_glass: P("custom:water_glass_full", "custom:water_glass_empty", ["drink", "water"]),
  water: P("💧", "💦", ["water"]),
  milk: P("🥛", "custom:milk_carton", ["drink", "food"]),
  ice: P("🧊", "custom:ice_melting", ["water", "cold"]),
  bean: P("custom:bean", "custom:beans", ["food", "caffeine"]),

  // ---- food
  pizza: P("custom:pizza_whole", "🍕", ["food"]),
  burger: P("🍔", "custom:burger_bitten", ["food"]),
  apple: P("🍎", "custom:apple_bitten", ["food", "fruit"]),
  sandwich: P("🥪", "custom:sandwich_bitten", ["food"]),
  ice_cream: P("🍦", "🍨", ["food", "sweet"]),
  cookie: P("🍪", "custom:cookie_bitten", ["food", "sweet"]),
  donut: P("🍩", "custom:donut_bitten", ["food", "sweet"]),
  croissant: P("🥐", "custom:croissant_bitten", ["food"]),
  egg: P("🥚", "🍳", ["food"]),
  sugar: P("🍬", "custom:sugar_cube", ["food", "sweet"]),
  lemon: P("🍋", "custom:lemon_slice", ["food", "fruit"]),
  honey: P("🍯", "custom:honey_bee", ["food", "sweet"]),
  leaf: P("🍃", "🍂", ["nature"]),
  herb: P("🌿", "🌱", ["nature", "food"]),

  // ---- body & health
  brain: P("🧠", "custom:brain_zap", ["body", "mind"]),
  heart: P("❤️", "💔", ["body", "emotion"]),
  lungs: P("🫁", "custom:lungs_grey", ["body", "health"]),
  bone: P("🦴", "custom:bone_broken", ["body", "health"]),
  tooth: P("🦷", "custom:tooth_cavity", ["body", "health"]),
  eye: P("👁️", "custom:eye_closed", ["body"]),
  dna: P("🧬", "custom:dna_broken", ["body", "science"]),
  pill: P("💊", "custom:pill_bottle", ["health"]),
  syringe: P("💉", "custom:syringe_drop", ["health"]),
  thermometer: P("🌡️", "custom:thermometer_fire", ["health", "weather"]),
  stethoscope: P("🩺", "custom:stethoscope_heart", ["health"]),
  bandage: P("🩹", "custom:bandage_cross", ["health"]),
  skull: P("💀", "☠️", ["body", "danger"]),
  toothbrush: P("🪥", "custom:toothbrush_paste", ["body", "home", "morning"]),
  dumbbell: P("custom:dumbbell", "custom:kettlebell", ["body", "exercise"]),

  // ---- body parts for "useless body part" (added 2026-12-08, storyboard review A-r1)
  mouse: P("🐭", "🐁", ["animal", "science"]),
  ear: P("👂", "custom:ear_waves", ["body", "sound"]),
  hand: P("✋", "custom:hand_tendon", ["body"]),
  skin: P("custom:skin_smooth", "custom:skin_bumpy", ["body"], "🥶"),
  microbe: P("🦠", "custom:microbe_happy", ["body", "science"]),
  shield: P("🛡️", "custom:shield_check", ["body", "safety"]),
  appendix: P("custom:appendix", "custom:appendix_inflamed", ["body", "health"]),
  // ---- tech & things to hold
  phone: P("📱", "custom:phone_notification", ["tech"]),
  laptop: P("💻", "custom:laptop_chart", ["tech", "work"]),
  battery: P("🔋", "🪫", ["tech", "energy"]),
  lightbulb: P("💡", "custom:lightbulb_off", ["tech", "idea", "light"]),
  headphones: P("custom:headphones", "🎧", ["tech", "music"]),
  game_controller: P("🎮", "🕹️", ["tech", "toy"]),
  megaphone: P("📢", "custom:megaphone_loud", ["tool", "sound"]),
  magnifier: P("🔍", "custom:magnifier_eye", ["tool", "science"]),
  magnet: P("🧲", "custom:magnet_clip", ["tool", "science"]),
  key: P("🔑", "🗝️", ["tool", "home"]),
  lock: P("🔒", "🔓", ["tool", "home"]),
  glasses: P("👓", "🕶️", ["body", "wear"]),
  backpack: P("🎒", "custom:backpack_books", ["school", "wear"]),
  book: P("📕", "📖", ["school", "read"]),
  newspaper: P("📰", "🗞️", ["read"]),
  scroll: P("📜", "📃", ["read"]),
  umbrella: P("☂️", "🌂", ["weather", "wear"]),
  gift: P("🎁", "custom:gift_open", ["celebration"]),
  trophy: P("🏆", "🏅", ["celebration", "win"]),
  crown: P("👑", "custom:crown_fallen", ["win"]),
  money: P("custom:banknote", "custom:money_stack", ["money"]),
  plant: P("🪴", "custom:plant_wilted", ["nature", "home"]),
  rocket: P("🚀", "custom:rocket_launch", ["space", "tech"]),
  bomb: P("💣", "💥", ["danger"]),
  gear: P("⚙️", "custom:gears", ["tool", "tech"]),
  microscope: P("🔬", "custom:microscope_germ", ["science"]),
  map: P("🗺️", "🧭", ["travel"]),
  flag: P("🚩", "🏁", ["travel", "win"]),
  globe: P("🌍", "custom:desk_globe", ["travel", "science"]),

  // ---- weather & nature
  cloud: P("☁️", "custom:cloud_rainbow", ["weather", "sky"]),
  rain: P("🌧️", "☔", ["weather"]),
  snowflake: P("❄️", "🌨️", ["weather", "cold"]),
  lightning: P("⚡", "🌩️", ["weather", "energy"]),
  fire: P("🔥", "custom:campfire", ["danger", "heat"]),
  tree: P("🌳", "🌲", ["nature"]),
  mountain: P("⛰️", "🏔️", ["nature", "travel"]),
  wave: P("🌊", "custom:calm_water", ["nature", "water"]),

  // ---- symbols (also used as badge icons)
  sparkles: P("✨", "💫", ["symbol"]),
  star: P("⭐", "🌟", ["symbol"]),
  warning: P("⚠️", "🚨", ["symbol", "danger"]),
  check: P("✅", "✔️", ["symbol"]),
  cross: P("❌", "custom:paper_crossed", ["symbol"]),
  question: P("❓", "custom:questions", ["symbol"]),
  chart_up: P("📈", "custom:bars_up", ["symbol", "money"]),
  chart_down: P("📉", "custom:bars_down", ["symbol", "money"]),

  // ---- animals
  cat: P("🐈", "🐈‍⬛", ["animal"]),
  dog: P("🐕", "🐩", ["animal"]),
  bird: P("🐦", "🕊️", ["animal"]),
  fish: P("🐟", "🐠", ["animal"]),
  bee: P("🐝", "custom:bee_flower", ["animal", "nature"]),
  cow: P("🐄", "🐮", ["animal"]),

  // ---- places & vehicles
  car: P("🚗", "🚘", ["vehicle"]),
  truck: P("🚚", "custom:truck_loaded", ["vehicle"]),
  ship: P("🚢", "⛵", ["vehicle", "travel"]),
  plane: P("✈️", "🛫", ["vehicle", "travel"]),
  house: P("🏠", "🏚️", ["place", "home"]),
  factory: P("🏭", "custom:factory_smoke", ["place"]),
  store: P("🏬", "🛒", ["place", "money"]),
  hospital: P("🏥", "🚑", ["place", "health"]),
};

const INK = "#141414";
// Feather for the pillow fight / small motifs, reused below.
const feather = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0,-4 C2.6,-2 2.6,2 0,4 C-2.6,2 -2.6,-2 0,-4Z" fill="#FFFFFF"/><path d="M0,-3.6 L0,4.8" stroke="#99AAB5" stroke-width=".6" stroke-linecap="round"/></g>`;
const bill = (dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy})"><rect x="2" y="9" width="32" height="18" rx="2" fill="#77B255"/><rect x="4.6" y="11.6" width="26.8" height="12.8" rx="1" fill="#A6D388"/>` +
  `<circle cx="18" cy="18" r="5.2" fill="#77B255"/><circle cx="18" cy="18" r="3" fill="#5C913B"/><circle cx="8.4" cy="15" r="1.6" fill="#77B255"/><circle cx="27.6" cy="21" r="1.6" fill="#77B255"/></g>`;
const glass = "#DCEEF6", glassHi = "#FFFFFF";
const can = (body, band) =>
  `<rect x="10" y="5" width="16" height="27" rx="2.5" fill="${body}"/>` +
  `<rect x="10.6" y="3" width="14.8" height="3.4" rx="1.6" fill="#AAB8C2"/><rect x="10.6" y="30.6" width="14.8" height="3.4" rx="1.6" fill="#AAB8C2"/>` +
  `<rect x="12" y="8" width="2" height="20" rx="1" fill="#FFFFFF" opacity=".35"/>` + band;
const bolt = (fill) => `<path d="M20.5,9 L14,19.5 L18,19.5 L15.5,28 L22.5,16.5 L18.5,16.5 Z" fill="${fill}"/>`;
const crushed = (body, mark) =>
  `<g transform="rotate(-62 18 20)">` +
  `<path d="M11,9 L25,9 L23.5,13 L26.5,16 L22.5,19 L26,22.5 L23,25.5 L25,29 L11,29 L13,25.5 L10,22.5 L13.5,19 L9.5,16 L12.5,13 Z" fill="${body}"/>` +
  `<path d="M12.5,13 L23.5,13 L22.5,19 L13.5,19 Z" fill="#000" opacity=".12"/><path d="M13,25.5 L23,25.5 L22.5,19 L13.5,19 Z" fill="#000" opacity=".06"/>` +
  `<rect x="11" y="6.6" width="14" height="3.2" rx="1.5" fill="#AAB8C2"/><rect x="11" y="28.4" width="14" height="3.2" rx="1.5" fill="#AAB8C2"/>${mark}</g>`;
// Calendar base page: binder rings, red header, a 4x3 grid of day squares (no digits).
const calCells = () => {
  let s = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += `<rect x="${7 + c * 5.8}" y="${16.5 + r * 5.2}" width="4.2" height="3.8" rx=".8" fill="#CCD6DD"/>`;
  return s;
};
const calendar = (extra = "") =>
  `<rect x="4" y="6" width="28" height="28" rx="3" fill="#FFFFFF"/><path d="M4,13 L4,9 Q4,6 7,6 L29,6 Q32,6 32,9 L32,13 Z" fill="#DD2E44"/>` +
  `<rect x="10" y="2.5" width="3" height="7" rx="1.5" fill="#66757F"/><rect x="23" y="2.5" width="3" height="7" rx="1.5" fill="#66757F"/>` +
  calCells() + extra;
const xMark = (x, y) => `<path d="M${x + 0.6},${y + 0.4} L${x + 3.6},${y + 3.4} M${x + 3.6},${y + 0.4} L${x + 0.6},${y + 3.4}" stroke="#DD2E44" stroke-width="1.2" stroke-linecap="round"/>`;
const pillowShape = (fill) => `<path d="M5,10 Q4,6 8,7 Q18,9.5 28,7 Q32,6 31,10 Q29.6,18 31,26 Q32,30 28,29 Q18,26.5 8,29 Q4,30 5,26 Q6.4,18 5,10Z" fill="${fill}"/>`;
const maskShape = (fill) => `<path d="M3.5,15 Q3.5,9 10.5,9 Q15,9 18,11.2 Q21,9 25.5,9 Q32.5,9 32.5,15 Q32.5,23 25.5,23 Q21,23 18,20 Q15,23 10.5,23 Q3.5,23 3.5,15Z" fill="${fill}"/>`;
const lashes = (cx, col) =>
  `<path d="M${cx - 4},15 Q${cx},19 ${cx + 4},15" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>` +
  `<path d="M${cx - 2.6},17.2 L${cx - 3.4},19.2 M${cx},18 L${cx},20.2 M${cx + 2.6},17.2 L${cx + 3.4},19.2" stroke="${col}" stroke-width="1.1" stroke-linecap="round"/>`;
const wineGlass = (wine = "") =>
  `<path d="M9.5,3 L26.5,3 Q28,14.5 21,18.6 Q19.3,19.6 19.3,21 L19.3,30.2 Q19.3,31.6 24,32.4 Q26.4,32.9 26.4,34 Q26.4,35 24.4,35 L11.6,35 Q9.6,35 9.6,34 Q9.6,32.9 12,32.4 Q16.7,31.6 16.7,30.2 L16.7,21 Q16.7,19.6 15,18.6 Q8,14.5 9.5,3Z" fill="${glass}"/>` +
  wine + `<path d="M12,5.5 Q11.2,11 13.4,14.6" fill="none" stroke="${glassHi}" stroke-width="1.4" stroke-linecap="round"/>`;
const tumbler = (water = "") =>
  `<path d="M7.5,3 L28.5,3 L26,33 Q25.8,35 23.8,35 L12.2,35 Q10.2,35 10,33 Z" fill="${glass}"/>` + water +
  `<path d="M10.6,6 L12.3,30" stroke="${glassHi}" stroke-width="1.5" stroke-linecap="round"/>`;

// Bar chart card (white card, grey frame) with four bars and a trend arrow; dir = "up" | "down".
const barsChart = (dir) => {
  const up = dir === "up", hs = up ? [5, 9, 13, 17] : [17, 13, 9, 5];
  const col = up ? "#77B255" : "#DD2E44", dark = up ? "#3E721D" : "#A0041E";
  const bars = hs.map((h, k) => `<rect x="${6.5 + k * 6}" y="${28.5 - h}" width="5" height="${h}" rx=".6" fill="${col}"/>`).join("");
  const arrow = up
    ? `<path d="M7,15.5 L25.5,5.6" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/><path d="M29,3.8 L21.6,4.4 L25.6,10.6Z" fill="${dark}"/>`
    : `<path d="M7,5 L25.5,14.9" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/><path d="M29,16.7 L25.6,9.9 L21.6,16.1Z" fill="${dark}"/>`;
  return `<rect x="2" y="1.5" width="32" height="32" rx="4" fill="#CCD6DD"/><rect x="4.5" y="4" width="27" height="27" rx="2" fill="#FFFFFF"/>` + bars + arrow;
};
// Blue coffee mug (no saucer) with a big handle; coffee seen at the rim.
const mugBody = `<path d="M24,13 Q32,13 32,20 Q32,27 24,27" fill="none" stroke="#3B88C3" stroke-width="3.4"/>` +
  `<path d="M6,11 L26,11 L26,30 Q26,33 23,33 L9,33 Q6,33 6,30Z" fill="#55ACEE"/><rect x="8.4" y="14" width="2.2" height="15" rx="1.1" fill="#88C9F9"/>` +
  `<ellipse cx="16" cy="11" rx="10" ry="2.6" fill="#3B88C3"/><ellipse cx="16" cy="11.3" rx="8.4" ry="1.9" fill="#6D3B1E"/>`;
const steam = (xs, y0 = 8.5) => `<g fill="none" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round">${xs.map((x) => `<path d="M${x},${y0} Q${x - 2},${y0 - 2.4} ${x},${y0 - 4.6} Q${x + 2},${y0 - 6.8} ${x},${y0 - 9}"/>`).join("")}</g>`;

// Custom props: a string of SVG in 36x36 Twemoji units, or a list of layers. A layer is a string (SVG)
// or { e: emoji, t: transform, f: "grey"|"dark", bite: [[cx,cy,r],...], clip: "x,y x,y ..." } where
// bite/clip are in the emoji's own 36x36 units. Flat colours, no ink lines inside, no text or digits.
const CUSTOM = {
  // body parts (2026-12-08)
  ear_waves: [{ e: "👂", t: "translate(-3 2) scale(.82)" }, `<path d="M26,11 Q30,17 26,23" fill="none" stroke="#3B88C3" stroke-width="2.2" stroke-linecap="round"/><path d="M29.5,7.5 Q35,17 29.5,26.5" fill="none" stroke="#3B88C3" stroke-width="2.2" stroke-linecap="round"/>`],
  hand_tendon: [`<path d="M11.4,18 L24.6,18 L25.2,34 L10.8,34Z" fill="#FFDC5D"/>`, { e: "✋", t: "translate(6.8 0) scale(.62)" }, `<path d="M18,21.6 Q18.6,27.5 18.2,32.8" fill="none" stroke="#FFF0A8" stroke-width="3.2" stroke-linecap="round"/><path d="M19.9,22.4 Q20.5,27.5 20.1,32.4" fill="none" stroke="#EF9645" stroke-width="0.8" stroke-linecap="round"/>`, { over: `<ellipse cx="18.4" cy="27.2" rx="5" ry="7.4" fill="none" stroke="#C1272D" stroke-width="1.3" stroke-dasharray="2.2 1.4"/>` }],
  skin_smooth: [`<rect x="2" y="13" width="32" height="18" rx="2.5" fill="#F7A8B8"/><rect x="2" y="13" width="32" height="5" rx="2" fill="#F9D2A8"/><path d="M2,18 L34,18" stroke="#E39A7A" stroke-width="0.8"/>`, { over: `<ellipse cx="8" cy="26" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M8,24.5 L9.5,13 Q12,11.2 15,10.8" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/><ellipse cx="16" cy="25" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M16,23.5 L17.5,13 Q20,11.2 23,10.8" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/><ellipse cx="24" cy="26" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M24,24.5 L25.5,13 Q28,11.2 31,10.8" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/>` }],
  skin_bumpy: [`<rect x="2" y="13" width="32" height="18" rx="2.5" fill="#F7A8B8"/><rect x="2" y="13" width="32" height="5" rx="2" fill="#F9D2A8"/><path d="M2,18 L34,18" stroke="#E39A7A" stroke-width="0.8"/><circle cx="9.6" cy="13" r="2" fill="#F9D2A8"/><circle cx="17.6" cy="13" r="2" fill="#F9D2A8"/><circle cx="25.6" cy="13" r="2" fill="#F9D2A8"/><path d="M8.6,25.4 L12.4,21.8 L13,23.6Z" fill="#C1272D"/><path d="M16.6,24.4 L20.4,20.8 L21,22.6Z" fill="#C1272D"/><path d="M24.6,25.4 L28.4,21.8 L29,23.6Z" fill="#C1272D"/>`, { over: `<ellipse cx="8" cy="26" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M8,24.5 L9.6,5" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/><ellipse cx="16" cy="25" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M16,23.5 L17.6,5" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/><ellipse cx="24" cy="26" rx="1.3" ry="1.8" fill="#6B4A2F"/><path d="M24,24.5 L25.6,5" fill="none" stroke="#4A3220" stroke-width="0.8" stroke-linecap="round"/>` }],
  microbe_happy: [{ e: "🦠" }, { e: "✨", t: "translate(21 -1) scale(.42)" }],
  shield_check: [{ e: "🛡️" }, { e: "✔️", t: "translate(10 9) scale(.46)" }],
  appendix: [`<rect x="6" y="7" width="26" height="12" rx="6" fill="#F4A6B5"/><circle cx="8" cy="13" r="6.4" fill="#F4A6B5"/><circle cx="15" cy="13" r="6.4" fill="#F4A6B5"/><circle cx="22" cy="13" r="6.4" fill="#F4A6B5"/><circle cx="29" cy="13" r="6.4" fill="#F4A6B5"/><path d="M7,17 Q5.5,24 8,29.5 Q9.6,32.6 11.4,31 Q12.6,29.6 11.4,26.5 Q10.2,22.5 11.6,18Z" fill="#F4A6B5"/><path d="M11.5,8.2 Q12.4,13 11.5,17.8" fill="none" stroke="#D97B8F" stroke-width="1.1" stroke-linecap="round"/><path d="M18.5,8.2 Q19.4,13 18.5,17.8" fill="none" stroke="#D97B8F" stroke-width="1.1" stroke-linecap="round"/><path d="M25.5,8.2 Q26.4,13 25.5,17.8" fill="none" stroke="#D97B8F" stroke-width="1.1" stroke-linecap="round"/><path d="M26.5,9.2 Q29,9.6 30,11.6" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`],
  appendix_inflamed: [`<rect x="6" y="7" width="26" height="12" rx="6" fill="#E8505B"/><circle cx="8" cy="13" r="6.4" fill="#E8505B"/><circle cx="15" cy="13" r="6.4" fill="#E8505B"/><circle cx="22" cy="13" r="6.4" fill="#E8505B"/><circle cx="29" cy="13" r="6.4" fill="#E8505B"/><path d="M6.2,17 Q2.4,24 5.4,30.6 Q8.6,35.4 13,32.6 Q15.6,30.4 14,26 Q12.6,22 13.6,18Z" fill="#E8505B"/><path d="M11.5,8.2 Q12.4,13 11.5,17.8" fill="none" stroke="#B5323C" stroke-width="1.1" stroke-linecap="round"/><path d="M18.5,8.2 Q19.4,13 18.5,17.8" fill="none" stroke="#B5323C" stroke-width="1.1" stroke-linecap="round"/><path d="M25.5,8.2 Q26.4,13 25.5,17.8" fill="none" stroke="#B5323C" stroke-width="1.1" stroke-linecap="round"/><path d="M28.5,21.5 Q34,27 33,31.2 Q32,35 28,35 Q23.8,35 23.4,31 Q23.2,27.8 25.6,25.6 Q25.6,28.4 27,29 Q26.4,25 28.5,21.5Z" fill="#F4900C"/><path d="M28,28 Q30.6,30.6 30.2,32.6 Q29.6,34.3 28,34.3 Q26.3,34.3 26.1,32.4 Q26.1,30.4 28,28Z" fill="#FFCC4D"/>`],
  // Roasted coffee bean: brown oval with an S-shaped centre crease.
  bean: `<g transform="rotate(-30 18 18)"><ellipse cx="18" cy="18" rx="11" ry="15" fill="#7A4A23"/><ellipse cx="15" cy="13" rx="4" ry="6" fill="#9A6236"/><path d="M18,4 C13,11 23,24 18,32" fill="none" stroke="#3E2210" stroke-width="2.6" stroke-linecap="round"/></g>`,
  beans: [0, 1, 2].map((i) => {
    const [x, y, r] = [[11, 22, -50], [24, 23, 25], [17.5, 11, -5]][i];
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(.5) translate(-18 -18)"><ellipse cx="18" cy="18" rx="11" ry="15" fill="#7A4A23"/><ellipse cx="15" cy="13" rx="4" ry="6" fill="#9A6236"/><path d="M18,4 C13,11 23,24 18,32" fill="none" stroke="#3E2210" stroke-width="2.6" stroke-linecap="round"/></g>`;
  }).join(""),

  // Ringing: clock tilted and shaking, bold ring arcs both sides, clock smaller to leave room.
  alarm_ringing: [
    { e: "⏰", t: "translate(18 18) rotate(-22) scale(.64) translate(-18 -18)" },
    `<g stroke="${INK}" stroke-width="1.1" stroke-linecap="round" fill="none">` +
    `<path d="M7,11 Q3,17.5 7,24"/><path d="M2.6,7.6 Q-3.4,17.5 2.6,27.4"/><path d="M29,11 Q33,17.5 29,24"/><path d="M33.4,7.6 Q39.4,17.5 33.4,27.4"/>` + `</g>`,
  ],
  calendar: calendar(),
  calendar_marked: calendar(
    xMark(7, 16.5) + xMark(12.8, 16.5) + xMark(18.6, 16.5) + xMark(24.4, 16.5) + xMark(7, 21.7) + xMark(12.8, 21.7) +
    `<circle cx="20.7" cy="23.6" r="3.4" fill="none" stroke="#DD2E44" stroke-width="1.3"/>`),
  pillow: pillowShape("#F5F8FA") + `<path d="M9,11 Q18,13 27,11 Q25.8,18 27,25 Q18,23 9,25 Q10.2,18 9,11Z" fill="#E6EDF2"/>` + `<ellipse cx="13" cy="14.5" rx="3" ry="1.4" fill="#FFFFFF"/>`,
  pillow_fight: `<g transform="rotate(-14 18 20) translate(0 3)">${pillowShape("#F5F8FA")}<path d="M9,11 Q18,13 27,11 Q25.8,18 27,25 Q18,23 9,25 Q10.2,18 9,11Z" fill="#E6EDF2"/><ellipse cx="19" cy="19" rx="7" ry="4" fill="#D3DEE6"/></g>` +
    feather(6, 6, -30) + feather(28, 4.5, 35) + feather(32, 15, 70),
  eye_mask: `<path d="M1.5,14 L4,14 L4,17 L1.5,17Z M32,14 L34.5,14 L34.5,17 L32,17Z" fill="#3B3B48"/>` + maskShape("#2B3A67") + lashes(11, "#F4ABBA") + lashes(25, "#F4ABBA"),
  eye_mask_pink: `<path d="M1.5,14 L4,14 L4,17 L1.5,17Z M32,14 L34.5,14 L34.5,17 L32,17Z" fill="#3B3B48"/>` + maskShape("#F4ABBA") +
    `<path d="M11.8,11.6 A4.2,4.2 0 1 0 15.2,18.6 A3.4,3.4 0 1 1 11.8,11.6Z" fill="#FFCC4D"/><path d="M25,11.5 L25.9,13.9 L28.3,14 L26.4,15.5 L27.1,17.9 L25,16.5 L22.9,17.9 L23.6,15.5 L21.7,14 L24.1,13.9Z" fill="#FFFFFF"/>`,
  sleep_cloud: `<path d="M9,29 Q3,29 3,23.5 Q3,18.5 8,18 Q8,10 16,10 Q21,10 23,14 Q25,12.5 27.5,13.5 Q33,15 33,21.5 Q33,29 26,29Z" fill="#FFFFFF"/>` +
    `<path d="M17.5,14.5 A5.4,5.4 0 1 0 22.5,23.5 A4.4,4.4 0 1 1 17.5,14.5Z" fill="#FFCC4D"/>` +
    `<path d="M10,3 L10.7,4.9 L12.6,5 L11.1,6.2 L11.6,8.1 L10,7 L8.4,8.1 L8.9,6.2 L7.4,5 L9.3,4.9Z" fill="#FFCC4D"/><circle cx="29" cy="6.5" r="1.6" fill="#FFCC4D"/><circle cx="4.5" cy="12.5" r="1.1" fill="#FFCC4D"/>`,
  // Dream bubble with a sheep in it (counting sheep): reads as sleep, and differs from the moon cloud (a).
  dream_sheep: [
    `<path d="M8,26 Q2,26 2,20 Q2,14.5 7,14 Q7.5,5 16,5.5 Q20,1.5 26,4.5 Q33.5,6 33.5,14 Q35,22 28,25 Q22,28.5 16,26.5 Q12,28 8,26Z" fill="#FFFFFF"/>` +
    `<circle cx="7" cy="30.5" r="2.6" fill="#FFFFFF"/><circle cx="3.4" cy="34" r="1.5" fill="#FFFFFF"/>`,
    { e: "🐑", t: "translate(6 6) scale(.5)" },
    `<path d="M27.5,8 A3,3 0 1 0 30.5,11.7 A2.4,2.4 0 1 1 27.5,8Z" fill="#FFCC4D"/>`,
  ],
  owl_asleep: [
    { e: "🦉" },
    // eyelids over both eyes, with a closed-eye curve
    `<circle cx="12.6" cy="14.9" r="5.4" fill="#C1694F"/><circle cx="23.4" cy="14.9" r="5.4" fill="#C1694F"/>` +
    `<path d="M9.2,15 Q12.6,18.6 16,15 M20,15 Q23.4,18.6 26.8,15" fill="none" stroke="#292F33" stroke-width="1.4" stroke-linecap="round"/>`,
  ],
  candle_out: [
    { e: "🕯️", clip: "0,18.5 36,18.5 36,36 0,36" },
    `<path d="M18.6,15.4 C16.2,12.6 21.2,10.6 18.8,7.6 C17.4,5.8 19.6,4 20.6,3.2" fill="none" stroke="#AAB8C2" stroke-width="1.6" stroke-linecap="round"/>`,
  ],
  teddy_heart: [{ e: "🧸", t: "translate(0 2) scale(.92)" }, { e: "❤️", t: "translate(21 1) scale(.38)" }],

  coffee_togo: `<path d="M9.6,10 L26.4,10 L24.2,34 Q24.1,35 23,35 L13,35 Q11.9,35 11.8,34 Z" fill="#F5F8FA"/>` +
    `<path d="M10.6,17.5 L25.4,17.5 L24.7,26 L11.3,26 Z" fill="#C1694F"/>` +
    `<rect x="8" y="6.4" width="20" height="4.4" rx="2" fill="#662113"/><path d="M11,6.6 Q11.4,3 18,3 Q24.6,3 25,6.6Z" fill="#8A4B38"/>` +
    `<rect x="13" y="12" width="1.5" height="20" rx=".75" fill="#FFFFFF"/>`,
  energy_can: can("#2E9E5B", `<rect x="10" y="12" width="16" height="15" fill="#1C6E3D"/>` + bolt("#FFE24D")),
  energy_can_crushed: crushed("#2E9E5B", `<path d="M19.5,12 L15.5,18.5 L18.2,18.5 L16.5,25 L21.5,17 L18.8,17Z" fill="#FFE24D"/>`),
  soda_can_crushed: crushed("#DD2E44", `<path d="M11,17 Q18,14 25.5,17.5 L25.6,20 Q18,17 10.6,20Z" fill="#FFFFFF"/>`),
  wine_glass_empty: wineGlass(),
  water_glass_full: tumbler(`<path d="M9.3,11 L26.7,11 L25.1,32.6 Q24.9,33.6 23.9,33.6 L12.1,33.6 Q11.1,33.6 10.9,32.6 Z" fill="#55ACEE"/><path d="M9.3,11 L26.7,11 L26.55,13 L9.45,13Z" fill="#88C9F9"/>`),
  water_glass_empty: tumbler(`<path d="M10.85,31.4 L25.15,31.4 L25.1,32.6 Q24.9,33.6 23.9,33.6 L12.1,33.6 Q11.1,33.6 10.9,32.6 Z" fill="#88C9F9"/>`),
  milk_carton: `<path d="M9,13 L22,13 L22,34 L9,34Z" fill="#FFFFFF"/><path d="M22,13 L28,10 L28,31 L22,34Z" fill="#CCD6DD"/>` +
    `<path d="M9,13 L13,4 L26,4 L22,13Z" fill="#55ACEE"/><path d="M22,13 L26,4 L28,10Z" fill="#3B88C3"/><rect x="12.6" y="1.8" width="13.2" height="2.6" rx=".6" fill="#3B88C3"/>` +
    `<path d="M9,20 L22,20 L22,27 L9,27Z" fill="#55ACEE"/><path d="M22,20 L28,17 L28,24 L22,27Z" fill="#3B88C3"/><circle cx="15.5" cy="23.5" r="2.4" fill="#FFFFFF"/>`,
  ice_melting: [
    `<ellipse cx="18" cy="31" rx="15" ry="3.6" fill="#88C9F9"/><ellipse cx="13" cy="30.4" rx="4" ry="1" fill="#BDE2F7"/>`,
    { e: "🧊", t: "translate(7.5 6) scale(.6)" },
    `<path d="M9,24 Q10.4,26.6 9,28 Q7.6,26.6 9,24Z M28,22 Q29.4,24.6 28,26 Q26.6,24.6 28,22Z" fill="#88C9F9"/>`,
  ],
  sugar_cube: `<path d="M18,6 L31,12 L18,18 L5,12Z" fill="#FFFFFF"/><path d="M5,12 L18,18 L18,32 L5,26Z" fill="#E1E8ED"/><path d="M31,12 L18,18 L18,32 L31,26Z" fill="#CCD6DD"/>` +
    `<circle cx="11" cy="20" r=".7" fill="#FFFFFF"/><circle cx="9" cy="23" r=".6" fill="#FFFFFF"/><circle cx="24" cy="22" r=".7" fill="#E1E8ED"/><circle cx="17" cy="11" r=".7" fill="#E1E8ED"/>`,
  lemon_slice: `<circle cx="18" cy="18" r="15" fill="#FFCC4D"/><circle cx="18" cy="18" r="13" fill="#FFF1A8"/><circle cx="18" cy="18" r="11.2" fill="#FFE364"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M18,18 L${(18 + 11.2 * Math.cos((i * Math.PI) / 4)).toFixed(2)},${(18 + 11.2 * Math.sin((i * Math.PI) / 4)).toFixed(2)}" stroke="#FFF1A8" stroke-width="1.4"/>`).join("") +
    `<circle cx="18" cy="18" r="1.6" fill="#FFF1A8"/>`,
  honey_bee: [{ e: "🍯", t: "translate(0 4) scale(.88)" }, { e: "🐝", t: "translate(20 0) scale(.45)" }],

  pizza_whole: `<circle cx="18" cy="18" r="16" fill="#E39E3B"/><circle cx="18" cy="18" r="13.2" fill="#FFCC4D"/>` +
    `<path d="M18,4.8 L18,31.2 M4.8,18 L31.2,18 M8.7,8.7 L27.3,27.3 M27.3,8.7 L8.7,27.3" stroke="#F4AB3D" stroke-width="1"/>` +
    [[13, 10], [24, 11.5], [26, 21.5], [19, 26.5], [10, 22.5], [16.5, 17], [11.5, 14.8], [22, 16.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#C1272D"/>`).join(""),
  burger_bitten: [{ e: "🍔", bite: [[32.5, 6.5, 5.6], [36, 12, 5.6], [29, 2, 4.6]] }],
  apple_bitten: [{ e: "🍎", bite: [[34.5, 13, 5], [36, 19.5, 5.2], [35, 26, 4.6]] }],
  sandwich_bitten: [{ e: "🥪", bite: [[30, 8, 6], [35, 12, 6], [36, 18.5, 5.4]] }],
  cookie_bitten: [{ e: "🍪", bite: [[28.5, 5, 6.2], [33.2, 10.8, 6.2], [35.5, 17.5, 5.4]] }],
  donut_bitten: [{ e: "🍩", bite: [[32, 9.5, 6.2], [35.5, 15.5, 6.2], [36, 22, 5.4]] }],
  croissant_bitten: [{ e: "🥐", bite: [[32.5, 6.5, 5.8], [36, 12.5, 5.6], [29, 1.5, 4.8]] }],

  brain_zap: [{ e: "🧠", t: "translate(0 4) scale(.88)" }, { e: "⚡", t: "translate(19.5 -1) scale(.5)" }],
  lungs_grey: [{ e: "🫁", f: "dark" }],
  bone_broken: [
    { e: "🦴", t: "translate(-1.8 -1.8) rotate(-6 18 18) translate(18 18) scale(.86) translate(-18 -18)", clip: "0,0 36,0 21,15 20.6,17.4 18.2,17.8 17.6,19.4 15,21 0,36" },
    { e: "🦴", t: "translate(1.8 1.8) rotate(6 18 18) translate(18 18) scale(.86) translate(-18 -18)", clip: "36,36 36,0 21,15 20.6,17.4 18.2,17.8 17.6,19.4 15,21 0,36" },
  ],
  tooth_cavity: [{ e: "🦷" }, `<path d="M20.5,8.5 Q24.5,7.4 25.2,11 Q25.6,14.4 22,14.6 Q19,14.6 19.2,11.8 Q19.3,9.4 20.5,8.5Z" fill="#3D2B1F"/>`],
  eye_closed: `<path d="M2,17 Q18,6 34,17 Q18,27 2,17Z" fill="#F2B98C"/><path d="M4,17.2 Q18,27 32,17.2" fill="none" stroke="#292F33" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M9,21.4 L7.4,24.6 M13.6,23.4 L12.8,27 M18,24 L18,27.8 M22.4,23.4 L23.2,27 M27,21.4 L28.6,24.6" stroke="#292F33" stroke-width="1.6" stroke-linecap="round"/>`,
  pill_bottle: `<rect x="9" y="12" width="18" height="22.5" rx="2.5" fill="#F4900C"/><rect x="11" y="14" width="2" height="18" rx="1" fill="#FFAC33"/>` +
    `<rect x="9.5" y="18" width="17" height="10" fill="#FFFFFF"/><rect x="12" y="21" width="10" height="1.4" rx=".7" fill="#CCD6DD"/><rect x="12" y="24" width="7" height="1.4" rx=".7" fill="#CCD6DD"/>` +
    `<rect x="7.5" y="4" width="21" height="8.5" rx="2" fill="#F5F8FA"/>` + [10.5, 14, 17.5, 21, 24.5].map((x) => `<rect x="${x}" y="5.6" width="1.2" height="5.4" rx=".6" fill="#CCD6DD"/>`).join(""),
  syringe_drop: [{ e: "💉", t: "translate(0 0) scale(.9)" }, { e: "🩸", t: "translate(20 19) scale(.42)" }],
  thermometer_fire: [{ e: "🌡️", t: "translate(-2 0) scale(.95)" }, { e: "🔥", t: "translate(18 15) scale(.52)" }],
  stethoscope_heart: [{ e: "🩺", t: "scale(.92)" }, { e: "❤️", t: "translate(20 19) scale(.44)" }],
  bandage_cross: [{ e: "🩹", t: "translate(18 18) rotate(0) scale(.9) translate(-18 -18)" }, { e: "🩹", t: "translate(18 18) rotate(90) scale(.9) translate(-18 -18)" }],
  toothbrush_paste: [{ e: "🪥" }, `<path d="M4.5,6.5 Q6,2 9.6,3.6 Q12.6,1.6 14.4,4.6 Q17,4.4 16.6,7.4 Q12,9 4.5,6.5Z" fill="#7FD3E8"/><path d="M6.4,5.8 Q9.6,4.4 14.4,6.2" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round"/>`],
  dumbbell: `<g transform="rotate(-24 18 18)"><rect x="9" y="16.4" width="18" height="3.2" rx="1.6" fill="#99AAB5"/>` +
    `<rect x="7.5" y="8.5" width="5" height="19" rx="1.8" fill="#31373D"/><rect x="23.5" y="8.5" width="5" height="19" rx="1.8" fill="#31373D"/>` +
    `<rect x="3.5" y="11.5" width="4.4" height="13" rx="1.6" fill="#4E5A64"/><rect x="28.1" y="11.5" width="4.4" height="13" rx="1.6" fill="#4E5A64"/>` +
    `<rect x="8.6" y="10" width="1.4" height="16" rx=".7" fill="#66757F"/><rect x="24.6" y="10" width="1.4" height="16" rx=".7" fill="#66757F"/></g>`,
  kettlebell: `<path d="M10.5,18 L10.5,12 Q10.5,4 18,4 Q25.5,4 25.5,12 L25.5,18 L21.5,18 L21.5,12 Q21.5,8 18,8 Q14.5,8 14.5,12 L14.5,18Z" fill="#31373D"/>` +
    `<circle cx="18" cy="23" r="11.5" fill="#31373D"/><rect x="11" y="33" width="14" height="2.5" rx="1" fill="#31373D"/><path d="M11.6,19 Q13,15.4 16.6,14.6" fill="none" stroke="#66757F" stroke-width="2" stroke-linecap="round"/>`,

  phone_notification: [
    { e: "📱", t: "translate(2 3) scale(.88)" },
    `<rect x="11.5" y="10" width="10" height="3.6" rx="1.6" fill="#FFFFFF"/><rect x="14.5" y="15.6" width="10" height="3.6" rx="1.6" fill="#D7F1FF"/><rect x="11.5" y="21.2" width="7" height="3.6" rx="1.6" fill="#FFFFFF"/>` +
    `<circle cx="27.5" cy="5.5" r="4.6" fill="#E8231A"/><circle cx="27.5" cy="5.5" r="1.6" fill="#FFFFFF"/>`,
  ],
  laptop_chart: [
    { e: "💻" },
    `<path d="M6.5,9.5 L29.5,9.5 L29.5,23.6 L6.5,23.6Z" fill="#FFFFFF"/>` +
    `<rect x="9" y="17.5" width="3.2" height="4.2" fill="#FFCC4D"/><rect x="14" y="15" width="3.2" height="6.7" fill="#77B255"/><rect x="19" y="12.6" width="3.2" height="9.1" fill="#55ACEE"/><rect x="24" y="11" width="3.2" height="10.7" fill="#DD2E44"/>`,
  ],
  lightbulb_off: [{ e: "💡", f: "grey" }],
  headphones: `<path d="M7,21 Q6.4,5 18,5 Q29.6,5 29,21" fill="none" stroke="#31373D" stroke-width="3.4" stroke-linecap="round"/>` +
    `<rect x="3" y="17" width="7.5" height="14.5" rx="3.2" fill="#DD2E44"/><rect x="8.5" y="18.5" width="4.4" height="11.5" rx="2" fill="#31373D"/>` +
    `<rect x="25.5" y="17" width="7.5" height="14.5" rx="3.2" fill="#DD2E44"/><rect x="23.1" y="18.5" width="4.4" height="11.5" rx="2" fill="#31373D"/>` +
    `<rect x="4.6" y="19" width="1.4" height="8" rx=".7" fill="#EA596E"/><rect x="27.1" y="19" width="1.4" height="8" rx=".7" fill="#EA596E"/>`,
  magnifier_eye: [{ e: "🔍" }, { e: "👁️", t: "translate(6 6.1) scale(.42)" }],
  magnet_clip: [{ e: "🧲", t: "translate(0 0) scale(.78)" }, { e: "📎", t: "translate(20 18) scale(.46)" }],
  backpack_books: [
    `<rect x="11" y="1.5" width="4.6" height="12" rx="1" fill="#55ACEE" transform="rotate(-10 13 8)"/><rect x="16.2" y="2.5" width="4.4" height="11" rx="1" fill="#77B255"/><rect x="21" y="1.8" width="4.4" height="12" rx="1" fill="#FFCC4D" transform="rotate(9 23 8)"/>`,
    { e: "🎒", t: "translate(3.5 7) scale(.8)" },
  ],
  banknote: `<g transform="rotate(-10 18 18)">${bill()}</g>`,
  money_stack: `<g transform="translate(0 -1.5)">` + [9, 6.6, 4.2, 1.8].map((d, k) => `<rect x="2" y="${9 + d}" width="32" height="18" rx="2" fill="${k % 2 ? "#5C913B" : "#77B255"}"/>`).join("") +
    bill(0, -0.6) + `<rect x="14.5" y="8.4" width="7" height="18" fill="#FFE8B6"/><rect x="14.5" y="26.4" width="7" height="9.2" fill="#F4C67A"/></g>`,
  gift_open: `<rect x="7" y="17" width="22" height="17" rx="1.5" fill="#DD2E44"/><rect x="7" y="17" width="22" height="2.6" fill="#A0041E"/><rect x="16.4" y="17" width="3.2" height="17" fill="#FFCC4D"/>` +
    `<g transform="rotate(-28 6 14)"><rect x="5" y="10" width="24" height="5" rx="1.2" fill="#EA596E"/><rect x="15.4" y="10" width="3.2" height="5" fill="#FFCC4D"/></g>` +
    `<path d="M24,6 L25,8.8 L27.8,9 L25.6,10.8 L26.4,13.6 L24,12 L21.6,13.6 L22.4,10.8 L20.2,9 L23,8.8Z" fill="#FFCC4D"/><circle cx="30.5" cy="5" r="1.4" fill="#FFCC4D"/><circle cx="19" cy="4" r="1.1" fill="#FFCC4D"/>`,
  crown_fallen: [{ e: "👑", t: "translate(18 22) rotate(-24) scale(.72) translate(-18 -18)" }, { e: "💫", t: "translate(19 0) scale(.42)" }],
  rocket_launch: [
    { e: "🚀", t: "translate(18 16.5) rotate(-45) scale(.66) translate(-18 -18)" },
    { e: "☁️", t: "translate(0 20) scale(.4)" }, { e: "☁️", t: "translate(21.5 20) scale(.4)" }, { e: "☁️", t: "translate(10 21.5) scale(.45)" },
  ],
  gears: [{ e: "⚙️", t: "translate(0 0) scale(.66)" }, { e: "⚙️", t: "translate(14 14) scale(.58)" }],
  microscope_germ: [{ e: "🔬", t: "scale(.9)" }, { e: "🦠", t: "translate(21 0) scale(.42)" }],
  campfire: [{ e: "🔥", t: "translate(6.5 2) scale(.64)" },
    `<g transform="rotate(14 18 29)"><rect x="4" y="26" width="28" height="6" rx="3" fill="#8A4B38"/><circle cx="29" cy="29" r="2.2" fill="#D99E82"/></g><g transform="rotate(-14 18 29)"><rect x="4" y="26" width="28" height="6" rx="3" fill="#662113"/><circle cx="7" cy="29" r="2.2" fill="#C1694F"/></g>`],
  bee_flower: [{ e: "🌼", t: "translate(0 10) scale(.7)" }, { e: "🐝", t: "translate(16 0) scale(.55)" }],
  factory_smoke: [{ e: "🏭", t: "translate(0 8) scale(.78)" }, { e: "☁️", f: "grey", t: "translate(13 -2) scale(.42)" }, { e: "☁️", f: "grey", t: "translate(22 2) scale(.38)" }],

  // ---- v2 fixes (reviewer 2026-12-08): every b a real state of the same object, no cross-prop duplicates
  bars_up: barsChart("up"),
  bars_down: barsChart("down"),
  // A paper sheet stamped with a big red X (rejected / cancelled).
  paper_crossed: `<g transform="rotate(-8 18 18)"><rect x="7" y="2.5" width="22" height="31" rx="2" fill="#FFFFFF"/>` +
    [8, 12, 16, 20, 24, 28].map((y, k) => `<rect x="10.5" y="${y}" width="${k % 2 ? 11 : 15}" height="1.6" rx=".8" fill="#CCD6DD"/>`).join("") + `</g>` +
    `<path d="M6.5,7.5 L29.5,30.5 M29.5,7.5 L6.5,30.5" stroke="#DD2E44" stroke-width="4.6" stroke-linecap="round"/>`,
  // Lots of questions: one big question mark and two small tilted ones.
  questions: [
    { e: "❓", t: "translate(6.5 7.5) rotate(-24) scale(.4) translate(-18 -18)" },
    { e: "❓", t: "translate(29.5 8.5) rotate(22) scale(.4) translate(-18 -18)" },
    { e: "❓", t: "translate(18 20.5) scale(.78) translate(-18 -18)" },
  ],
  // Desk globe: tilted globe in a half meridian ring on a stand.
  desk_globe: [
    `<rect x="16.6" y="28" width="2.8" height="5" fill="#8A4B38"/><ellipse cx="18" cy="33.6" rx="8.5" ry="2.3" fill="#662113"/>`,
    { e: "🌍", t: "translate(18 15) rotate(-23) scale(.7) translate(-18 -18)" },
    `<path d="M18,0.5 A14.5,14.5 0 0 1 18,29.5" fill="none" stroke="#FFAC33" stroke-width="2.4"/><circle cx="18" cy="0.6" r="1.4" fill="#FFAC33"/>`,
  ],
  // DNA snapped in two (damage / mutation), with a spark at the break.
  dna_broken: [
    { e: "🧬", t: "translate(-2.6 2.6) rotate(-8 18 18)", clip: "-4,-4 6,6 13,15 16,12 21,19 24,17 40,40 -4,40" },
    { e: "🧬", t: "translate(2.6 -2.6) rotate(8 18 18)", clip: "-4,-4 6,6 13,15 16,12 21,19 24,17 40,40 40,-4" },
    `<path d="M5,4 L6.8,7.6 L10.6,8 L7.4,10 L8.2,13.8 L5.6,11.4 L2.6,13 L3.6,9.6 L0.8,7.4 L4.2,7Z" fill="#FFCC4D"/>` +
    `<path d="M31,25 L32.4,27.8 L35.4,28.2 L32.9,29.8 L33.5,32.8 L31.5,30.9 L29.2,32.2 L29.9,29.5 L27.7,27.8 L30.4,27.5Z" fill="#FFCC4D"/>`,
  ],
  // Megaphone blasting: smaller megaphone with three bold sound arcs coming out of the bell.
  megaphone_loud: [
    { e: "📢", t: "translate(-2 6) scale(.7)" },
    `<g stroke="${INK}" stroke-width="1.2" stroke-linecap="round" fill="none"><path d="M27.6,10.5 Q31,16.3 27.6,22"/><path d="M32.6,6 Q38.4,16.3 32.6,26.5"/></g>`,
  ],
  // Glass of cola: brown drink, bubbles, ice cubes, striped straw (no logo, no text).
  cola_glass: tumbler(`<path d="M9.1,9 L26.9,9 L25.1,32.6 Q24.9,33.6 23.9,33.6 L12.1,33.6 Q11.1,33.6 10.9,32.6 Z" fill="#5A2E14"/><path d="M9.1,9 L26.9,9 L26.75,11 L9.25,11Z" fill="#C98A5A"/>`) +
    `<path d="M14,31 L25,-1.5" stroke="#DD2E44" stroke-width="2.6" stroke-linecap="round"/><path d="M14,31 L25,-1.5" stroke="#FFFFFF" stroke-width="2.6" stroke-dasharray="1.8 2.2"/>` +
    `<rect x="11" y="9.6" width="6.6" height="6" rx="1" fill="#E8F6FC" opacity=".9" transform="rotate(-14 14.3 12.6)"/><rect x="18.6" y="10.4" width="6" height="5.6" rx="1" fill="#E8F6FC" opacity=".9" transform="rotate(12 21.6 13.2)"/>` +
    [[13, 21, 1], [17.5, 26, .8], [21.5, 20.5, .9], [15, 29, .7], [22.5, 27.5, .9], [19, 17.5, .7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFFFF" opacity=".75"/>`).join(""),
  // Mug full and steaming / knocked over with a coffee puddle (different from coffee: cup on saucer / to-go cup).
  mug: mugBody + steam([12, 18, 24 - 2]),
mug_spilled: `<path d="M17,24 Q24,24 34,28 Q36,31.6 30,32.6 Q20,33.6 12,32.4 Q8,31 10,28Z" fill="#6D3B1E"/><ellipse cx="27" cy="30" rx="4.6" ry="1.2" fill="#8A4B2A"/>` +
    `<g transform="translate(12 22) scale(-1 1) rotate(-90) scale(.72) translate(-16 -22)">${mugBody}</g>` ,
  // Cup of tea with a tea bag (string over the rim, tag outside) on a saucer, steaming.
  tea_bag_cup: `<ellipse cx="17" cy="32" rx="14" ry="3" fill="#E1E8ED"/>` +
    `<path d="M26,16.5 Q32.5,16.5 32.5,21.5 Q32.5,26.5 25,26.5" fill="none" stroke="#F5F8FA" stroke-width="3"/>` +
    `<path d="M5,15 L29,15 Q29,31 17,31 Q5,31 5,15Z" fill="#F5F8FA"/><path d="M7.6,18 Q8,26 12,28.6" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>` +
    `<ellipse cx="17" cy="15" rx="12" ry="3" fill="#E1E8ED"/><ellipse cx="17" cy="15.3" rx="10.4" ry="2.2" fill="#C1772B"/>` +
    `<path d="M14,15 Q14.5,10 8.5,12.5 L8,22" fill="none" stroke="#FFFFFF" stroke-width=".9"/><rect x="5.6" y="21" width="5" height="6" rx=".8" fill="#77B255"/><rect x="6.8" y="22.4" width="2.6" height="1.6" rx=".5" fill="#A6D388"/>` +
    steam([18, 24], 9.5),
  // Teapot tipped, pouring a stream of tea into a small cup.
  teapot_pouring: [
    { e: "🫖", t: "translate(14 13) rotate(28) scale(.66) translate(-18 -18)" },
    `<path d="M24.6,17.6 Q28,19.5 27.4,28" fill="none" stroke="#C1772B" stroke-width="2"/>` +
    `<path d="M20.5,27 L34.5,27 Q34.5,34.6 27.5,34.6 Q20.5,34.6 20.5,27Z" fill="#F5F8FA"/><ellipse cx="27.5" cy="27" rx="7" ry="1.6" fill="#C1772B"/>` +
    `<path d="M20,22.5 L18.2,21 M33,22 L35,20.6" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`,
  ],
  // Truck loaded with a tall stack of cardboard boxes, strapped on.
  truck_loaded: [
    { e: "🚚", t: "translate(0 8) scale(.78)" },
    [[13, 9, 9.5, 8], [22.5, 9, 9.5, 8], [16.5, 1.5, 10, 7.5]].map(([x, y, w, h]) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".6" fill="#D99E82"/><rect x="${x}" y="${y}" width="${w}" height="${h * 0.22}" fill="#C1694F"/><rect x="${x + w / 2 - 1}" y="${y}" width="2" height="${h}" fill="#F4E1C1"/>`).join("") +
    `<path d="M12.6,5 L31.8,14.4" stroke="#3B88C3" stroke-width="1.3"/>`,
  ],
  // Wilted plant: same pot, stems drooping brown, a dead leaf on the ground.
  plant_wilted: [
    { e: "🪴", clip: "0,19 36,19 36,36 0,36" },
    `<g fill="none" stroke="#8A6A2F" stroke-width="1.5" stroke-linecap="round"><path d="M18,20 Q17,10 11,10 Q7,10.5 6,15"/><path d="M18.5,20 Q20,9 26,9.5 Q30,10.5 30.5,15.5"/><path d="M18,20 Q18,13 16,11"/></g>` +
    `<path d="M6,15 Q3,17 4.2,21 Q7.4,18.6 6,15Z M30.5,15.5 Q33.5,17.6 32.2,21.4 Q29.2,18.8 30.5,15.5Z M16,11 Q13,10.6 12.6,13.6 Q15.4,13.6 16,11Z" fill="#A8873E"/>` +
    `<path d="M10,13 Q7.6,12.6 8,15 M25.5,12 Q28,11.6 28,14" fill="none" stroke="#A8873E" stroke-width="1.2"/>` +
    `<path d="M29,34 Q32,31.5 35,33.5 Q32,35.8 29,34Z" fill="#A8873E"/>`,
  ],
  // Cloud after the rain: rainbow arcing out from behind it.
  cloud_rainbow: [
    `<g fill="none" stroke-width="2.6">` + [["#DD2E44", 15], ["#F4900C", 12.4], ["#FFCC4D", 9.8], ["#77B255", 7.2], ["#55ACEE", 4.6]].map(([c, r]) => `<path d="M${20 - r},24 A${r},${r} 0 0 1 ${20 + r},24" stroke="${c}"/>`).join("") + `</g>`,
    { e: "☁️", t: "translate(-1 14) scale(.62)" },
    { e: "☁️", t: "translate(22 18) scale(.42)" },
  ],
  // Calm water: a flat, still pool seen from above with gentle ripple rings (vs the breaking wave).
  calm_water: `<ellipse cx="18" cy="21" rx="17" ry="10" fill="#55ACEE"/><ellipse cx="18" cy="21" rx="11" ry="6" fill="none" stroke="#88C9F9" stroke-width="1.6"/>` +
    `<ellipse cx="18" cy="21" rx="5.6" ry="3" fill="none" stroke="#BDE2F7" stroke-width="1.6"/><ellipse cx="18" cy="21" rx="1.6" ry=".9" fill="#FFFFFF"/>` +
    `<path d="M5,16 Q8,14.6 11,16 M25,27.4 Q28,26 31,27.4" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>`,
};

export function codepointOf(emoji) {
  // Twemoji file names: code points in hex joined by "-", without the FE0F variation selector
  // (except when the sequence contains a ZWJ, where it is kept).
  const cps = [...emoji].map((ch) => ch.codePointAt(0).toString(16));
  const hasZwj = cps.includes("200d");
  return cps.filter((c) => hasZwj || c !== "fe0f").join("-");
}

// Raw Twemoji SVG for one emoji, fetched once into the cache dir.
async function fetchEmoji(emoji, cfg) {
  const cp = codepointOf(emoji);
  const dir = path.resolve(cfg.cacheDir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${cp}.svg`);
  if (!fs.existsSync(file)) {
    const res = await fetch(cfg.twemojiBase + `${cp}.svg`);
    if (!res.ok) throw new Error(`Twemoji ${cp} (${emoji}) not found: HTTP ${res.status}`);
    fs.writeFileSync(file, await res.text());
  }
  return { cp, raw: fs.readFileSync(file, "utf8") };
}

function inner(raw) {
  return raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
}

const FILTERS = {
  grey: `<feColorMatrix type="matrix" values="0.25 0.5 0.1 0 0.04  0.25 0.5 0.1 0 0.04  0.25 0.5 0.1 0 0.06  0 0 0 1 0"/>`,
  dark: `<feColorMatrix type="matrix" values="0.2 0.25 0.05 0 0.12  0.18 0.25 0.05 0 0.1  0.18 0.22 0.05 0 0.1  0 0 0 1 0"/>`,
};

// Build a custom prop's 36x36 body. Ids are prefixed with the key so many props can share one SVG.
async function customBody(key, cfg) {
  const def = CUSTOM[key];
  if (def === undefined) throw new Error(`Unknown custom prop art "${key}" (CUSTOM in props.mjs).`);
  const layers = Array.isArray(def) ? def : [def];
  let defs = "", body = "", over = "";
  const emojis = [], cps = [];
  for (const [i, L] of layers.entries()) {
    if (typeof L === "string") { body += L; continue; }
    if (L.over) { over += L.over; continue; } // fine lines (hairs) drawn after the outline pass, so they stay thin
    const { cp, raw } = await fetchEmoji(L.e, cfg);
    emojis.push(L.e); cps.push(cp);
    const id = `pp-${key}-${i}`;
    let attrs = "";
    if (L.bite) {
      defs += `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-4" y="-4" width="44" height="44"><rect x="-4" y="-4" width="44" height="44" fill="#FFFFFF"/>${L.bite.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#000000"/>`).join("")}</mask>`;
      attrs += ` mask="url(#${id}m)"`;
    }
    if (L.clip) {
      defs += `<clipPath id="${id}c"><polygon points="${L.clip}"/></clipPath>`;
      attrs += ` clip-path="url(#${id}c)"`;
    }
    if (L.f) {
      defs += `<filter id="${id}f" color-interpolation-filters="sRGB">${FILTERS[L.f]}</filter>`;
      attrs += ` filter="url(#${id}f)"`;
    }
    body += `<g${L.t ? ` transform="${L.t}"` : ""}><g${attrs}>${inner(raw)}</g></g>`;
  }
  return { body: (defs ? `<defs>${defs}</defs>` : "") + body, emojis, cps, over };
}

// Resolve a name (+ variant) to 36x36 art. Accepts "name__b" as well as { name, variant }.
async function resolveArt(name, variant, cfg, { icon = false } = {}) {
  let v = variant ?? "a";
  const m = /^(.+)__([ab])$/.exec(name);
  if (m && CATALOG[m[1]]) [name, v] = [m[1], m[2]];
  const entry = CATALOG[name];
  let src;
  if (entry) {
    if (v !== "a" && v !== "b") throw new Error(`Prop "${name}" has variants a and b, not "${v}".`);
    src = icon ? entry.icon ?? entry.a : entry[v];
  } else if (/\p{Extended_Pictographic}/u.test(name)) {
    src = name; // a raw emoji works too
  } else {
    throw new Error(`Unknown prop/icon "${name}". Add it to CATALOG in pipeline/art/providers/procedural/props.mjs ({ a, b, tags }).`);
  }
  if (src.startsWith("custom:")) {
    const key = src.slice(7);
    const { body: raw0, emojis, cps, over: over0 } = await customBody(key, cfg);
    // a few custom drawings reach past the 36x36 box (straw, sound arcs, split halves): shrink them about the centre
    const shrink = (x) => (SHRINK.has(key) && x ? `<g transform="translate(18 18) scale(.86) translate(-18 -18)">${x}</g>` : x);
    const body = shrink(raw0), over = shrink(over0);
    return { body, over, emoji: null, cp: `custom:${key}`, custom: true, uses: emojis, usesCp: cps, variant: v };
  }
  const { cp, raw } = await fetchEmoji(src, cfg);
  return { body: inner(raw), emoji: src, cp, custom: false, uses: [src], usesCp: [cp], variant: v };
}

const licenseOf = (art) => (!art.custom ? "CC BY 4.0 (Twemoji)" : art.uses.length ? "ours, with Twemoji parts (CC BY 4.0)" : "ours");

// v1 API, kept: raw 36x36 SVG for a name (variant a).
export async function twemojiSvg(name, cfg) {
  const art = await resolveArt(name, "a", cfg);
  return { emoji: art.emoji, cp: art.cp, raw: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">${art.body}</svg>`, custom: art.custom };
}

const SHRINK = new Set(["dna_broken", "megaphone_loud", "cola_glass", "mug"]);

// Outlined prop: 36x36 art inside a padded viewBox; outline = dilated alpha, filled with ink.
export async function propSvg({ name, variant = "a", style, cfg }) {
  const art = await resolveArt(name, variant, cfg);
  const r = 1.15; // outline radius in Twemoji units (36 = prop size). ~7-8 px when a prop is ~0.22 of frame height
  const pad = 2.5;
  const ink = style.outline.color;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${36 + 2 * pad} ${36 + 2 * pad}" width="${(36 + 2 * pad) * 10}" height="${(36 + 2 * pad) * 10}">` +
    `<defs><filter id="o" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">` +
    `<feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/>` +
    `<feFlood flood-color="${ink}"/><feComposite in2="d" operator="in" result="outline"/>` +
    `<feMerge><feMergeNode in="outline"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
    `<g filter="url(#o)">${art.body}</g>${art.over ?? ""}</svg>`;
  return { svg, meta: { emoji: art.emoji, twemoji: art.cp, variant: art.variant, twemojiParts: art.usesCp, license: licenseOf(art), outlineUnits: r } };
}

export async function iconSvg({ name, cfg }) {
  const art = await resolveArt(name, "a", cfg, { icon: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="360" height="360">${art.body}${art.over ?? ""}</svg>`;
  return { svg, meta: { emoji: art.emoji, twemoji: art.cp, license: licenseOf(art) } };
}
