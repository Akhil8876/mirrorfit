import { describe, it, expect } from 'vitest';
import { createBaoriProject } from '../src/core/baori';
import { computeBoq } from '../src/core/boq';
import { checkFloor } from '../src/core/rules';
import { buildCatalog, itemById } from '../src/core/catalog';
import { schedule } from '../src/core/project';

describe('Baori stepwell café project', () => {
  const p = createBaoriProject();
  const cat = buildCatalog(p.catalogOverrides, p.customCatalog);
  it('seats about 100 across both levels', () => {
    const per: Record<string, number> = { 'cafe-2top': 2, 'cafe-4top': 4, 'communal-6': 6, 'baithak-niche': 4, 'step-cushions': 8, 'jharokha-counter': 2, 'bar-stool': 1 };
    const seats = p.floors.flatMap((f) => f.items).reduce((s, i) => s + (per[i.catalogId] ?? 0), 0);
    console.log('seats', seats);
    expect(seats).toBeGreaterThanOrEqual(90);
  });
  it('has no hard rule errors', () => {
    for (const f of p.floors) {
      const errs = checkFloor(f, { catalog: cat, rules: p.settings.rulePack, accessibility: true }).filter((i) => i.severity === 'error');
      console.log(f.name, errs.map((e) => e.msg));
      expect(errs).toEqual([]);
    }
    for (const f of p.floors) for (const i of f.items) expect(itemById(cat, i.catalogId), i.catalogId).toBeTruthy();
  });
  it('prices the whole build', () => {
    const b = computeBoq(p);
    const groups: Record<string, number> = {};
    for (const l of b.lines) groups[l.group] = (groups[l.group] ?? 0) + l.amount;
    console.log(Object.entries(groups).map(([g, v]) => `${g}: ${(v / 1e5).toFixed(1)} L`).join(' | '));
    console.log('subtotal', (b.subtotal / 1e7).toFixed(2), 'Cr; total incl margin+GST', (b.total / 1e7).toFixed(2), 'Cr');
    const s = schedule(p.tasks, '2027-01-04');
    console.log('programme days', Math.max(...Object.values(s).map((x) => x.es)) + 7);
    expect(b.subtotal).toBeGreaterThan(2e7);
  });
});
