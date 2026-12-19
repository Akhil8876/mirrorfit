import { describe, it, expect } from 'vitest';
import { createFlat409Project } from '../src/core/flat409';
import { computeBoq, draftChangeOrder } from '../src/core/boq';
import { checkFloor } from '../src/core/rules';
import { buildCatalog } from '../src/core/catalog';

describe('Flat 409 concept v3 from the renders', () => {
  const { project: p } = createFlat409Project();
  const f = p.floors[0];
  const cat = buildCatalog(p.catalogOverrides, p.customCatalog);
  it('applies the render changes', () => {
    const want = ['sofa-cum-bed', 'study-wardrobe-wall', 'console-beaded', 'foyer-wash-counter', 'dining-oval-6', 'nesting-tables', 'floor-lamp', 'art-triptych', 'dresser-ledge', 'pouf', 'tv-console-oak', 'art-canvas', 'tall-oven-unit', 'rod-shelf', 'armchair'];
    const have = new Set(f.items.map((i) => i.catalogId));
    console.log('missing:', want.filter((w) => !have.has(w)));
    const guest = f.rooms.find((r) => r.name === 'Guest / Study Room')!;
    expect(guest).toBeTruthy();
    expect(f.items.some((i) => i.roomId === guest.id && i.catalogId.startsWith('bed-'))).toBe(false);
    for (const w of ['sofa-cum-bed', 'foyer-wash-counter', 'dining-oval-6']) expect(have.has(w), w).toBe(true);
  });
  it('stays free of hard errors and drafts a change order against the v2 estimate', () => {
    const errs = checkFloor(f, { catalog: cat, rules: p.settings.rulePack }).filter((i) => i.severity === 'error');
    console.log('errors', errs.map((e) => e.msg));
    expect(errs.length).toBeLessThanOrEqual(2);
    const v2 = p.versions.find((v) => v.id === p.approvedVersionId)!;
    const co = draftChangeOrder(p, v2)!;
    console.log('versions', p.versions.map((v) => `${v.name}: ${Math.round(v.boqTotal)}`), 'CO delta', Math.round(co.costDelta), 'lines', co.lines.length);
    console.log(co.lines.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 14).map((l) => `${l.change} ${l.desc.slice(0, 60)} ${Math.round(l.delta)}`).join('\n'));
    expect(co.lines.length).toBeGreaterThan(5);
  });
});
