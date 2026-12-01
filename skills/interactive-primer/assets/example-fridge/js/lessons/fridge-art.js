// The drawing: a top-freezer, frost-free household refrigerator cut through the
// middle and seen from the side. Door on the left, back on the right.
//
// MEASURED, NOT EYEBALLED. 1 unit = 2.5 mm, floor at y = 0, y runs up as negative.
// Model: 1700 mm tall, 600 mm deep cabinet + 60 mm door (typical 60 cm class
// top-mount: makers list 150-178 cm high, 60-66 cm wide, 60-67 cm deep).
//
//   cabinet shell        x -120..120 (600 mm), y -692..-12 (1700 mm with 30 mm feet)
//   foam walls           top 65 mm, freezer back 65 mm, fresh back 50 mm, floor 55 mm
//   divider (mullion)    60 mm, y -500..-476
//   freezer cavity       535 x 415 mm; evaporator chamber 75 mm deep behind a panel
//   fresh-food cavity    550 x 1105 mm, stepped over the machine room
//   machine room         250 x 240 mm, bottom rear, open to the back
//   compressor can       160 mm wide, 145 mm tall (a squat pot with a domed lid)
//   back coils           start 25 mm off the back panel, 920 mm tall
//   filter drier         25 x 85 mm; capillary tube drawn 3 mm wide (real bore 0.7 mm)
//
// ONE DECLARED LICENCE: the two coils are drawn turned side-on (their loops
// really run across the width of the cabinet, so a true side view would show
// only a column of tube ends). The legend says so on screen.

import { roundPath } from '../engine/iso.js';
import { through } from '../engine/draw.js';

const n1 = (n) => +n.toFixed(1);
const line = (pts, r = 5) => roundPath(pts, r, false);
const loop = (pts, r = 4) => roundPath(pts, r, true);
const box = (x0, y0, x1, y1, r = 4) => loop([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);

// ---------- Shell ----------
export const CAB = { front: -120, back: 120, top: -692, bottom: -12 };
export const ROOM = { x0: 20, x1: 120, y0: -108, y1: -12 }; // machine room
export const CABINET = loop([[-120, -692], [120, -692], [120, -108], [20, -108], [20, -12], [-120, -12]], 4);
export const DOOR_FREEZER = box(-146, -690, -122, -498, 5);
export const DOOR_FRESH = box(-146, -494, -122, -14, 5);
// Cavities reach the door's inner face; the walls end at the door seal.
export const FREEZER = loop([[-122, -666], [94, -666], [94, -500], [-122, -500]], 5);
export const FRESH = loop([[-122, -476], [100, -476], [100, -130], [-2, -130], [-2, -34], [-122, -34]], 5);
// Openings through the divider: cold air down at the back, return air up at the front.
export const SLOT_DOWN = box(40, -503, 52, -473, 1);
export const SLOT_UP = box(-84, -503, -72, -473, 1);

// ---------- Machine parts ----------
// Hermetic compressor: welded steel can, lower pot + domed lid, seam flange between.
export const CAN = 'M46 -18H98Q104 -18 104 -24V-44H106.5V-48.5H104C104 -66 92 -76 72 -76C52 -76 40 -66 40 -48.5H37.5V-44H40V-24Q40 -18 46 -18Z';
export const CAN_LIGHT = 'M47 -54C49 -65 57 -71 67 -72C59 -67 54 -61 53 -52Z M44 -40H50V-24H44Z';
export const CAN_SHADE = 'M104 -48C104 -64 96 -72 84 -75C92 -67 96 -58 96 -44V-20H104Z';
export const CAN_DETAIL = 'M40 -46.2H104';
export const DRIER = 'M163 -150H169Q171 -146 171 -142V-124Q171 -120 169 -116H163Q161 -120 161 -124V-142Q161 -146 163 -150Z';
export const FAN = 'M66 -652H74Q77 -652 77 -649V-643Q77 -640 74 -640H66Z M60 -660Q63.4 -660 63.4 -646Q63.4 -632 60 -632Q57.2 -632 57.2 -646Q57.2 -660 60 -660Z';
export const THERMO = box(-44, -476, 6, -458, 3);
export const EVAP_ZONE = box(64, -663, 94, -503, 3);
export const COND_ZONE = box(126, -578, 186, -186, 9);

// ---------- The loop, each stretch drawn the way the refrigerant flows ----------
// n straight runs between x = a and x = b joined by U-bends, starting at y0.
function serpentine(a, b, y0, n, pitch, fromB = true) {
  const r = Math.abs(pitch) / 2;
  let dir = fromB ? -1 : 1, y = y0, d = `M${fromB ? b : a} ${y}`, x = 0;
  for (let i = 0; i < n; i++) {
    x = dir < 0 ? a : b;
    d += `L${x} ${y}`;
    if (i < n - 1) { d += `A${r} ${r} 0 0 ${(dir > 0) === (pitch > 0) ? 1 : 0} ${x} ${n1(y + pitch)}`; y += pitch; }
    dir = -dir;
  }
  return { d, end: [x, y] };
}

const COND = serpentine(138, 160, -566, 24, 16);          // 24 runs down the back: ends at (160, -198)
const EVAP = serpentine(72, 86, -512, 12, -10);           // 12 runs up behind the freezer panel: ends at (86, -622)

export const PIPES = {
  // 1. hot gas: out of the compressor, up the outside of the back to the top of the coils
  discharge: line([[104, -36], [180, -36], [180, -566], [160, -566]], 6),
  // 2. condenser: gas gives up heat and turns to liquid on the way down
  condenser: COND.d,
  // 3. liquid line into the filter drier
  liquid: `M${COND.end[0]} ${COND.end[1]}Q166 -198 166 -190V-150`,
  // 4. capillary tube: spare length coiled beside the drier, then up inside the back wall foam
  capillary: 'M166 -116V-106a6 6 0 1 1 -12 0a6 6 0 1 1 12 0a8.5 8.5 0 1 1 -17 0a8.5 8.5 0 1 1 17 0'
    + line([[166, -106], [166, -96], [112, -96], [112, -512], [92, -512]], 5).replace(/^M[^L]+/, ''),
  // 5. evaporator: liquid boils on the way up
  evaporator: `M92 -512${EVAP.d.replace(/^M/, 'L')}V-628`,
  // 6. suction line: cold gas from the accumulator down inside the back wall to the compressor
  suction: line([[86, -646], [86, -656], [106, -656], [106, -90], [58, -90], [58, -73]], 5),
};
export const LOOP_ORDER = ['discharge', 'condenser', 'liquid', 'capillary', 'evaporator', 'suction'];

// Cold air: thrown forward by the fan, round the freezer and back through the coil;
// a share drops through the divider, falls down the back of the fresh-food space
// and returns up the front.
export const AIR = {
  freezer: line([[55, -646], [-84, -646], [-84, -508], [79, -508], [79, -634]], 12),
  fresh: line([[46, -508], [46, -456], [92, -456], [92, -143], [-78, -143], [-78, -508]], 12),
};
// Control wire from the thermostat to the compressor's relay, inside the foam.
export const WIRE = line([[6, -467], [116, -467], [116, -101], [33, -101], [33, -40]], 4);

// ---------- Fittings: what makes it a fridge and not a box ----------
const SHELVES = [-390, -300, -210];
const BINS = [[-410, 14], [-310, 14], [-205, 16], [-62, 30]]; // door bins: floor y, lip height

export function fittings() {
  const glass = SHELVES.map((y) => `<rect class="fr-glass" x="-70" y="${y}" width="154" height="2.6" rx="1"/><rect class="fr-trim" x="-71.5" y="${y - 0.8}" width="3" height="4.2" rx="1"/>`).join('');
  const bins = BINS.map(([y, lip]) => `<path class="fr-plastic" d="M-122 ${y}H-88Q-86 ${y} -86 ${y - 2}V${y - lip}"/>`).join('');
  const wire = Array.from({ length: 12 }, (_, i) => `<circle class="fr-rod" cx="${-72 + i * 11.5}" cy="-580" r="1"/>`).join('');
  // Evaporator fins: thin aluminium plates the tube passes through.
  let fins = '';
  for (let x = 67; x <= 91; x += 3) fins += `M${x} -627V-507`;
  // Wire-on-tube condenser: the vertical wires that make the black grille on the back of a fridge.
  let wires = '';
  for (const x of [142, 149, 156]) wires += `M${x} -574V-190`;
  return `
    <path class="fr-hole" d="${SLOT_DOWN}"/><path class="fr-hole" d="${SLOT_UP}"/>
    <path class="fr-gasket" d="M-122.6 -690h3.2v24h-3.2z M-122.6 -503h3.2v6h-3.2z M-122.6 -493h3.2v17h-3.2z M-122.6 -34h3.2v20h-3.2z"/>
    <path class="fr-handle" d="${box(-161, -562, -155, -508, 3)} M-155 -556h9v4h-9z M-155 -518h9v4h-9z"/>
    <path class="fr-handle" d="${box(-161, -484, -155, -396, 3)} M-155 -478h9v4h-9z M-155 -406h9v4h-9z"/>
    <path class="fr-foot" d="M-106 -12h10v5h3v7h-16v-7h3z"/><circle class="fr-foot" cx="96" cy="-6.5" r="6.5"/><circle class="fr-hub" cx="96" cy="-6.5" r="1.6"/>
    <path class="fr-plate" d="M20 -15H122V-11H20Z"/><path class="fr-rubber" d="M52 -18h8v3h-8z M88 -18h8v3h-8z"/>
    <path class="fr-relay" d="${box(27, -40, 39.5, -22, 1.5)}"/>
    <path class="fr-bracket" d="M120 -562h20v2.4h-20z M120 -204h20v2.4h-20z"/>
    <path class="fr-wires" d="${wires}"/>
    ${glass}${bins}
    <path class="fr-plastic" d="M-122 -530H-96Q-94 -530 -94 -532V-542"/>
    <path class="fr-rodline" d="M-76 -580H56"/>${wire}
    <path class="fr-drawer" d="${box(-74, -116, -8, -38, 4)}"/><rect class="fr-glass" x="-76" y="-121.5" width="74" height="2.6" rx="1"/>
    <path class="fr-panel" d="M61.6 -630h2.8v120h-2.8z M61.6 -666h2.8v4h-2.8z"/>
    <path class="fr-fins" d="${fins}"/>
    <path class="fr-tank" d="${box(82, -646, 90, -628, 3.5)}"/>
    <path class="fr-lamp" d="M-58 -476h10v5q-5 4 -10 0z"/>`;
}

// ---------- Food: side views, real shapes, quiet colours ----------
function bottle(x, base, w, h, cls) {
  const cx = x + w / 2, nw = w * 0.36, sh = base - h * 0.62, top = base - h;
  return `<path class="fd ${cls}" d="M${x + 2} ${base}H${x + w - 2}Q${x + w} ${base} ${x + w} ${base - 2}V${n1(sh)}C${x + w} ${n1(sh - h * 0.14)} ${n1(cx + nw / 2)} ${n1(sh - h * 0.1)} ${n1(cx + nw / 2)} ${n1(top + h * 0.12)}V${n1(top + 3)}H${n1(cx - nw / 2)}V${n1(top + h * 0.12)}C${n1(cx - nw / 2)} ${n1(sh - h * 0.1)} ${x} ${n1(sh - h * 0.14)} ${x} ${n1(sh)}V${base - 2}Q${x} ${base} ${x + 2} ${base}Z"/>
    <rect class="fd fd-cap" x="${n1(cx - nw / 2 - 0.7)}" y="${n1(top)}" width="${n1(nw + 1.4)}" height="4" rx="1"/>
    <rect class="fd-label" x="${x + 0.6}" y="${n1(base - h * 0.46)}" width="${w - 1.2}" height="${n1(h * 0.24)}"/>`;
}
const jar = (x, base, w, h, cls) => `<rect class="fd ${cls}" x="${x}" y="${base - h + 4}" width="${w}" height="${h - 4}" rx="3"/><rect class="fd fd-cap" x="${x - 0.8}" y="${base - h}" width="${w + 1.6}" height="5" rx="1.2"/><rect class="fd-label" x="${x + 0.6}" y="${n1(base - h * 0.6)}" width="${w - 1.2}" height="${n1(h * 0.32)}"/>`;
const carton = (x, base, w, h, cls) => `<path class="fd ${cls}" d="M${x} ${base}V${base - h + 12}L${x + w / 2} ${base - h + 2}L${x + w} ${base - h + 12}V${base}Z"/><path class="fd ${cls}" d="M${x + w / 2 - 1.4} ${base - h + 2.4}V${base - h - 3}h2.8V${base - h + 2.4}"/><rect class="fd-label" x="${x + 0.6}" y="${n1(base - h * 0.55)}" width="${w - 1.2}" height="${n1(h * 0.26)}"/>`;
const pack = (x, base, w, h, cls) => `<rect class="fd ${cls}" x="${x}" y="${base - h}" width="${w}" height="${h}" rx="1.6"/>`;
const pot = (x, base, w, h) => `<path class="fd fd-steel" d="M${x} ${base - h + 6}H${x + w}V${base - 5}Q${x + w} ${base} ${x + w - 5} ${base}H${x + 5}Q${x} ${base} ${x} ${base - 5}Z"/>
  <path class="fd fd-steel" d="M${x - 1.5} ${base - h + 6}Q${x + w / 2} ${base - h - 4} ${x + w + 1.5} ${base - h + 6}Z"/><rect class="fd fd-cap" x="${x + w / 2 - 3}" y="${base - h - 3.4}" width="6" height="3.4" rx="1.4"/>
  <path class="fd fd-cap" d="M${x} ${base - h + 11}h-6v3h6z M${x + w} ${base - h + 11}h6v3h-6z"/>`;
const apple = (cx, cy, r, cls = 'fd-red') => `<path class="fd ${cls}" d="M${cx} ${n1(cy - r * 0.82)}C${n1(cx + r * 0.9)} ${n1(cy - r * 1.25)} ${n1(cx + r * 1.25)} ${n1(cy + r * 0.2)} ${n1(cx + r * 0.55)} ${n1(cy + r * 0.92)}Q${cx} ${n1(cy + r * 1.1)} ${n1(cx - r * 0.55)} ${n1(cy + r * 0.92)}C${n1(cx - r * 1.25)} ${n1(cy + r * 0.2)} ${n1(cx - r * 0.9)} ${n1(cy - r * 1.25)} ${cx} ${n1(cy - r * 0.82)}Z"/><path class="fd-stem" d="M${cx} ${n1(cy - r * 0.8)}q1 -4 3.4 -5.6"/>`;
function lettuce(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, k = r * (i % 2 ? 0.86 : 1.06); pts.push([n1(cx + Math.cos(a) * k), n1(cy + Math.sin(a) * k * 0.86)]); }
  return `<path class="fd fd-green" d="${through(pts, { closed: true })}"/><path class="fd-vein" d="M${cx - r * 0.5} ${cy + r * 0.3}Q${cx} ${cy - r * 0.2} ${cx + r * 0.5} ${cy - r * 0.4} M${cx - r * 0.2} ${cy + r * 0.6}Q${cx + r * 0.1} ${cy + r * 0.1} ${cx + r * 0.6} ${cy + r * 0.1}"/>`;
}
const eggs = (x, base, w) => `<path class="fd fd-card" d="M${x} ${base}V${base - 7}H${x + w}V${base}Z"/>${Array.from({ length: 4 }, (_, i) => `<path class="fd fd-egg" d="M${n1(x + 2 + i * (w - 4) / 4)} ${base - 7}q${n1((w - 4) / 8)} -11 ${n1((w - 4) / 4)} 0z"/>`).join('')}`;
const cheese = (x, base, w, h) => `<path class="fd fd-yellow" d="M${x} ${base}H${x + w}V${base - h}Z"/><circle class="fd-hole" cx="${x + w * 0.7}" cy="${base - h * 0.3}" r="1.8"/><circle class="fd-hole" cx="${x + w * 0.86}" cy="${base - h * 0.62}" r="1.2"/>`;
const tub = (x, base, w, h, cls) => `<path class="fd ${cls}" d="M${x + 3} ${base}H${x + w - 3}L${x + w} ${base - h + 4}H${x}Z"/><rect class="fd fd-cap" x="${x - 1}" y="${base - h}" width="${w + 2}" height="4.4" rx="1.4"/>`;
const tray = (x, base, w) => `<path class="fd fd-ice" d="M${x} ${base - 8}H${x + w}L${x + w - 2} ${base}H${x + 2}Z"/><path class="fd-vein" d="${Array.from({ length: 5 }, (_, i) => `M${n1(x + (w / 6) * (i + 1))} ${base - 8}V${base - 1}`).join('')}"/>`;
const bag = (x, base, w, h) => `<path class="fd fd-green" d="${through([[x + 2, base], [x + w - 2, base], [x + w, base - h * 0.5], [x + w - 3, base - h + 3], [x + w * 0.5, base - h], [x + 3, base - h + 3], [x, base - h * 0.5]], { closed: true })}"/><path class="fd-vein" d="M${x + 3} ${base - h + 5}H${x + w - 3}"/>`;

export function food() {
  return [
    // freezer: floor at -500, wire shelf at -580, door bin at -530
    tub(-66, -500, 30, 26, 'fd-cream'), pack(-26, -500, 50, 10, 'fd-card'), pack(-22, -510, 44, 10, 'fd-blue'),
    tray(-62, -581, 44), bag(-6, -581, 40, 28), pack(-118, -530, 20, 22, 'fd-card'),
    // fresh food: glass shelves at -390, -300, -210
    jar(-42, -390, 18, 32, 'fd-red'), jar(-16, -390, 16, 24, 'fd-yellow'), pot(22, -390, 44, 30),
    carton(-56, -300, 24, 54, 'fd-milk'), cheese(-14, -300, 36, 20), eggs(34, -300, 42),
    pot(-48, -210, 56, 40), jar(28, -210, 18, 34, 'fd-green'),
    // crisper drawer
    lettuce(-55, -56, 15), apple(-28, -50, 11), apple(-20, -70, 10, 'fd-green'), apple(-40, -82, 9.5),
    // door bins
    pack(-116, -410, 22, 9, 'fd-yellow'),
    jar(-118, -310, 13, 26, 'fd-yellow'), jar(-102, -310, 13, 22, 'fd-red'),
    bottle(-119, -205, 14, 58, 'fd-glass'), bottle(-103, -205, 14, 50, 'fd-amber'),
    bottle(-120, -62, 16, 104, 'fd-milk'), bottle(-103, -62, 15, 90, 'fd-orange'),
  ].join('');
}

// ---------- Heat: wavy arrows, drawn from where heat leaves to where it arrives ----------
/** One wavy arrow from (x, y), `len` long, heading `deg` degrees (0 = right, 90 = down); `k` shrinks the whole arrow. */
export function wave(x, y, len, deg, amp = 5, k = 1) {
  const half = (len - 10) / 3;
  let d = 'M0 0';
  for (let i = 0; i < 3; i++) d += `q${n1(half / 2)} ${i % 2 ? amp : -amp} ${n1(half)} 0`;
  d += `L${n1(len - 7)} 0`;
  return `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${k})"><path class="heat__line" d="${d}"/><path class="heat__head" d="M${n1(len - 9)} -4.6L${len} 0L${n1(len - 9)} 4.6Z"/></g>`;
}
export const heat = (arrows) => ({ layer: 1.5, size: null, cls: 'heat', markup: arrows.map((a) => wave(...a)).join('') });
