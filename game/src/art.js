// art.js — every visual is inline SVG drawn here: card icons, map icons,
// the Lantern-Keeper, and a silhouette per foe shape. Zero image assets,
// zero network; hue shifts make each foe read as its own creature.

const ICON_PATHS = {
  sword: "M6 18 L16 4 M13 3 l4 1 -1 4 M5 15 l4 4 M4 20 l3-3",
  shield: "M12 3 l7 3 v6 c0 4 -3 7 -7 9 c-4 -2 -7 -5 -7 -9 V6 Z",
  flame: "M12 3 c2 4 6 6 6 11 a6 6 0 1 1 -12 0 c0 -3 2 -5 3 -7 c1 2 2 3 3 3 c0 -3 0 -5 0 -7 Z",
  dart: "M4 20 L18 6 M14 4 l6 1 -1 6 M7 13 l4 4",
  wardflame: "M12 4 c2 3 5 5 5 9 a5 5 0 1 1 -10 0 c0 -4 3 -6 5 -9 Z M12 21 v-4",
  meteor: "M15 4 a5 5 0 1 1 -5 8 L4 20 M9 6 L4 4 M11 10 L5 10",
  twig: "M6 20 C9 14 13 8 19 4 M10 14 l-4 -1 M13 10 l-1 -4 M16 7 l-4 0",
  wick: "M12 3 v6 M9 21 h6 M10 21 v-8 h4 v8 M8 13 h8",
  lantern: "M9 4 h6 M10 4 v3 h4 V4 M8 7 h8 l1 12 H7 Z M12 19 v2 M10 11 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
  veil: "M5 5 C9 3 15 3 19 5 C18 12 17 17 12 21 C7 17 6 12 5 5 Z M9 10 h.1 M15 10 h.1",
  boot: "M7 3 v10 l8 4 v4 H5 v-4 l2 -2 Z",
  poker: "M5 19 L17 7 M17 7 l2 -3 M14 10 l3 3 M4 20 l3 -1 -1 -3",
  twin: "M8 4 c1 3 4 4 4 8 a4 4 0 1 1 -8 0 c0 -4 3 -5 4 -8 Z M16 8 c1 2 3 3 3 6 a3 3 0 1 1 -6 0 c0 -3 2 -4 3 -6 Z",
  eye: "M3 12 C6 6 10 4 12 4 c2 0 6 2 9 8 c-3 6 -7 8 -9 8 c-2 0 -6 -2 -9 -8 Z M12 9 a3 3 0 1 0 0 6 a3 3 0 1 0 0 -6",
  dim: "M12 4 a8 8 0 1 0 8 12 A9 9 0 0 1 12 4 Z",
  fist: "M7 11 V6 a2 2 0 0 1 4 0 V5 a2 2 0 0 1 4 0 v1 a2 2 0 0 1 4 2 v6 a7 7 0 0 1 -7 7 h-1 a7 7 0 0 1 -7 -7 v-3 a3 3 0 0 1 3 -3 Z",
  heart: "M12 20 C6 16 4 12 4 9 a4 4 0 0 1 8 -2 a4 4 0 0 1 8 2 c0 3 -2 7 -8 11 Z",
  smoke: "M6 18 a4 4 0 1 1 2 -7 a5 5 0 0 1 9 1 a4 4 0 1 1 1 6 Z",
  pyre: "M5 20 h14 M7 20 l3 -6 M17 20 l-3 -6 M12 4 c2 3 4 4 4 7 a4 4 0 1 1 -8 0 c0 -3 2 -4 4 -7 Z",
  bank: "M4 10 L12 4 l8 6 M6 10 v8 M10 10 v8 M14 10 v8 M18 10 v8 M4 20 h16",
  glow: "M12 5 a7 7 0 1 0 0 14 a7 7 0 1 0 0 -14 M12 2 v2 M12 20 v2 M2 12 h2 M20 12 h2",
  reprisal: "M5 5 l7 7 M19 5 l-7 7 M12 12 v8 M8 20 h8",
  wildfire: "M7 21 c-2 -5 1 -8 3 -11 c0 3 1 4 2 5 c1 -4 3 -7 6 -9 c-1 4 3 6 2 10 a7 7 0 1 1 -13 5 Z",
  finallantern: "M12 2 v3 M8 5 h8 l2 14 H6 Z M12 9 c1 2 3 3 3 5 a3 3 0 1 1 -6 0 c0 -2 2 -3 3 -5 Z",
  coin: "M12 4 a8 8 0 1 0 0 16 a8 8 0 1 0 0 -16 M12 7 v10 M15 9 c-1 -1 -5 -1 -5 1 c0 3 6 1 6 4 c0 2 -4 2 -6 1",
  skull: "M7 19 v-4 a7 7 0 1 1 10 0 v4 M9 19 v2 M13 19 v2 M17 19 v2 M9 12 h.1 M15 12 h.1",
  campfire: "M5 20 l14 -5 M19 20 L5 15 M12 4 c2 3 4 4 4 7 a4 4 0 1 1 -8 0 c0 -3 2 -4 4 -7 Z",
  mystery: "M9 9 a3 3 0 1 1 4 3 c-1 0 -1 1 -1 3 M12 19 h.1",
  chest: "M4 10 h16 v9 H4 Z M4 10 a8 5 0 0 1 16 0 M10 14 h4 v3 h-4 Z",
  crown: "M4 18 L3 8 l6 4 3 -7 3 7 6 -4 -1 10 Z M5 21 h14",
  coil: "M7 5 a5 3 0 1 0 10 0 a5 3 0 1 0 -10 0 M7 5 v7 a5 3 0 0 0 10 0 V5 M7 12 v7 a5 3 0 0 0 10 0 v-7",
  magnet: "M7 4 v8 a5 5 0 0 0 10 0 V4 M7 4 h4 v5 H7 Z M13 4 h4 v5 h-4 Z",
  vial: "M10 3 h4 M11 3 v5 l-4 9 a3 3 0 0 0 3 4 h4 a3 3 0 0 0 3 -4 l-4 -9 V3 M8 15 h8",
  kettle: "M6 11 h11 v6 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 Z M17 12 l4 -3 M9 11 a3 3 0 0 1 6 0",
  charge: "M13 2 L5 13 h6 l-2 9 9 -12 h-6 Z",
  summon: "M12 4 v10 M7 9 l5 -5 5 5 M5 20 h14 M8 16 h8",
  deck: "M7 4 h11 v16 H7 Z M4 7 v13 h3",
  discard: "M5 5 h14 M9 5 v14 M15 5 v14 M7 19 h10",
  exhaust: "M6 6 l12 12 M18 6 L6 18",
  energy: "M13 2 L5 13 h6 l-2 9 9 -12 h-6 Z",
  hp: "M12 20 C6 16 4 12 4 9 a4 4 0 0 1 8 -2 a4 4 0 0 1 8 2 c0 3 -2 7 -8 11 Z",
};

export function icon(name, size = 20, cls = "") {
  const path = ICON_PATHS[name] || ICON_PATHS.flame;
  return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}

// The Lantern-Keeper: hooded figure, raised lantern, ember cloak hem.
export function keeperArt(size = 190) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <defs><radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd98a" stop-opacity=".95"/>
      <stop offset="45%" stop-color="#ff9a3c" stop-opacity=".45"/>
      <stop offset="100%" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="100" cy="184" rx="52" ry="9" fill="#000" opacity=".45"/>
    <circle cx="148" cy="86" r="46" fill="url(#lampGlow)"/>
    <path d="M100 30 C74 44 64 78 60 128 L52 182 L148 182 L140 128 C136 78 126 44 100 30 Z" fill="#2e3a52"/>
    <path d="M100 30 C74 44 64 78 60 128 L56 164 C78 150 122 150 144 164 L140 128 C136 78 126 44 100 30 Z" fill="#3c4c6e"/>
    <path d="M52 182 L60 150 C84 164 116 164 140 150 L148 182 Z" fill="#c75b2a"/>
    <path d="M100 34 C84 44 78 60 80 78 C88 92 112 92 120 78 C122 60 116 44 100 34 Z" fill="#1c2436"/>
    <circle cx="91" cy="66" r="3.4" fill="#ffd98a"/><circle cx="109" cy="66" r="3.4" fill="#ffd98a"/>
    <path d="M84 92 C96 100 104 100 116 92 L112 118 C104 124 96 124 88 118 Z" fill="#e8a33d"/>
    <path d="M122 96 C134 90 140 84 144 74" stroke="#3c4c6e" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M148 58 v8 M138 66 h20 l3 34 h-26 Z" fill="#20293d" stroke="#e8a33d" stroke-width="3"/>
    <path d="M148 74 c4 5 7 7 7 12 a7 7 0 1 1 -14 0 c0 -5 3 -7 7 -12 Z" fill="#ffb347"/>
    <path d="M78 104 C68 116 64 130 66 144" stroke="#3c4c6e" stroke-width="12" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// One silhouette per foe shape, tinted by hue, glowing eyes, ember cracks.
const SHAPES = {
  rat: "M30 150 C28 112 58 88 96 92 L150 78 L172 96 L146 112 C158 132 150 156 124 164 L44 168 C34 166 30 160 30 150 Z M150 80 C158 58 176 50 186 56 C180 72 166 82 152 86 M44 160 C24 166 12 158 8 144",
  imp: "M100 44 C74 44 62 70 66 96 L52 160 L78 168 L92 128 L108 128 L122 168 L148 160 L134 96 C138 70 126 44 100 44 Z M70 58 L40 30 L58 76 M130 58 L160 30 L142 76",
  wraith: "M100 26 C68 26 54 58 58 96 L48 174 L72 156 L88 178 L102 156 L118 178 L132 154 L152 172 L142 96 C146 58 132 26 100 26 Z",
  thief: "M100 38 C78 38 66 58 68 84 L58 168 L142 168 L132 84 C134 58 122 38 100 38 Z M132 96 L170 74 M170 74 l6 18 M68 100 L38 128",
  golem: "M62 58 L138 58 L150 168 L50 168 Z M62 66 L30 120 L48 168 M138 66 L170 120 L152 168 M78 58 L84 34 L116 34 L122 58",
  serpent: "M56 168 C40 128 66 116 92 122 C122 128 116 96 96 84 C76 72 84 44 112 36 L150 30 L138 56 C118 58 110 72 122 88 C140 112 140 150 112 168 Z",
  knight: "M100 30 L128 44 L132 92 L146 168 L54 168 L68 92 L72 44 Z M132 84 L168 52 L176 60 L142 104 M68 84 L40 116 L58 168",
  witch: "M100 18 L138 66 L118 66 C130 92 136 128 142 168 L58 168 C64 128 70 92 82 66 L62 66 Z M136 110 L172 88",
  bell: "M100 24 C76 24 66 44 68 70 L54 140 L146 140 L132 70 C134 44 124 24 100 24 Z M44 140 h112 M84 158 a16 14 0 0 0 32 0",
  revenant: "M100 30 C76 30 64 54 68 84 L54 168 L146 168 L132 84 C136 54 124 30 100 30 Z M68 70 L34 34 M132 70 L166 34 M84 168 L92 120 M116 168 L108 120",
  colossus: "M54 44 L146 44 L158 168 L42 168 Z M54 60 L18 104 L36 168 M146 60 L182 104 L164 168 M76 44 L82 20 L118 20 L124 44",
  warden: "M100 22 C70 22 56 52 60 88 L46 172 L154 172 L140 88 C144 52 130 22 100 22 Z M60 64 L24 26 M140 64 L176 26 M100 88 L100 150 M76 118 h48",
};

export function foeArt(shape, hue, size = 190, boss = false) {
  const body = `hsl(${hue} 32% ${boss ? 30 : 34}%)`;
  const dark = `hsl(${hue} 38% 20%)`;
  const glow = `hsl(${(hue + 40) % 360} 95% 64%)`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <defs><radialGradient id="foeGlow${shape}" cx="50%" cy="62%" r="55%">
      <stop offset="0%" stop-color="${glow}" stop-opacity=".34"/>
      <stop offset="100%" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="100" cy="182" rx="58" ry="9" fill="#000" opacity=".5"/>
    <circle cx="100" cy="112" r="82" fill="url(#foeGlow${shape})"/>
    <path d="${SHAPES[shape] || SHAPES.wraith}" fill="${body}" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
    <path d="${SHAPES[shape] || SHAPES.wraith}" fill="none" stroke="${glow}" stroke-width="1.6"
      stroke-linejoin="round" opacity=".45" transform="translate(-3 -3)"/>
    <ellipse cx="100" cy="128" rx="30" ry="36" fill="${glow}" opacity=".16"/>
    <path d="M72 128 l14 -12 M118 140 l16 -16 M92 154 l10 -14" stroke="${glow}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
    <circle cx="86" cy="82" r="5" fill="${glow}"/><circle cx="114" cy="82" r="5" fill="${glow}"/>
    <path d="M88 100 q12 8 24 0" stroke="${glow}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M52 176 q10 -8 20 0 M128 176 q10 -8 20 0" stroke="${glow}" stroke-width="2.4" fill="none" opacity=".5"/>
    ${boss ? `<path d="M64 34 L78 12 L94 30 L106 8 L120 30 L136 12 L138 38 L62 38 Z" fill="#e8a33d" stroke="#8a5a16" stroke-width="3"/>` : ""}
  </svg>`;
}

export function emberPips(count, cap) {
  let pips = "";
  for (let i = 0; i < cap; i++) {
    pips += `<span class="pip ${i < count ? "lit" : ""}"></span>`;
  }
  return pips;
}
