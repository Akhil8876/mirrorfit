// Flat 409 – "Quiet Warmth", a Japandi 3-bedroom flat.
// Source: the Studio Craft design concept book v2 (Nov 2026) and the Flat 409 preliminary estimate.
// The book has no CAD file, so the plan below is rebuilt from its clear internal room sizes (p.2)
// and the furnished plan (p.7). Sizes match the book within ~100 mm, as the book itself notes.

import type { Floor, Item, Project, Room, StyleRef, Vec2 } from './types';
import type { CatalogItem, Spec } from './catalog';
import { roomEdges } from './measure';
import { planWriter, drawWalls, type SampleWall, type SampleOpening } from './sample';
import { parseDxf } from './dxf';
import { importDxf } from './detect';
import { generateRoomOptions } from './generator';
import { themeById } from './themes';
import { buildCatalog } from './catalog';
import { checkRoom } from './rules';
import { createProject, makeVersion } from './project';
import { uid, nowIso } from './util';
import { add, angleOf, bbox, centroid, dist, mul, polygonArea, pointInPolygonTol } from './geom';

const X1 = 3412.5, X2 = 4847.5, X3 = 6272.5, XE = 9640, XM = 4482.5, XK = 6647.5, XS3 = 11602.5;
const YU = 1482.5, YMB = 2002.5, YH1 = 3752.5, YH2 = 7427.5, YBB = 8717.5, YF = 11302.5, YN = 13405;

export const F409_WALLS: SampleWall[] = [
  { a: { x: 0, y: 0 }, b: { x: XE, y: 0 }, t: 230 }, // 0 south (master, bath, utility)
  { a: { x: XE, y: 0 }, b: { x: XE, y: YN }, t: 230 }, // 1 east
  { a: { x: XE, y: YN }, b: { x: 0, y: YN }, t: 230 }, // 2 north (sit-out parapet)
  { a: { x: 0, y: YN }, b: { x: 0, y: 0 }, t: 230 }, // 3 west (main door)
  { a: { x: 0, y: YF }, b: { x: XE, y: YF }, t: 230 }, // 4 front facade to sit-outs
  { a: { x: XE, y: YH1 }, b: { x: XS3, y: YH1 }, t: 230 }, // 5 side sit-out
  { a: { x: XS3, y: YH1 }, b: { x: XS3, y: YH2 }, t: 230 }, // 6
  { a: { x: XS3, y: YH2 }, b: { x: XE, y: YH2 }, t: 230 }, // 7
  { a: { x: 0, y: YH1 }, b: { x: XE, y: YH1 }, t: 115 }, // 8 hall / back band
  { a: { x: 0, y: YH2 }, b: { x: X1, y: YH2 }, t: 115 }, // 9 hall / bedroom 3
  { a: { x: X3, y: YH2 }, b: { x: XE, y: YH2 }, t: 115 }, // 10 hall / guest bedroom
  { a: { x: X1, y: YH2 }, b: { x: X1, y: YN }, t: 115 }, // 11
  { a: { x: X3, y: YH2 }, b: { x: X3, y: YN }, t: 115 }, // 12
  { a: { x: X1, y: YBB }, b: { x: X3, y: YBB }, t: 115 }, // 13 bath fronts
  { a: { x: X2, y: YBB }, b: { x: X2, y: YF }, t: 115 }, // 14 between baths
  { a: { x: XM, y: 0 }, b: { x: XM, y: YH1 }, t: 115 }, // 15 master / bath + passage
  { a: { x: XK, y: 0 }, b: { x: XK, y: YH1 }, t: 115 }, // 16 passage / kitchen
  { a: { x: XM, y: YMB }, b: { x: XK, y: YMB }, t: 115 }, // 17 master bath / passage
  { a: { x: XK, y: YU }, b: { x: XE, y: YU }, t: 115 }, // 18 utility / kitchen
];

export const F409_OPENINGS: SampleOpening[] = [
  { wall: 3, at: YN - 6900, w: 1000, kind: 'door', hinge: 'a', side: 1 }, // main entrance into the foyer
  { wall: 3, at: YN - 5200, w: 1500, kind: 'window' }, // drawing room
  { wall: 3, at: YN - 9400, w: 1500, kind: 'window' }, // bedroom 3
  { wall: 3, at: YN - 1900, w: 1200, kind: 'window' }, // master
  { wall: 0, at: 2250, w: 1500, kind: 'window' }, // master
  { wall: 0, at: 5565, w: 600, kind: 'window' }, // master bath ventilator
  { wall: 0, at: 8140, w: 1200, kind: 'window' }, // utility
  { wall: 1, at: 2600, w: 1000, kind: 'window' }, // kitchen
  { wall: 1, at: 9400, w: 1500, kind: 'window' }, // guest
  { wall: 1, at: 5590, w: 1600, kind: 'door', hinge: 'a', side: 1 }, // sliding door to side sit-out
  { wall: 4, at: 1735, w: 1600, kind: 'door', hinge: 'a', side: 1 }, // bedroom 3 → sit-out 1
  { wall: 4, at: 7950, w: 1600, kind: 'door', hinge: 'b', side: 1 }, // guest → sit-out 2
  { wall: 4, at: 4130, w: 600, kind: 'window' }, // children's bath ventilator
  { wall: 4, at: 5560, w: 600, kind: 'window' }, // guest bath ventilator
  { wall: 8, at: 3700, w: 900, kind: 'door', hinge: 'b', side: -1 }, // master
  { wall: 8, at: 5565, w: 1400, kind: 'opening' }, // crockery passage
  { wall: 8, at: 8150, w: 1500, kind: 'opening' }, // kitchen over the raised granite counter
  { wall: 15, at: 1000, w: 750, kind: 'door', hinge: 'a', side: -1 }, // master bath
  { wall: 16, at: 2900, w: 800, kind: 'door', hinge: 'b', side: -1 }, // kitchen from passage
  { wall: 18, at: 1400, w: 750, kind: 'door', hinge: 'a', side: -1 }, // utility
  { wall: 9, at: 2900, w: 900, kind: 'door', hinge: 'b', side: 1 }, // bedroom 3
  { wall: 10, at: 600, w: 900, kind: 'door', hinge: 'a', side: 1 }, // guest
  { wall: 13, at: 700, w: 750, kind: 'door', hinge: 'a', side: 1 }, // children's bath
  { wall: 13, at: 2160, w: 750, kind: 'door', hinge: 'b', side: 1 }, // guest bath
];

export const F409_LABELS: { text: string; pos: Vec2 }[] = [
  { text: 'LIVING / DINING', pos: { x: 2500, y: 5600 } },
  { text: 'KITCHEN', pos: { x: 8100, y: 2600 } },
  { text: 'UTILITY', pos: { x: 8100, y: 800 } },
  { text: 'MASTER BEDROOM', pos: { x: 2250, y: 1900 } },
  { text: 'MASTER BATH', pos: { x: 5565, y: 1000 } },
  { text: 'CROCKERY PASSAGE', pos: { x: 5565, y: 2900 } },
  { text: 'BEDROOM 3', pos: { x: 1700, y: 9400 } },
  { text: "CHILDREN'S BATH", pos: { x: 4130, y: 10000 } },
  { text: 'GUEST BATH', pos: { x: 5560, y: 10000 } },
  { text: 'GUEST BEDROOM', pos: { x: 7950, y: 9400 } },
  { text: 'SIT-OUT 1', pos: { x: 1700, y: 12350 } },
  { text: 'SIT-OUT 2', pos: { x: 7950, y: 12350 } },
  { text: 'SIT-OUT 3', pos: { x: 10620, y: 5590 } },
  { text: 'SERVICE PLATFORM', pos: { x: 4840, y: 12350 } },
];

export function buildFlat409Dxf(): string {
  const w = planWriter();
  drawWalls(w, F409_WALLS, F409_OPENINGS);
  const cols: [number, number, number, number][] = [[-115, -115, 1, 1], [XE + 115, -115, -1, 1], [XE + 115, YN + 115, -1, -1], [-115, YN + 115, 1, -1]];
  for (const [x, y, sx, sy] of cols) w.poly('S-COLS', [{ x, y }, { x: x + sx * 380, y }, { x: x + sx * 380, y: y + sy * 380 }, { x, y: y + sy * 380 }], true);
  for (const l of F409_LABELS) w.text('A-ANNO-TEXT', l.pos, 180, l.text, 0, true);
  w.text('A-ANNO-TEXT', { x: XE / 2, y: -900 }, 220, 'FLAT 409 - OPTION 01 - 3 BEDROOM', 0, true);
  return w.toString();
}

// ---- design intent from the concept book --------------------------------

const PALETTES: { name: string; colors: [string, string][]; tags: string[] }[] = [
  { name: 'Base – walls, ceilings, large surfaces (≈70 %)', colors: [['Washi White', '#F3EFE8'], ['Rice Paper', '#E9E2D6'], ['Oat Greige', '#D6C9B9'], ['Sand Linen', '#C2B29A'], ['Stone Grey', '#CFC8BC']], tags: ['light & airy', 'matte', 'white walls'] },
  { name: 'Wood – joinery, furniture, doors (≈20 %)', colors: [['Natural Oak', '#C49A6C'], ['Smoked Walnut', '#6B4A33']], tags: ['warm wood', 'walnut'] },
  { name: 'Anchor & accent – sparingly (≈10 %)', colors: [['Sumi Charcoal', '#34312D'], ['Moss', '#7C8466'], ['Sage Mist', '#A9AD91'], ['Kiln Clay', '#B07A5A'], ['Aged Bronze', '#A8865A']], tags: ['sage velvet', 'brushed bronze', 'greenery'] },
];

function swatchThumb(colors: [string, string][]): string {
  const w = 260 / colors.length;
  const rects = colors.map(([, c], i) => `<rect x="${i * w}" y="0" width="${w + 1}" height="195" fill="${c}"/>`).join('');
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="195">${rects}</svg>`);
}

/** Finish schedule (book p.15) mapped to catalog finishes. */
const FINISH: Record<string, { floor: string; wall: string; accent?: string; skirting: string; cove: boolean; joinery?: string }> = {
  living: { floor: 'fl-marble-porcelain', wall: 'pt-washi', accent: 'wp-fluted-white', skirting: 'sk-tile', cove: true, joinery: 'ven-walnut' },
  kitchen: { floor: 'fl-marble-porcelain', wall: 'pt-washi', skirting: '', cove: false, joinery: 'ven-walnut' },
  'master bedroom': { floor: 'fl-marble-porcelain', wall: 'pt-washi', accent: 'wp-wave-fluted', skirting: 'sk-tile', cove: true, joinery: 'ven-walnut' },
  'guest bedroom': { floor: 'fl-marble-porcelain', wall: 'pt-washi', accent: 'wp-grid-greige', skirting: 'sk-tile', cove: true, joinery: 'lam-greige' },
  'bedroom 3': { floor: 'fl-marble-porcelain', wall: 'pt-washi', accent: 'wp-limewash-grey', skirting: 'sk-tile', cove: true, joinery: 'lam-greige' },
  passage: { floor: 'fl-marble-porcelain', wall: 'pt-washi', skirting: 'sk-tile', cove: true, joinery: 'ven-walnut' },
  toilet: { floor: 'fl-dark-stone', wall: 'wt-stone-1200', skirting: '', cove: false, joinery: 'ven-walnut' },
  utility: { floor: 'fl-dark-stone', wall: 'pt-washi', skirting: '', cove: false, joinery: 'lam-greige' },
  balcony: { floor: 'fl-wpc-teak', wall: 'pt-washi', skirting: '', cove: false },
};

function finishKey(r: Room): string {
  const n = r.name.toLowerCase();
  if (FINISH[n]) return n;
  return r.type === 'living' || r.type === 'dining' ? 'living' : r.type in FINISH ? r.type : 'passage';
}

/** Rates from the Flat 409 estimate workbook (indicative, to be replaced with vendor quotes). */
const RATES: Record<string, number> = {
  'kitchen-base': 2400, 'kitchen-wall': 1900, 'tall-unit': 2600, 'wardrobe-hinged': 1900, 'wardrobe-sliding': 2400,
  'sofa-l': 165000, armchair: 42000, 'bed-king': 95000, 'bed-queen': 78000, 'tv-unit': 4400, 'tv-panel-bed': 2000,
  'pooja-unit': 4500, 'bar-unit': 2700, wc: 32000, basin: 35000, shower: 26000, sink: 36000, 'side-table': 16000, curtains: 33000,
  'sk-tile': 70, 'cl-gypsum': 120, 'cl-paint': 26,
};

const S = (brand: string, series: string, grade: string, warranty?: string, care?: string): Spec => ({ brand, series, grade, warranty, care });
type V3 = Omit<CatalogItem, 'tier' | 'unit' | 'kind'> & Partial<Pick<CatalogItem, 'tier' | 'unit' | 'kind'>>;
const v3 = (c: V3): CatalogItem => ({ tier: 'premium', unit: 'each', kind: 'sku', ...c });

/** Pieces that appear in the Studio Craft renders (Dec 2026) but not in the concept book. */
export const F409_V3_CATALOG: CatalogItem[] = [
  v3({ id: 'sofa-cum-bed', name: 'Sofa-cum-bed, oatmeal bouclé, pull-out', category: 'sofa-bed', trade: 'furniture', sku: 'SOF-BED-2100', w: 2100, d: 950, h: 800, rate: 85000, rooms: ['bedroom', 'study'], clearance: 600, color: '#e6dccb', spec: S('Catalog', 'Sofa-cum-bed', 'Hardwood frame, pull-out deck opening to 1900 mm, bouclé, walnut-trimmed arm', '3 years', 'Vacuum weekly; spot clean only.') }),
  v3({ id: 'study-wardrobe-wall', name: 'Twin tall wardrobes with central lit study desk', category: 'wardrobe', trade: 'carpentry', kind: 'custom-joinery', joinery: true, unit: 'sqft-front', w: 3000, d: 600, h: 2700, minW: 2400, maxW: 3600, module: 300, rate: 2000, rooms: ['bedroom', 'study'], clearance: 900, color: '#d6c9b9', spec: S('Firm approved make', 'BWP plywood + greige matt laminate', 'IS 710 BWP, oak band through both wardrobes, 1100 mm study desk with walnut back panel, overhead units, LED-lit shelf', '10 years carcass') }),
  v3({ id: 'console-beaded', name: 'Black beaded console with slim mirror', category: 'console', trade: 'furniture', sku: 'CON-BEAD-700', w: 700, d: 250, h: 850, rate: 26000, color: '#34312d', spec: S('Catalog', 'Beaded console', 'Turned black beads with walnut ends, walnut shelf, slim rounded mirror above') }),
  v3({ id: 'foyer-wash-counter', name: 'Foyer wash counter: charcoal floating vanity, travertine basin', category: 'basin-counter', trade: 'plumbing', kind: 'custom-joinery', joinery: true, w: 1800, d: 500, h: 500, elev: 350, rate: 145000, wallMounted: true, color: '#3a3733', spec: S('Firm approved make', 'Floating vanity', 'Charcoal suede-finish shutters with bronze dots, honed travertine top with integrated trough basin, brushed bronze tap, wavy mirror and twin glass globe pendants', '5 years', 'Seal travertine yearly; wipe dry after use.') }),
  v3({ id: 'dining-oval-6', name: 'Oval travertine dining table + 6 bouclé chairs', category: 'dining', trade: 'furniture', sku: 'DIN-OV-1800', w: 1800, d: 2100, h: 750, rate: 260000, tier: 'luxury', rooms: ['living', 'dining'], clearance: 750, color: '#d9cdb8', spec: S('Catalog', 'Oval travertine on walnut pedestal', 'Honed travertine 1800 × 1000, conical walnut pedestal, 6 bouclé chairs with sculpted walnut backs', '2 years', 'Seal travertine yearly.') }),
  v3({ id: 'nesting-tables', name: 'Nesting coffee tables, white marble + black', category: 'coffee-table', trade: 'furniture', sku: 'CT-NEST-2', w: 900, d: 800, h: 400, rate: 38000, low: true, color: '#efece6', spec: S('Catalog', 'Nesting tables', 'White marble top on bronze fluted base, black top on black fluted base') }),
  v3({ id: 'floor-lamp', name: 'Brass double-cone floor lamp', category: 'lamp', trade: 'decor', sku: 'LMP-FL-CONE', w: 350, d: 350, h: 1600, rate: 24000, color: '#b08d57', spec: S('Catalog', 'Floor lamp', 'Brushed brass, two opal cones, 2700 K') }),
  v3({ id: 'art-triptych', name: 'Abstract triptych, black and cream', category: 'art', trade: 'decor', sku: 'ART-TRI-1500', w: 1500, d: 40, h: 900, elev: 1450, rate: 35000, wallMounted: true, color: '#2b2a27', spec: S('Artist commission', 'Textured canvas triptych', '3 panels, black frames') }),
  v3({ id: 'art-canvas', name: 'Large abstract canvas, teal and gold', category: 'art', trade: 'decor', sku: 'ART-CAN-900', w: 900, d: 40, h: 1300, elev: 1000, rate: 28000, wallMounted: true, color: '#6f9a9a', spec: S('Artist commission', 'Textured canvas', 'Gold-leaf detail, black float frame') }),
  v3({ id: 'dresser-ledge', name: 'Floating walnut dresser ledge in the lit niche', category: 'dresser', trade: 'carpentry', kind: 'custom-joinery', joinery: true, w: 900, d: 450, h: 150, elev: 750, rate: 42000, wallMounted: true, color: '#6b4a33', spec: S('Firm approved make', 'Walnut veneer ledge', 'Floating ledge with drawer, tall arched mirror, LED-lit shelves above') }),
  v3({ id: 'pouf', name: 'Rust velvet pouf', category: 'stool', trade: 'decor', sku: 'POUF-RST', w: 450, d: 450, h: 450, rate: 9000, color: '#8a4a2e', spec: S('Catalog', 'Pouf', 'Rust velvet, solid base') }),
  v3({ id: 'tall-oven-unit', name: 'Tall unit with built-in oven and microwave', category: 'kitchen-tall', trade: 'carpentry', kind: 'custom-joinery', joinery: true, w: 600, d: 600, h: 2150, rate: 68000, color: '#6b4a33', spec: S('Firm approved make', 'Appliance tower', 'BWP ply, walnut-grain HPL, housings for built-in oven and microwave, pantry pull-out above', '10 years carcass') }),
  v3({ id: 'tv-console-oak', name: 'Floating oak TV console', category: 'tv-unit', trade: 'carpentry', kind: 'custom-joinery', joinery: true, w: 1500, d: 400, h: 300, elev: 450, rate: 32000, wallMounted: true, low: true, color: '#c49a6c', spec: S('Firm approved make', 'Oak veneer console', 'Wall-hung, push-to-open drawers, cable channel') }),
];

export function createFlat409Project(user = 'Designer'): { project: Project; underlays: Record<string, import('./types').Underlay> } {
  const p = createProject('Flat 409 – Quiet Warmth (Japandi)', user);
  p.client = { name: 'Mr. Akhil Katkam', phone: '', email: '' };
  p.address = 'Flat 409 · Option 01 · 3 bedroom';
  p.theme = 'japandi';
  p.prompt = 'Japandi, quiet warmth: walnut and greige joinery, handle-less grooved shutters, sage velvet and bouclé, travertine and white marble tops, olive kit-kat tile, cove light on every ceiling, lit niches, matt finishes everywhere, no gloss, one tall storage wall per room';
  p.brief = { ...p.brief, familySize: 4, members: 'Family of four (to confirm with client)', mustHaves: ['pooja', 'bar', 'tv', 'study', 'dining', 'dresser', 'shoe'], storage: 'high', budgetBand: 'premium', budget: 7000000, vastu: false, likes: 'Walnut, sage, bouclé, travertine, cove light, textured feature walls', dislikes: 'Glossy finishes, clutter, centre-only lighting', version: 1 };
  p.styleTags = ['matte', 'warm wood', 'cane', 'sage velvet'];
  p.refs = PALETTES.map((pl): StyleRef => ({ id: uid('ref'), name: pl.name, thumb: swatchThumb(pl.colors), palette: pl.colors.map(([, c]) => c.toLowerCase()), tags: [...pl.tags, ...pl.colors.map(([n]) => n)] }));
  p.catalogOverrides = Object.fromEntries(Object.entries(RATES).map(([k, rate]) => [k, { rate }]));
  p.customCatalog = F409_V3_CATALOG;
  p.quote.model = 'itemised';
  p.quote.inclusions = [
    'Porcelain 800×1600 marble-look flooring through hall, kitchen, bedrooms and passage',
    'False ceiling perimeter drop with 2700 K cove in every room; MR boards in baths',
    'Feature walls: fluted living wall, microcement TV wall, wave relief (dining), wave-fluted master bed wall, grid mouldings (guest), limewash (bedroom 3)',
    'Walnut handle-less L-kitchen with granite worktop and raised breakfast ledge; utility units',
    'Wardrobes to ceiling in all bedrooms with lit niches; dresser, study, TV consoles, puja and bar niches, crockery unit',
    'Full-height flush walnut veneer doors with slim bronze pulls',
    'Electrical points per drawing FLAT-409, modular plates, cove & niche circuits, downlights, fans',
    'Three bathrooms: wall-hung WCs, floating walnut vanities, backlit mirrors, glass partitions, CP fittings',
    'Teak-tone WPC decks on three sit-outs',
  ];
  p.quote.exclusions = [
    'Split AC units and outdoor units (copper piping and drains included)',
    'Refrigerator, washing machine, dryer, TV, microwave',
    'Smart-home, digital lock, CCTV, Wi-Fi',
    'Society deposits, permissions and structural changes',
    'Bath and sit-out renders are still pending; their scope follows page 14 of the concept book',
  ];
  p.quote.terms = 'Preliminary estimate at concept stage (±15 %), based on the "Quiet Warmth" concept book v2 and the Flat 409 estimate workbook. Rates are indicative until vendor quotes are received. Approve physical samples under 2700 K light before ordering.';

  const text = buildFlat409Dxf();
  const res = importDxf(parseDxf(text), { fileName: 'flat-409-rebuilt-from-concept-book.dxf', fileText: text, user, defaultCeiling: 3000 });
  const f = res.floors[0];
  f.name = 'Flat 409';
  const at = nowIso();
  for (const e of [...f.walls, ...f.openings, ...f.rooms, ...f.columns]) if (e.det) e.det.confirmed = { by: `${user} (from concept book)`, at };
  for (const r of f.rooms) {
    if (r.type === 'living') r.name = 'Living + Dining Hall';
    if (/service/i.test(r.name)) r.name = 'Service Platform';
  }
  p.floors = [f];

  // Lay out every room with the generator (Japandi theme + the book's brief), then apply the book's finishes.
  const cat = buildCatalog(p.catalogOverrides, p.customCatalog);
  const theme = themeById('japandi');
  const palette = p.refs.flatMap((r) => r.palette.slice(0, 2));
  for (const r of f.rooms) {
    if (r.type === 'shaft' || /service/i.test(r.name)) continue;
    const [opt] = generateRoomOptions({ floor: f, room: r, theme, brief: p.brief, styleTags: p.styleTags, palette, prompt: p.prompt, catalog: cat, rules: p.settings.rulePack, seed: 409 }, 1, 4);
    if (!opt) continue;
    const k = finishKey(r);
    const fin = FINISH[k];
    f.items.push(...opt.items.map((i) => ({ ...i, draft: false, finish: i.finish ? fin?.joinery ?? i.finish : i.finish })));
    f.points.push(...opt.points.map((x) => ({ ...x, draft: false })));
    r.finishes = { floor: fin.floor, wall: fin.wall, ceiling: fin.cove ? 'cl-gypsum' : 'cl-paint', skirting: fin.skirting, accentWall: fin.accent ? opt.finishes.accentWall : undefined, accent: fin.accent };
    r.falseCeiling = fin.cove ? { enabled: true, drop: 250, cove: true } : r.type === 'toilet' ? { enabled: true, drop: 600, cove: false } : { enabled: false, drop: 0, cove: false };
    r.status = 'design';
  }

  // Book p.11: king bed, woven upholstered, in the master.
  const master = f.rooms.find((r) => /master bed/i.test(r.name));
  const mbed = master && f.items.find((i) => i.roomId === master.id && i.catalogId.startsWith('bed-'));
  if (master && mbed) {
    const before = { ...mbed };
    const errs = () => checkRoom(f, master, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error').length;
    const e0 = errs();
    // keep the headboard on the same wall while the bed grows
    const fwd = { x: -Math.sin((mbed.rot * Math.PI) / 180), y: Math.cos((mbed.rot * Math.PI) / 180) };
    const right = { x: Math.cos((mbed.rot * Math.PI) / 180), y: Math.sin((mbed.rot * Math.PI) / 180) };
    const sides = f.items.filter((i) => i.roomId === master.id && i.catalogId === 'side-table');
    const sideStart = sides.map((st) => ({ ...st.pos }));
    for (const [w, d] of [[1950, 2150], [1900, 2100], [1850, 2050]]) {
      Object.assign(mbed, { catalogId: 'bed-king', w, d, pos: add(before.pos, mul(fwd, (d - before.d) / 2)), reason: 'Concept book p.11 and renders: king bed (1800 × 2000 mattress), woven upholstered, under a bronze frame line' });
      sides.forEach((st, k) => {
        const away = Math.sign((sideStart[k].x - before.pos.x) * right.x + (sideStart[k].y - before.pos.y) * right.y) || 1;
        st.pos = add(sideStart[k], mul(right, (away * (w - before.w)) / 2));
      });
      if (errs() <= e0) break;
      Object.assign(mbed, before);
      sides.forEach((st, k) => { st.pos = sideStart[k]; });
    }
  }

  const hall = f.rooms.find((r) => r.type === 'living');
  if (hall) {
    // Book: round travertine dining for six, walnut TV wall in microcement, wave relief behind dining.
    for (const it of f.items) if (it.roomId === hall.id && it.catalogId.startsWith('dining')) it.catalogId = 'dining-round-6';
    const edges = hall.polygon.map((a, i) => ({ i, a, b: hall.polygon[(i + 1) % hall.polygon.length] }));
    const len = (e: { a: Vec2; b: Vec2 }) => Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
    const sofaEdge = hall.finishes.accentWall;
    const others = edges.filter((e) => e.i !== sofaEdge && len(e) > 2500).sort((a, b) => len(b) - len(a));
    if (others[0]) hall.wallFinishOverrides[others[0].i] = 'wp-microcement';
    const west = edges.filter((e) => Math.abs(e.a.x - e.b.x) < 1 && e.a.x < 500 && len(e) > 1500)[0];
    if (west && west.i !== sofaEdge) hall.wallFinishOverrides[west.i] = 'wp-wave-relief';
    // foyer console by the entrance and three bar stools at the kitchen counter
    tryAdd(f, hall, cat, p, { catalogId: 'console-foyer', pos: { x: 2300, y: YH2 - 57.5 - 210 }, rot: 180, w: 1800, d: 400, h: 800, elev: 0, finish: 'lam-charcoal', reason: 'Concept book p.9: charcoal console with bronze dots under the backlit wavy mirror at the entry' });
    for (let k = 0; k < 3; k++) tryAdd(f, hall, cat, p, { catalogId: 'bar-stool', pos: { x: 7550 + k * 550, y: YH1 + 57.5 + 260 }, rot: 180, w: 450, d: 450, h: 750, elev: 0, reason: 'Concept book p.7: bar stools at the raised granite counter' });
  }

  p.audit.push({ at, by: user, action: 'Project created from the "Quiet Warmth" concept book v2 (17 pages) and the Flat 409 estimate: plan rebuilt from CAD room sizes, Japandi palette, finish schedule and estimate rates applied' });
  const v2 = makeVersion(p, 'Concept v2 – estimate baseline (concept book)');
  p.versions.push(v2);
  p.approvedVersionId = v2.id; // the Flat 409 estimate was priced on this version

  applyRendersV3(f, cat, p);
  p.audit.push({ at: nowIso(), by: user, action: 'Concept v3 applied from the Studio Craft renders (Dec 2026): guest room becomes a study/guest room with sofa-cum-bed and study wardrobe wall, foyer wash counter, oval travertine dining, living styling, master dresser ledge and art, kitchen oven tower' });
  p.versions.push(makeVersion(p, 'Concept v3 – renders, Dec 2026'));
  return { project: p, underlays: res.underlays };
}

type Cat = ReturnType<typeof buildCatalog>;
const issueCount = (f: Floor, room: Room, cat: Cat, p: Project) => checkRoom(f, room, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity !== 'info').length;

/** Add an item only if it introduces no new error or warning; returns it when kept. */
function addClean(f: Floor, room: Room, cat: Cat, p: Project, it: Omit<Item, 'id' | 'roomId'>, errorsOnly = false): Item | null {
  const count = () => (errorsOnly ? checkRoom(f, room, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error').length : issueCount(f, room, cat, p));
  const before = count();
  const item: Item = { ...it, id: uid('item'), roomId: room.id };
  f.items.push(item);
  if (count() > before) { f.items.pop(); return null; }
  return item;
}

/** Change an item in place, reverting if that adds an error or warning. */
function changeClean(f: Floor, room: Room, cat: Cat, p: Project, it: Item, patch: Partial<Item>, errorsOnly = false): boolean {
  const count = () => (errorsOnly ? checkRoom(f, room, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error').length : issueCount(f, room, cat, p));
  const before = count();
  const old = { ...it };
  // keep the back of the piece against the same wall when its depth changes
  if (patch.d !== undefined && !patch.pos) patch = { ...patch, pos: add(it.pos, mul(front(it), (patch.d - it.d) / 2)) };
  Object.assign(it, patch);
  if (count() > before) { Object.assign(it, old); return false; }
  return true;
}

/** Try every wall position (back against the wall), nearest to `near` first. */
function placeOnWalls(f: Floor, room: Room, cat: Cat, p: Project, it: Omit<Item, 'id' | 'roomId' | 'pos' | 'rot'>, near?: Vec2, errorsOnly = false): Item | null {
  const cands: { pos: Vec2; rot: number; d: number }[] = [];
  for (const e of roomEdges(f, room)) for (let s = it.w / 2 + 50; s <= e.len - it.w / 2 - 50; s += 150) {
    const pos = add(add(e.a, mul(e.dir, s)), mul(e.n, it.d / 2 + 2));
    cands.push({ pos, rot: angleOf(e.n) - 90, d: near ? dist(pos, near) : 0 });
  }
  cands.sort((a, b) => a.d - b.d);
  for (const c of cands) { const r = addClean(f, room, cat, p, { ...it, pos: c.pos, rot: c.rot }, errorsOnly); if (r) return r; }
  return null;
}

/** Free-standing placement on a 150 mm grid around an anchor point. */
function placeNear(f: Floor, room: Room, cat: Cat, p: Project, it: Omit<Item, 'id' | 'roomId' | 'pos' | 'rot'>, near: Vec2, rots = [0, 90, 180, 270]): Item | null {
  const b = bbox(room.polygon);
  const cands: Vec2[] = [];
  for (let x = b.minX + 300; x < b.maxX - 300; x += 150) for (let y = b.minY + 300; y < b.maxY - 300; y += 150) if (pointInPolygonTol({ x, y }, room.polygon, 0)) cands.push({ x, y });
  cands.sort((a, c) => dist(a, near) - dist(c, near));
  for (const pos of cands.slice(0, 400)) for (const rot of rots) { const r = addClean(f, room, cat, p, { ...it, pos, rot }); if (r) return r; }
  return null;
}

const front = (it: Item): Vec2 => ({ x: -Math.sin((it.rot * Math.PI) / 180), y: Math.cos((it.rot * Math.PI) / 180) });
const R3 = 'Studio Craft render, Dec 2026';

/** Concept v3: the changes shown in the Studio Craft renders. */
function applyRendersV3(f: Floor, cat: Cat, p: Project) {
  const roomBy = (re: RegExp) => f.rooms.find((r) => re.test(r.name));
  const itemsIn = (r: Room, catg: string) => f.items.filter((i) => i.roomId === r.id && cat.items.find((c) => c.id === i.catalogId)?.category === catg);
  const drop = (r: Room, catgs: string[]) => { f.items = f.items.filter((i) => i.roomId !== r.id || !catgs.includes(cat.items.find((c) => c.id === i.catalogId)?.category ?? '')); };

  // Guest bedroom → study / guest room (renders 1–2)
  const guest = roomBy(/guest bed/i);
  if (guest) {
    guest.name = 'Guest / Study Room';
    const bed = itemsIn(guest, 'bed')[0];
    const bedPos = bed?.pos, bedRot = bed?.rot ?? 0, bedD = bed?.d ?? 2100;
    drop(guest, ['bed', 'side-table', 'study', 'dresser', 'tv-unit']);
    const sofaSpec = { catalogId: 'sofa-cum-bed', w: 2100, d: 950, h: 800, elev: 0, reason: `${R3}: sofa-cum-bed replaces the queen bed, so the room works as a study day to day` };
    let sofa: Item | null = null;
    if (bedPos) {
      const back = add(bedPos, mul(front({ rot: bedRot } as Item), -bedD / 2));
      sofa = addClean(f, guest, cat, p, { ...sofaSpec, rot: bedRot, pos: add(back, mul(front({ rot: bedRot } as Item), 950 / 2 + 2)) });
    }
    if (!sofa) sofa = placeOnWalls(f, guest, cat, p, sofaSpec, bedPos);
    const ward = itemsIn(guest, 'wardrobe')[0];
    if (ward) {
      const patch = { catalogId: 'study-wardrobe-wall', h: 2700, finish: 'lam-greige', joinery: { shutter: 'hinged' as const, shutters: 4, internal: ['1100 mm study desk', 'overhead units', 'LED-lit shelf', 'oak band'] }, reason: `${R3}: twin tall greige wardrobes with an oak band and a lit walnut study desk between them` };
      let ok = false;
      for (const w of [3000, 2700, 2400, ward.w]) if ((ok = changeClean(f, guest, cat, p, ward, { ...patch, w }, true))) break;
      if (!ok) Object.assign(ward, { finish: 'lam-greige' });
    } else {
      // no wardrobe fitted before: put the study wall on the longest free wall
      const base = { catalogId: 'study-wardrobe-wall', d: 600, h: 2700, elev: 0, finish: 'lam-greige', joinery: { shutter: 'hinged' as const, shutters: 4, internal: ['1100 mm study desk', 'overhead units', 'LED-lit shelf', 'oak band'] }, reason: `${R3}: twin tall greige wardrobes with an oak band and a lit walnut study desk between them` };
      for (const w of [3000, 2700, 2400]) if (placeOnWalls(f, guest, cat, p, { ...base, w }, undefined, true)) break;
    }
    placeOnWalls(f, guest, cat, p, { catalogId: 'console-beaded', w: 700, d: 250, h: 850, elev: 0, reason: `${R3}: black beaded console with a slim mirror by the door` });
    if (sofa) placeNear(f, guest, cat, p, { catalogId: 'rug', w: 2000, d: 1400, h: 10, elev: 0, reason: `${R3}: herringbone rug in front of the sofa-cum-bed` }, add(sofa.pos, mul(front(sofa), 1300)), [sofa.rot]);
  }

  // Hall: foyer wash counter, oval dining, living styling (renders 5–10)
  const hall = f.rooms.find((r) => r.type === 'living');
  if (hall) {
    const con = f.items.find((i) => i.roomId === hall.id && i.catalogId === 'console-foyer');
    if (con) {
      if (changeClean(f, hall, cat, p, con, { catalogId: 'foyer-wash-counter', w: 1800, d: 500, h: 500, elev: 350, finish: 'lam-charcoal', reason: `${R3}: the foyer console becomes a wash counter with a travertine trough basin, brass tap, wavy mirror and twin globe pendants` })) {
        const back = add(con.pos, mul(front(con), -con.d / 2 + 20));
        f.points.push({ id: uid('pt'), roomId: hall.id, kind: 'inlet-cold', pos: add(back, { x: -150, y: 0 }), height: 550, label: 'Foyer basin CW' });
        f.points.push({ id: uid('pt'), roomId: hall.id, kind: 'inlet-hot', pos: add(back, { x: 150, y: 0 }), height: 550, label: 'Foyer basin HW' });
        f.points.push({ id: uid('pt'), roomId: hall.id, kind: 'outlet', pos: back, height: 450, label: 'Foyer basin drain' });
        for (const dx of [-650, -350]) f.points.push({ id: uid('pt'), roomId: hall.id, kind: 'light', pos: add(con.pos, { x: dx, y: 0 }), height: 2400, label: 'Glass globe pendant', watts: 8 });
      }
    }
    for (const it of f.items) if (it.roomId === hall.id && it.catalogId.startsWith('dining')) Object.assign(it, { catalogId: 'dining-oval-6', reason: `${R3}: oval travertine table on a walnut pedestal with six bouclé chairs` });
    const ct = f.items.find((i) => i.roomId === hall.id && i.catalogId === 'coffee-table');
    if (ct) changeClean(f, hall, cat, p, ct, { catalogId: 'nesting-tables', w: 900, d: 800, h: 400, reason: `${R3}: nesting tables in white marble and black` });
    const sofa = f.items.find((i) => i.roomId === hall.id && i.catalogId.startsWith('sofa'));
    if (sofa) {
      const back = add(sofa.pos, mul(front(sofa), -sofa.d / 2));
      addClean(f, hall, cat, p, { catalogId: 'art-triptych', w: 1500, d: 40, h: 900, elev: 1450, rot: sofa.rot, pos: add(back, mul(front(sofa), 22)), reason: `${R3}: black-and-cream triptych over the sofa` });
      placeNear(f, hall, cat, p, { catalogId: 'floor-lamp', w: 350, d: 350, h: 1600, elev: 0, reason: `${R3}: brass double-cone floor lamp at the sofa end` }, add(sofa.pos, mul({ x: Math.cos((sofa.rot * Math.PI) / 180), y: Math.sin((sofa.rot * Math.PI) / 180) }, sofa.w / 2 + 350)), [sofa.rot]);
      if (!f.items.some((i) => i.roomId === hall.id && i.catalogId === 'armchair')) placeNear(f, hall, cat, p, { catalogId: 'armchair', w: 750, d: 800, h: 800, elev: 0, reason: `${R3}: cream curved lounge chair` }, add(sofa.pos, mul(front(sofa), 1400)));
    }
    const tv = f.items.find((i) => i.roomId === hall.id && i.catalogId === 'tv-unit');
    if (tv) {
      Object.assign(tv, { finish: 'lam-charcoal', reason: `${R3}: black floating TV console on the microcement wall` });
      const side = { x: Math.cos((tv.rot * Math.PI) / 180), y: Math.sin((tv.rot * Math.PI) / 180) };
      placeOnWalls(f, hall, cat, p, { catalogId: 'rod-shelf', w: 600, d: 300, h: 2700, elev: 0, reason: `${R3}: black rod shelving beside the TV` }, add(tv.pos, mul(side, -(tv.w / 2 + 350))));
    }
  }

  // Master bedroom (renders 3–4)
  const master = roomBy(/master bed/i);
  if (master) {
    const dr = itemsIn(master, 'dresser')[0];
    let ledge: Item | null = dr && changeClean(f, master, cat, p, dr, { catalogId: 'dresser-ledge', w: 900, d: 450, h: 150, elev: 750, finish: 'ven-walnut', reason: `${R3}: floating walnut ledge with an arched mirror in the lit niche beside the wardrobe` }) ? dr : null;
    if (!ledge) ledge = placeOnWalls(f, master, cat, p, { catalogId: 'dresser-ledge', w: 900, d: 450, h: 150, elev: 750, finish: 'ven-walnut', reason: `${R3}: floating walnut dresser ledge` });
    if (ledge) placeNear(f, master, cat, p, { catalogId: 'pouf', w: 450, d: 450, h: 450, elev: 0, reason: `${R3}: rust velvet pouf at the dresser` }, add(ledge.pos, mul(front(ledge), 450)));
    const tvp = itemsIn(master, 'tv-unit')[0];
    if (tvp) changeClean(f, master, cat, p, tvp, { catalogId: 'tv-console-oak', w: 1500, d: 400, h: 300, elev: 450, finish: 'ven-oak', reason: `${R3}: floating oak TV console` });
    else placeOnWalls(f, master, cat, p, { catalogId: 'tv-console-oak', w: 1500, d: 400, h: 300, elev: 450, finish: 'ven-oak', reason: `${R3}: floating oak TV console facing the bed` });
    placeOnWalls(f, master, cat, p, { catalogId: 'art-canvas', w: 900, d: 40, h: 1300, elev: 1000, reason: `${R3}: large teal-and-gold canvas on the side wall` });
  }

  // Kitchen: appliance tower (render 5)
  const kitchen = roomBy(/^kitchen/i);
  if (kitchen) {
    const tall = itemsIn(kitchen, 'kitchen-tall')[0];
    const spec = { catalogId: 'tall-oven-unit', w: 600, d: 600, h: 2150, elev: 0, finish: 'ven-walnut', reason: `${R3}: tall unit with built-in oven and microwave beside the arch` };
    const t = tall && changeClean(f, kitchen, cat, p, tall, spec) ? tall : placeOnWalls(f, kitchen, cat, p, spec);
    if (t) for (const [h, label] of [[600, 'Built-in oven 16 A'], [1500, 'Microwave 16 A']] as const) f.points.push({ id: uid('pt'), roomId: kitchen.id, kind: 'socket16', pos: add(t.pos, mul(front(t), -t.d / 2 + 20)), height: h, label });
  }
}

function tryAdd(f: Floor, room: Room, cat: ReturnType<typeof buildCatalog>, p: Project, it: Omit<Item, 'id' | 'roomId'>) {
  const item: Item = { ...it, id: uid('item'), roomId: room.id };
  const before = checkRoom(f, room, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error').length;
  f.items.push(item);
  const after = checkRoom(f, room, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error').length;
  if (after > before) f.items.pop();
}

export function flat409Summary(f: Floor) {
  return f.rooms.map((r) => ({ name: r.name, type: r.type, m2: polygonArea(r.polygon) / 1e6, c: centroid(r.polygon) }));
}
