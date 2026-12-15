// Baori – a 100-seat café built as an Indian stepwell, sunk 3 m below the street.
// Built from the Baori concept (plan, section and budget): street level ±0 around a stepwell pit
// that descends to a landing at −1.5 m and the kund (pool court) at −3.0 m.
// Site assumed: standalone 20 × 16 m ground floor, street to the south, service lane to the north.

import type { CatalogItem, Spec } from './catalog';
import type { Floor, Item, MepPoint, Opening, PointKind, Project, Room, RoomType, Task, Vec2, Wall } from './types';
import { createProject, makeVersion } from './project';
import { uid, nowIso } from './util';
import { fixturesNeeded } from './lighting';
import { bbox, pointInPolygon } from './geom';

const S = (brand: string, series: string, grade: string, thickness?: string, warranty?: string, care?: string): Spec => ({ brand, series, grade, thickness, warranty, care });

type CI = Omit<CatalogItem, 'tier' | 'color' | 'unit'> & Partial<Pick<CatalogItem, 'tier' | 'color' | 'unit'>>;
const item = (c: CI): CatalogItem => ({ tier: 'premium', color: '#a07850', unit: 'each', ...c });
const works = (id: string, name: string, trade: CatalogItem['trade'], rate: number, spec: Spec): CatalogItem =>
  item({ id, name, category: 'works', trade, kind: 'custom-joinery', w: 400, d: 400, h: 10, rate, virtual: true, spec });

/** Café furniture, commercial kitchen, bar equipment and the big construction packages, priced from the concept budget. */
export const BAORI_CATALOG: CatalogItem[] = [
  item({ id: 'cafe-2top', name: 'Café table for 2 with cane chairs', category: 'cafe-table', trade: 'furniture', kind: 'sku', sku: 'CT-2-SHM', w: 1200, d: 600, h: 750, rate: 24000, color: '#a8794c', spec: S('Jodhpur workshop', 'Sheesham café set', 'Solid sheesham top 600 × 500, 2 handwoven cane chairs', undefined, '2 years', 'Oil the top every 6 months.') }),
  item({ id: 'cafe-4top', name: 'Café table for 4 with cane chairs', category: 'cafe-table', trade: 'furniture', kind: 'sku', sku: 'CT-4-SHM', w: 1300, d: 1300, h: 750, rate: 46000, color: '#a8794c', spec: S('Jodhpur workshop', 'Sheesham café set', 'Solid sheesham top 850 × 800, 4 cane chairs', undefined, '2 years') }),
  item({ id: 'communal-6', name: 'Communal table for 6 with chairs', category: 'cafe-table', trade: 'furniture', kind: 'sku', sku: 'CT-6-SHM', w: 1300, d: 1800, h: 750, rate: 72000, color: '#a8794c', spec: S('Jodhpur workshop', 'Sheesham communal table', 'Solid sheesham 1800 × 800, 6 cane chairs') }),
  item({ id: 'baithak-niche', name: 'Baithak niche seating for 4', category: 'baithak', trade: 'decor', kind: 'custom-joinery', w: 1300, d: 1200, h: 450, rate: 38000, color: '#2c3a6b', low: true, spec: S('Sanganer block printers', 'Gaddi + bolsters + low table', 'Indigo block-print cotton, removable covers, low sheesham chowki') }),
  item({ id: 'step-cushions', name: 'Sitting-step cushions, set of 8', category: 'cushions', trade: 'decor', kind: 'sku', sku: 'CSH-8-IND', w: 2800, d: 2300, h: 100, rate: 26000, color: '#2c3a6b', low: true, spec: S('Sanganer block printers', 'Floor cushions', 'Indigo block-print, outdoor-grade foam, washable covers') }),
  item({ id: 'jharokha-counter', name: 'Jharokha balcony counter with 2 stools', category: 'jharokha', trade: 'carpentry', kind: 'custom-joinery', w: 1600, d: 900, h: 1050, rate: 58000, color: '#8a5d34', spec: S('Firm approved make', 'Carved jharokha', 'Sheesham counter, carved sandstone brackets, jaali arch, 2 cane bar stools') }),
  item({ id: 'bar-counter', name: 'Bar pavilion counter, carved sandstone front, brass top', category: 'bar-counter', trade: 'carpentry', kind: 'custom-joinery', w: 6600, d: 700, h: 1050, rate: 950000, color: '#b07a12', spec: S('Firm approved make', 'Bar counter + back bar', 'Carved Dholpur sandstone front, 1.5 mm brushed brass top, BWP back-bar units') }),
  item({ id: 'service-station', name: 'Kund service station with dumbwaiter hatch', category: 'service', trade: 'carpentry', kind: 'custom-joinery', w: 1500, d: 600, h: 900, rate: 85000, color: '#9fb0a0', spec: S('Firm approved make', 'Service station', 'SS top, cutlery drawers, under-counter chiller, dumbwaiter landing') }),
  item({ id: 'kund-pool', name: 'Kund pool, octagonal, black Kota lined', category: 'pool', trade: 'plumbing', kind: 'custom-joinery', w: 2300, d: 2300, h: 450, rate: 160000, color: '#3f6f8f', low: true, spec: S('Specialist contractor', 'Shallow reflecting pool', '300 mm deep, black Kota lining, 450 mm stone ledge, overflow edge') }),
  item({ id: 'k-hotline', name: 'Commercial hot line (Indian + continental ranges, tawa, fryer)', category: 'kitchen-equipment', trade: 'furniture', kind: 'sku', sku: 'KE-HOT-4200', w: 4200, d: 900, h: 900, rate: 700000, color: '#8d9399', spec: S('Commercial kitchen vendor', 'Hot line', '2 Indian burners, 4-burner range, tawa/griddle, double fryer, SS 304', undefined, '1 year') }),
  item({ id: 'k-hood', name: 'Exhaust hood with wet-chemical suppression', category: 'kitchen-equipment', trade: 'hvac', kind: 'sku', sku: 'KE-HOOD-4200', w: 4200, d: 1200, h: 600, elev: 2000, rate: 500000, color: '#b9c2c9', wallMounted: true, spec: S('Commercial kitchen vendor', 'Island/wall hood', 'SS 304, baffle filters, ~5,000 CFM, wet-chemical suppression', undefined, '1 year') }),
  item({ id: 'k-combi', name: 'Combi oven, 6 tray, on stand', category: 'kitchen-equipment', trade: 'furniture', kind: 'sku', sku: 'KE-COMBI-6', w: 1000, d: 900, h: 1600, rate: 600000, color: '#6e7479', spec: S('Commercial kitchen vendor', 'Combi steamer', '6 × GN 1/1, boiler-less', undefined, '2 years') }),
  item({ id: 'k-prep', name: 'Prep tables with veg sink and pot sink', category: 'kitchen-equipment', trade: 'plumbing', kind: 'sku', sku: 'KE-PREP-3000', w: 3000, d: 700, h: 900, rate: 250000, color: '#b9c2c9', spec: S('Commercial kitchen vendor', 'SS prep line', 'SS 304 tables, undershelves, 2 sinks') }),
  item({ id: 'k-dish', name: 'Hood-type dishwasher with soiled and clean tables', category: 'kitchen-equipment', trade: 'plumbing', kind: 'sku', sku: 'KE-DW-2400', w: 2400, d: 750, h: 900, rate: 400000, color: '#b9c2c9', spec: S('Commercial kitchen vendor', 'Pass-through dishwasher', '60 racks/h, pre-rinse, SS tables') }),
  item({ id: 'k-pastry', name: 'Pastry station: convection oven, mixer, chilled slab', category: 'kitchen-equipment', trade: 'furniture', kind: 'sku', sku: 'KE-PAS-1800', w: 1800, d: 700, h: 900, rate: 300000, color: '#d6d8d9', spec: S('Commercial kitchen vendor', 'Pastry corner', 'Convection oven, 20 L planetary mixer, refrigerated marble top') }),
  item({ id: 'k-shelving', name: 'Dry store shelving, 4 bays × 5 tiers', category: 'kitchen-equipment', trade: 'furniture', kind: 'sku', sku: 'KE-SHELF-4', w: 1800, d: 600, h: 2100, rate: 80000, color: '#c9cdd0', spec: S('Commercial kitchen vendor', 'Steel shelving', 'Epoxy-coated, lowest shelf 150 mm off floor') }),
  item({ id: 'k-walkin', name: 'Walk-in chiller 2.4 × 2.4 m, 2–4 °C', category: 'kitchen-equipment', trade: 'hvac', kind: 'sku', sku: 'KE-WIC-2424', w: 2400, d: 1500, h: 2400, rate: 450000, color: '#dfe4e8', virtual: true, spec: S('Cold room vendor', 'Walk-in chiller', 'PUF panels 80 mm, condensing unit, shelving on 3 sides', undefined, '1 year') }),
  item({ id: 'k-freezer', name: 'Reach-in freezer', category: 'kitchen-equipment', trade: 'furniture', kind: 'sku', sku: 'KE-FRZ-700', w: 700, d: 800, h: 2000, rate: 120000, color: '#dfe4e8', spec: S('Commercial kitchen vendor', 'Upright freezer', '−18 °C, 600 L') }),
  item({ id: 'bar-equipment', name: 'Bar equipment: espresso, grinders, chai, ice, chillers', category: 'bar-equipment', trade: 'electrical', kind: 'sku', sku: 'BAR-EQ-SET', w: 400, d: 400, h: 10, rate: 870000, virtual: true, spec: S('Coffee equipment vendor', 'Bar package', '2-group espresso machine, 2 grinders, induction chai station, ice machine, under-counter chillers, bake display') }),
  works('w-excavation', 'Excavation, shoring and disposal, about 3.6 m deep', 'civil', 1400000, S('Civil contractor', 'Excavation', 'Including sheet-pile shoring, dewatering during work, disposal off site')),
  works('w-retaining', 'RCC raft and retaining walls for the stepwell pit', 'civil', 2200000, S('Civil contractor', 'RCC structure', 'M30 raft and 300 mm retaining walls, per structural design')),
  works('w-waterproof', 'Basement waterproofing (tanking + crystalline) and sump pumps', 'civil', 900000, S('Waterproofing specialist', 'Tanked basin', 'Crystalline admixture, membrane tanking, sump pit with 2 pumps', undefined, '10 years')),
  works('w-stairs', 'Stone stairs, landing and sitting-steps', 'civil', 1500000, S('Stone contractor', 'Dholpur sandstone steps', '2 flights × 10 risers 150/300, 50 mm treads, lit nosings, brass handrails')),
  works('w-carving', 'Carved sandstone cladding, zigzag relief, jaali parapets and columns', 'civil', 3800000, S('Rajasthan stone carvers', 'Hand-carved Dholpur sandstone', 'Retaining-wall cladding, zigzag relief, jaali parapets, 8 pavilion columns with brackets')),
  works('w-facade', 'Street torana gateway and carved jaali facade', 'civil', 600000, S('Rajasthan stone carvers', 'Torana + jaali', 'Carved sandstone gateway, backlit jaali screen across the facade')),
  works('w-skylight', 'Octagonal skylight with smoke vents', 'civil', 900000, S('Glazing contractor', 'Octagonal skylight', 'Laminated low-E glass on steel frame, motorised smoke vents')),
  works('w-lift', '2-stop lift and kitchen dumbwaiter', 'electrical', 1700000, S('Lift contractor', 'Passenger lift + dumbwaiter', '8-person MRL lift, street ±0 to −3.0 m; 50 kg dumbwaiter', undefined, '1 year + AMC')),
  works('w-fire', 'Sprinklers, fire detection, exit signage', 'plumbing', 1000000, S('Fire contractor', 'Fire protection', 'Sprinklers throughout pit, addressable detection, lit exit signs, extinguishers')),
  works('w-hvac', 'HVAC about 22 TR, kitchen ventilation, atrium smoke extract', 'hvac', 2800000, S('HVAC contractor', 'VRF + fresh air', 'Supply through step-riser grilles, kitchen make-up air, atrium smoke extract')),
  works('w-pool-mep', 'Kund pool filtration, UV and pump', 'plumbing', 450000, S('Pool specialist', 'Filtration', 'Sand filter, UV steriliser, circulation pump, overflow tank')),
  works('w-signage', 'Signage, art, décor and smallwares', 'decor', 1000000, S('Various', 'Fit-out completion', 'Brass lanterns, signage, artwork, crockery, terracotta kulhads')),
];

// ---- geometry helpers -----------------------------------------------------

const rect = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];

class FloorBuilder {
  f: Floor;
  constructor(name: string, level: number) {
    this.f = { id: uid('floor'), name, level, walls: [], openings: [], columns: [], rooms: [], items: [], points: [], annotations: [], siteMeasures: [], dimChecks: [], northDeg: 90 };
  }
  wall(a: [number, number], b: [number, number], t: number, o: Partial<Wall> = {}): string {
    const w: Wall = { id: uid('wall'), a: { x: a[0] * 1000, y: a[1] * 1000 }, b: { x: b[0] * 1000, y: b[1] * 1000 }, thickness: t, structural: false, exterior: false, status: 'new', ...o };
    this.f.walls.push(w);
    return w.id;
  }
  open(wallId: string, at: number, width: number, kind: Opening['kind'], o: Partial<Opening> = {}) {
    this.f.openings.push({ id: uid('op'), wallId, kind, offset: at * 1000, width, height: kind === 'window' ? 1800 : 2100, sill: kind === 'window' ? 600 : 0, ...o });
  }
  room(name: string, type: RoomType, poly: Vec2[], o: { ceiling: number; floor: string; wall: string; ceilingFin?: string; skirting?: string; fc?: Room['falseCeiling'] }): Room {
    const r: Room = {
      id: uid('room'), name, type, polygon: poly.map((p) => ({ x: p.x * 1000, y: p.y * 1000 })), ceilingHeight: o.ceiling,
      falseCeiling: o.fc ?? { enabled: false, drop: 0, cove: false },
      finishes: { floor: o.floor, wall: o.wall, ceiling: o.ceilingFin ?? '', skirting: o.skirting ?? '' }, wallFinishOverrides: {}, status: 'design',
    };
    this.f.rooms.push(r);
    return r;
  }
  put(room: Room, catalogId: string, x: number, y: number, rot: number, w: number, d: number, h: number, o: Partial<Item> = {}) {
    this.f.items.push({ id: uid('item'), roomId: room.id, catalogId, pos: { x: x * 1000, y: y * 1000 }, rot, w, d, h, elev: 0, ...o });
  }
  pt(room: Room, kind: PointKind, x: number, y: number, height: number, label?: string, watts?: number) {
    const p: MepPoint = { id: uid('pt'), roomId: room.id, kind, pos: { x: x * 1000, y: y * 1000 }, height, label };
    if (watts) p.watts = watts;
    this.f.points.push(p);
  }
  /** Ceiling lights on a grid, count by the lumen method. */
  lights(room: Room, height: number, watts = 12) {
    const n = Math.max(1, fixturesNeeded(room, watts * 100));
    const b = bbox(room.polygon);
    const W = b.maxX - b.minX, H = b.maxY - b.minY;
    const cols = Math.max(1, Math.round(Math.sqrt((n * W) / Math.max(1, H))));
    const rows = Math.max(1, Math.ceil(n / cols));
    let placed = 0;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if (placed >= n) break;
      const p = { x: b.minX + ((i + 0.5) * W) / cols, y: b.minY + ((j + 0.5) * H) / rows };
      if (!pointInPolygon(p, room.polygon)) continue;
      this.f.points.push({ id: uid('pt'), roomId: room.id, kind: 'light', pos: p, height, label: 'Downlight / lantern', watts });
      placed++;
    }
  }
}

// ---- street level ±0 ----------------------------------------------------------

function streetLevel(): FloorBuilder {
  const B = new FloorBuilder('Street level ±0', 0);
  const ext = { exterior: true, status: 'existing' as const };
  const wS = B.wall([0, 0], [20, 0], 230, ext);
  const wE = B.wall([20, 0], [20, 16], 230, ext);
  const wN = B.wall([20, 16], [0, 16], 230, ext);
  B.wall([0, 16], [0, 0], 230, ext);
  const wBoh = B.wall([0, 11.5], [16.5, 11.5], 115);
  const wK = B.wall([4, 11.5], [4, 16], 115);
  const wSo = B.wall([0, 13.8], [4, 13.8], 115);
  const wEs = B.wall([16.5, 0], [16.5, 16], 115);
  const wRd = B.wall([16.5, 11.5], [20, 11.5], 115);
  const wDc = B.wall([16.5, 9.3], [20, 9.3], 115);
  B.wall([16.5, 7.5], [20, 7.5], 115);
  B.wall([16.5, 3], [20, 3], 115);
  // jaali parapet around the stepwell pit (carving package prices it)
  const par = { status: 'existing' as const };
  B.wall([0, 10], [14, 10], 115, par);
  const pE = B.wall([14, 10], [14, 2], 115, par);
  const pS = B.wall([14, 2], [2.6, 2], 115, par);
  const sE = B.wall([2.6, 0], [2.6, 4.5], 200, { structural: true });
  B.wall([2.6, 4.5], [0, 4.5], 200, { structural: true });
  B.wall([5, 2], [5, 3.6], 200, { structural: true });
  B.wall([6.8, 2], [6.8, 3.6], 200, { structural: true });
  B.wall([5, 3.6], [6.8, 3.6], 200, { structural: true });

  B.open(wS, 18.0, 1600, 'door', { swing: { hinge: 'a', side: 1 } });
  B.open(wS, 1.3, 1200, 'door', { swing: { hinge: 'a', side: -1 } });
  for (const x of [4.0, 8.0, 11.2]) B.open(wS, x, 2000, 'window');
  B.open(wS, 15.2, 1200, 'window', { sill: 900, height: 1200 });
  B.open(wN, 1.8, 1200, 'door', { swing: { hinge: 'b', side: -1 } });
  B.open(wN, 11.5, 900, 'window', { sill: 1500, height: 900 });
  B.open(wE, 4.0, 1000, 'window', { sill: 1800, height: 600 });
  B.open(wEs, 1.5, 1500, 'opening');
  B.open(wEs, 5.5, 900, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(wEs, 13.5, 1000, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(wRd, 1.7, 900, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(wDc, 1.7, 900, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(wBoh, 15.25, 1800, 'opening');
  B.open(wBoh, 2.0, 800, 'door', { swing: { hinge: 'a', side: 1 } });
  B.open(wSo, 2.0, 750, 'door', { swing: { hinge: 'a', side: 1 } });
  B.open(wK, 1.2, 800, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(pE, 4.0, 3000, 'opening');
  B.open(pS, 8.1, 900, 'door', { swing: { hinge: 'a', side: -1 } });
  B.open(sE, 1.0, 900, 'door', { swing: { hinge: 'a', side: -1 } });

  const e = 0.115, i = 0.0575;
  const kitchen = B.room('Kitchen', 'kitchen', rect(4 + i, 11.5 + i, 16.5 - i, 16 - e), { ceiling: 3600, floor: 'fl-antiskid', wall: 'wt-dado', ceilingFin: 'cl-paint' });
  const recv = B.room('Receiving & garbage', 'utility', rect(16.5 + i, 11.5 + i, 20 - e, 16 - e), { ceiling: 3600, floor: 'fl-antiskid', wall: 'pt-white', ceilingFin: 'cl-paint' });
  const dry = B.room('Dry store', 'utility', rect(16.5 + i, 9.3 + i, 20 - e, 11.5 - i), { ceiling: 3000, floor: 'fl-antiskid', wall: 'pt-white', ceilingFin: 'cl-paint' });
  const chill = B.room('Walk-in chiller', 'utility', rect(16.5 + i, 7.5 + i, 20 - e, 9.3 - i), { ceiling: 3000, floor: 'fl-antiskid', wall: 'pt-white', ceilingFin: 'cl-paint' });
  const wc = B.room('Guest washrooms', 'toilet', rect(16.5 + i, 3 + i, 20 - e, 7.5 - i), { ceiling: 3000, floor: 'fl-dark-stone', wall: 'wt-stone-1200', ceilingFin: 'cl-gypsum', fc: { enabled: true, drop: 600, cove: false } });
  const vest = B.room('Entrance vestibule', 'foyer', rect(16.5 + i, e, 20 - e, 3 - i), { ceiling: 4500, floor: 'fl-sandstone', wall: 'pt-lime', ceilingFin: 'cl-gypsum', skirting: '', fc: { enabled: true, drop: 1700, cove: true } });
  const office = B.room('Office', 'study', rect(e, 11.5 + i, 4 - i, 13.8 - i), { ceiling: 3000, floor: 'fl-vit-ivory', wall: 'pt-white', ceilingFin: 'cl-paint', skirting: 'sk-tile' });
  const staff = B.room('Staff changing & WC', 'utility', rect(e, 13.8 + i, 4 - i, 16 - e), { ceiling: 3000, floor: 'fl-antiskid', wall: 'wt-dado', ceilingFin: 'cl-paint' });
  B.room('Escape stair', 'passage', rect(e, e, 2.6 - 0.1, 4.5 - 0.1), { ceiling: 4500, floor: 'fl-kota', wall: 'pt-white', ceilingFin: 'cl-paint' });
  const bar = B.room('Bar pavilion & galleries', 'living', [
    { x: 2.6 + 0.1, y: e }, { x: 16.5 - i, y: e }, { x: 16.5 - i, y: 11.5 - i }, { x: e, y: 11.5 - i }, { x: e, y: 10 + i }, { x: 14 - i, y: 10 + i }, { x: 14 - i, y: 2 - i }, { x: 2.6 + 0.1, y: 2 - i },
  ], { ceiling: 4500, floor: 'fl-sandstone', wall: 'pt-lime', ceilingFin: 'cl-gypsum', skirting: '', fc: { enabled: true, drop: 300, cove: true } });
  const voidR = B.room('Stepwell pit (open to below)', 'shaft', [
    { x: 2.6 + 0.1, y: 2 + i }, { x: 5 - 0.1, y: 2 + i }, { x: 5 - 0.1, y: 3.6 + 0.1 }, { x: 6.8 + 0.1, y: 3.6 + 0.1 }, { x: 6.8 + 0.1, y: 2 + i }, { x: 14 - i, y: 2 + i }, { x: 14 - i, y: 10 - i }, { x: e, y: 10 - i }, { x: e, y: 4.5 + 0.1 }, { x: 2.6 + 0.1, y: 4.5 + 0.1 },
  ], { ceiling: 4500, floor: '', wall: '' });
  B.room('Lift', 'shaft', rect(5 + 0.1, 2 + i, 6.8 - 0.1, 3.6 - 0.1), { ceiling: 3000, floor: '', wall: '' });

  // bar pavilion: counter faces west over the pit, 8 stools, equipment package
  B.put(bar, 'bar-counter', 15.8, 7.1, 90, 6600, 700, 1050, { reason: 'Bar pavilion at the head of the stairs, like the pavilion at Chand Baori' });
  B.put(bar, 'bar-equipment', 16.1, 7.1, 0, 400, 400, 10);
  for (let k = 0; k < 8; k++) B.put(bar, 'bar-stool', 15.05, 4.2 + k * 0.8, 270, 450, 450, 750);
  // jharokha balconies on the north gallery, looking down into the well
  for (let k = 0; k < 5; k++) B.put(bar, 'jharokha-counter', 2.0 + k * 2.4, 10.52, 180, 1600, 900, 1050, { reason: 'Jharokha balcony overhanging the stepwell' });
  // south gallery tables by the jaali windows
  for (const x of [4.3, 8.3, 10.5, 12.7]) B.put(bar, 'cafe-2top', x, 0.75, 0, 1200, 600, 750);
  // street works packages
  B.put(vest, 'w-facade', 18.2, 1.5, 0, 400, 400, 10);
  B.put(voidR, 'w-skylight', 3.0, 7.0, 0, 400, 400, 10);
  B.put(voidR, 'w-hvac', 9.0, 6.0, 0, 400, 400, 10);
  B.put(bar, 'w-signage', 15.0, 1.0, 0, 400, 400, 10);
  // kitchen line along the north wall, pastry on the south side
  B.put(kitchen, 'k-hotline', 12.5, 15.43, 180, 4200, 900, 900, { reason: 'Hot line under one hood on the outside wall, LPG manifold outside' });
  B.put(kitchen, 'k-hood', 12.5, 15.285, 180, 4200, 1200, 600, { elev: 2000 });
  B.put(kitchen, 'k-combi', 15.15, 15.43, 180, 1000, 900, 1600);
  B.put(kitchen, 'k-prep', 8.7, 15.53, 180, 3000, 700, 900);
  B.put(kitchen, 'k-dish', 5.5, 15.5, 180, 2400, 750, 900, { reason: 'Dish area next to the dumbwaiter return, away from the hot line' });
  B.put(kitchen, 'k-pastry', 11.0, 11.93, 0, 1800, 700, 900);
  B.put(dry, 'k-shelving', 19.585, 10.4, 90, 1800, 600, 2100);
  B.put(chill, 'k-walkin', 18.2, 8.4, 0, 2400, 1500, 2400);
  B.put(recv, 'k-freezer', 19.4, 13.2, 90, 700, 800, 2000);
  // washrooms
  for (const y of [3.6, 4.6, 6.9]) B.put(wc, 'wc', 19.615, y, 90, 380, 540, 400);
  for (const x of [17.6, 18.4]) B.put(wc, 'basin', x, 7.2, 180, 600, 450, 850);
  // services
  B.lights(bar, 4200); B.lights(vest, 2800); B.lights(kitchen, 3600); B.lights(wc, 2400); B.lights(dry, 3000); B.lights(chill, 3000); B.lights(recv, 3600); B.lights(office, 3000); B.lights(staff, 3000);
  for (let k = 0; k < 6; k++) B.pt(bar, 'socket16', 16.35, 4.4 + k * 1.1, 1100, 'Bar equipment 16 A');
  for (let k = 0; k < 5; k++) B.pt(bar, 'socket6', 2.0 + k * 2.4, 11.37, 900, 'Jharokha charging point');
  B.pt(bar, 'switchboard', 16.35, 3.0, 1200, 'Bar lighting scenes');
  for (let k = 0; k < 8; k++) B.pt(kitchen, 'socket16', 5 + k * 1.4, 11.65, 1100, 'Kitchen 16 A');
  B.pt(kitchen, 'inlet-cold', 8.7, 15.83, 600, 'Prep sinks'); B.pt(kitchen, 'inlet-hot', 9.0, 15.83, 600, 'Prep sinks'); B.pt(kitchen, 'outlet', 8.85, 15.83, 300, 'Prep sinks to grease trap');
  B.pt(kitchen, 'inlet-cold', 5.2, 15.83, 600, 'Dishwasher'); B.pt(kitchen, 'inlet-hot', 5.5, 15.83, 600, 'Dishwasher'); B.pt(kitchen, 'outlet', 5.8, 15.83, 300, 'Dishwasher to grease trap');
  B.pt(kitchen, 'floor-trap', 7.0, 13.5, 0, 'Kitchen floor trap'); B.pt(kitchen, 'floor-trap', 12.5, 13.8, 0, 'Kitchen floor trap');
  B.pt(kitchen, 'exhaust', 12.5, 15.3, 3200, 'Hood extract');
  for (const y of [3.6, 4.6, 6.9]) { B.pt(wc, 'inlet-cold', 19.82, y + 0.3, 400, 'WC health faucet'); B.pt(wc, 'outlet', 19.82, y, 230, 'WC outlet'); }
  for (const x of [17.6, 18.4]) { B.pt(wc, 'inlet-cold', x, 7.4, 550, 'Basin'); B.pt(wc, 'outlet', x + 0.15, 7.4, 450, 'Basin drain'); }
  B.pt(wc, 'floor-trap', 17.4, 5.0, 0, 'Floor trap'); B.pt(wc, 'exhaust', 19.8, 4.0, 2300, 'Exhaust');
  B.pt(recv, 'db', 16.7, 15.2, 1800, 'Main DB'); B.pt(recv, 'socket16', 19.8, 13.9, 1100, 'Freezer'); B.pt(recv, 'inlet-cold', 16.7, 12.2, 600, 'RO plant');
  B.pt(office, 'socket6', 2.0, 11.7, 300, 'Office'); B.pt(office, 'data', 2.4, 11.7, 300, 'POS / network rack');
  return B;
}

// ---- stepwell pit −1.5 / −3.0 m ------------------------------------------------------

function pitLevel(): FloorBuilder {
  const B = new FloorBuilder('Stepwell pit −1.5 / −3.0 m', -3000);
  const ret = { structural: true, status: 'existing' as const, exterior: true };
  B.wall([0, 10], [14, 10], 300, ret);
  B.wall([14, 10], [14, 2], 300, ret);
  B.wall([14, 2], [2.6, 2], 300, ret);
  const rSe = B.wall([2.6, 2], [2.6, 4.5], 300, ret);
  B.wall([2.6, 4.5], [0, 4.5], 300, ret);
  B.wall([0, 4.5], [0, 10], 300, ret);
  B.wall([0, 0], [2.6, 0], 300, ret);
  B.wall([0, 0], [0, 4.5], 300, ret);
  B.wall([2.6, 0], [2.6, 2], 300, ret);
  B.wall([5, 2], [5, 3.6], 200, { structural: true, status: 'existing' });
  B.wall([6.8, 2], [6.8, 3.6], 200, { structural: true, status: 'existing' });
  const lN = B.wall([5, 3.6], [6.8, 3.6], 200, { structural: true, status: 'existing' });
  B.open(rSe, 1.3, 900, 'door', { swing: { hinge: 'a', side: 1 } });
  B.open(lN, 0.9, 900, 'door', { swing: { hinge: 'a', side: 1 } });

  const r = 0.15;
  const pit = { floor: 'fl-kota', wall: '' };
  const kund = B.room('Kund (−3.0 m)', 'living', [{ x: r, y: 4.5 + r }, { x: 2.6 + r, y: 4.5 + r }, { x: 2.6 + r, y: 2 + r }, { x: 5, y: 2 + r }, { x: 5, y: 10 - r }, { x: r, y: 10 - r }], { ceiling: 7500, ...pit });
  const lobby = B.room('Lift lobby (−3.0 m)', 'passage', [{ x: 5, y: 3.6 + 0.1 }, { x: 6.8 + 0.1, y: 3.6 + 0.1 }, { x: 6.8 + 0.1, y: 2 + r }, { x: 8, y: 2 + r }, { x: 8, y: 4.5 }, { x: 5, y: 4.5 }], { ceiling: 6000, ...pit });
  const bay = B.room('Kund service bay (−3.0 m)', 'dining', rect(5, 7.5, 8, 10 - r), { ceiling: 6000, ...pit });
  B.room('Flight 2 (−1.5 → −3.0 m)', 'passage', rect(5, 4.5, 8, 7.5), { ceiling: 6000, floor: 'fl-sandstone', wall: '' });
  const landing = B.room('Landing (−1.5 m)', 'dining', rect(8, 2 + r, 11, 10 - r), { ceiling: 6000, ...pit });
  B.room('Flight 1 (±0 → −1.5 m)', 'passage', rect(11, 4.5, 14 - r, 7.5), { ceiling: 6000, floor: 'fl-sandstone', wall: '' });
  const stepsN = B.room('Sitting-steps north', 'other', rect(11, 7.5, 14 - r, 10 - r), { ceiling: 6000, floor: 'fl-sandstone', wall: '' });
  const stepsS = B.room('Sitting-steps south', 'other', rect(11, 2 + r, 14 - r, 4.5), { ceiling: 6000, floor: 'fl-sandstone', wall: '' });
  B.room('Escape stair', 'passage', rect(r, r, 2.6 - r, 4.5 - r), { ceiling: 7500, floor: 'fl-kota', wall: 'pt-white', ceilingFin: 'cl-paint' });
  B.room('Lift', 'shaft', rect(5 + 0.1, 2 + r, 6.8 - 0.1, 3.6 - 0.1), { ceiling: 3000, floor: '', wall: '' });

  // the kund: pool, baithak niches in the carved west wall, tables round the water
  B.put(kund, 'kund-pool', 2.75, 7.25, 0, 2300, 2300, 450, { reason: 'Octagonal pool directly under the octagonal skylight, as at Adalaj' });
  for (const y of [8.95, 7.4, 5.85]) B.put(kund, 'baithak-niche', 0.8, y, 270, 1300, 1200, 450, { reason: 'Seating niche carved into the retaining wall' });
  for (const [x, y] of [[4.1, 9.2], [4.4, 5.75], [2.2, 5.15], [3.6, 5.15], [2.0, 9.45]]) B.put(kund, 'cafe-2top', x, y, 0, 1200, 600, 750);
  B.put(kund, 'communal-6', 3.9, 3.4, 0, 1300, 1800, 750);
  B.put(bay, 'service-station', 5.9, 9.5, 180, 1500, 600, 900, { reason: 'Dumbwaiter from the kitchen pass lands here' });
  B.put(bay, 'cafe-2top', 7.35, 9.4, 0, 1200, 600, 750);
  B.put(bay, 'cafe-2top', 6.9, 8.25, 0, 1200, 600, 750);
  // the landing: four tables between the pavilion columns
  for (const [x, y] of [[8.75, 9.0], [10.25, 9.0], [8.75, 3.0], [10.25, 3.0]]) B.put(landing, 'cafe-4top', x, y, 0, 1300, 1300, 750);
  B.put(stepsN, 'step-cushions', 12.4, 8.7, 0, 2800, 2200, 100, { reason: 'Broad sitting-steps flanking flight 1, like Chand Baori' });
  B.put(stepsS, 'step-cushions', 12.4, 3.3, 0, 2800, 2200, 100);
  // pit works packages
  for (const id of ['w-excavation', 'w-retaining', 'w-waterproof', 'w-stairs', 'w-carving', 'w-lift', 'w-fire', 'w-pool-mep']) B.put(kund, id, 1.0, 3.0, 0, 400, 400, 10);
  // services
  B.lights(kund, 4500); B.lights(landing, 4500); B.lights(bay, 4500);
  for (const rm of [stepsN, stepsS]) B.lights(rm, 4500);
  B.pt(kund, 'inlet-cold', 1.4, 7.25, 300, 'Pool make-up water'); B.pt(kund, 'outlet', 4.1, 7.25, 0, 'Pool overflow to tank'); B.pt(kund, 'floor-trap', 4.6, 4.0, 0, 'Floor trap to sump');
  B.pt(kund, 'socket6', 0.25, 8.2, 450, 'Niche charging'); B.pt(kund, 'socket6', 0.25, 6.6, 450, 'Niche charging'); B.pt(kund, 'socket16', 4.85, 7.2, 300, 'Pool pump');
  B.pt(bay, 'socket16', 5.2, 9.75, 1100, 'Service station chiller'); B.pt(bay, 'inlet-cold', 6.4, 9.75, 600, 'Service water');
  B.pt(landing, 'socket6', 8.15, 6.0, 450, 'Landing charging'); B.pt(landing, 'socket6', 10.85, 6.0, 450, 'Landing charging');
  B.pt(landing, 'switchboard', 8.15, 4.8, 1200, 'Lighting scenes');
  return B;
}

const TASKS: [string, string, Task['trade'], number, string[]][] = [
  ['b1', 'Soil test and groundwater survey', 'site', 7, []],
  ['b2', 'Approvals: building permission, basement use, fire NOC drawings', 'site', 30, ['b1']],
  ['b3', 'Shoring and excavation, about 3.6 m', 'civil', 18, ['b2']],
  ['b4', 'RCC raft and retaining walls', 'civil', 25, ['b3']],
  ['b5', 'Basement waterproofing and sump', 'civil', 10, ['b4']],
  ['b6', 'Stair, landing and sitting-step structure', 'civil', 15, ['b5']],
  ['b7', 'Roof works and octagonal skylight', 'civil', 12, ['b4']],
  ['b8', 'Lift and dumbwaiter installation', 'electrical', 20, ['b6']],
  ['b9', 'MEP first fix: conduits, plumbing, sprinkler mains', 'electrical', 15, ['b6', 'b7']],
  ['b10', 'HVAC ducting, kitchen exhaust, smoke extract', 'hvac', 15, ['b9']],
  ['b11', 'Stone carving production (off site, Rajasthan)', 'civil', 60, ['b2']],
  ['b12', 'Stone cladding, jaali parapets and columns', 'civil', 25, ['b11', 'b9']],
  ['b13', 'Kitchen equipment fabrication', 'furniture', 30, ['b2']],
  ['b14', 'Floors: Kota and sandstone, stair treads', 'civil', 12, ['b12']],
  ['b15', 'Lime plaster, ceiling coffers, painting', 'painting', 15, ['b12', 'b10']],
  ['b16', 'Kund pool and filtration', 'plumbing', 8, ['b14']],
  ['b17', 'Kitchen and bar equipment installation', 'furniture', 7, ['b13', 'b15']],
  ['b18', 'Furniture, lanterns, cushions and décor', 'furniture', 7, ['b15', 'b16']],
  ['b19', 'Fire inspection, FSSAI and licences', 'site', 10, ['b17', 'b18']],
  ['b20', 'Snag list, staff training and soft launch', 'site', 7, ['b19']],
];

export function createBaoriProject(user = 'Designer'): Project {
  const p = createProject('Baori – stepwell café', user);
  p.client = { name: 'Baori café (owner to confirm)', phone: '', email: '' };
  p.address = 'Site to be confirmed · 20 × 16 m standalone plot assumed, street to the south';
  p.theme = 'traditional';
  p.prompt = 'Indian stepwell café: carved Dholpur sandstone, Kota stone, lime plaster, brass lanterns, indigo block-print cushions, terracotta, sheesham; descend 3 m below the street to an octagonal pool under a skylight; 2700 K light';
  p.brief = { ...p.brief, familySize: 100, members: '100-seat all-day café (coffee, chai, bakery, Indian-fusion plates)', mustHaves: ['bar', 'dining'], storage: 'high', budgetBand: 'luxury', budget: 36000000, vastu: false, accessibility: true, likes: 'Stepwells: Rani ki Vav, Chand Baori, Adalaj, Hampi', dislikes: 'Glossy finishes, cold light', version: 1 };
  p.styleTags = ['matte', 'carved stone', 'brass', 'indigo'];
  p.customCatalog = BAORI_CATALOG;
  p.catalogOverrides = { 'bar-stool': { rate: 16000 }, wc: { rate: 32000 }, basin: { rate: 28000 }, 'fl-kota': { rate: 140 } };
  p.settings.marginPct = 10;
  p.settings.defaultCeiling = 4500;
  p.tasks = TASKS.map(([id, name, trade, duration, deps]) => ({ id, name, trade, duration, deps, status: 'todo' }));
  p.quote.model = 'itemised';
  p.quote.milestones = [
    { label: 'Design sign-off and approvals', pct: 10 },
    { label: 'Excavation, structure and waterproofing', pct: 30 },
    { label: 'Stone, MEP and kitchen equipment', pct: 35 },
    { label: 'Finishes, furniture and installation', pct: 15 },
    { label: 'Handover after fire NOC and snag close-out', pct: 10 },
  ];
  p.quote.inclusions = [
    'Excavation, RCC raft and retaining walls, waterproofing and sump for the 3 m stepwell pit',
    'Stone stairs, landing and sitting-steps; carved sandstone cladding, jaali parapets, pavilion columns',
    'Octagonal skylight with smoke vents; street torana and jaali facade',
    'Bar pavilion counter and bar equipment; commercial kitchen equipment, hood, walk-in chiller',
    'Lift and dumbwaiter; sprinklers and fire detection; HVAC about 22 TR with kitchen ventilation',
    'Kund pool with filtration; furniture, baithak niches, cushions, lanterns and décor',
  ];
  p.quote.exclusions = [
    'Land, building shell and roof structure beyond the skylight opening',
    'Statutory fees, deposits and licence costs',
    'Crockery beyond the smallwares allowance, POS hardware, opening stock',
    'Dewatering if the groundwater survey finds a high water table (priced after the survey)',
  ];
  p.quote.terms = 'Concept-stage estimate (±20 %) for a 20 × 16 m standalone plot. Excavation, structure and waterproofing are priced after the soil and groundwater survey. Stone carving is made to order in Rajasthan with a 60-day lead time.';

  const street = streetLevel().f;
  const pit = pitLevel().f;
  p.floors = [street, pit];
  p.audit.push({ at: nowIso(), by: user, action: 'Project created from the Baori stepwell café concept: street level and stepwell pit modelled, café furniture, kitchen, works packages and construction schedule added' });
  p.versions.push(makeVersion(p, 'Concept – sunken stepwell'));
  return p;
}
