// hilum sirasi (onden arkaya v. renalis, a. renalis, pelvis renalis)
import test from 'node:test';
import assert from 'node:assert/strict';
import { glbOku } from './lib/glboku.mjs';

const { dugum } = glbOku(new URL('../veri/bobrek.glb', import.meta.url).pathname);
const noktalar = (id) => [...dugum].filter(([n]) => n.split('@')[0] === id).flatMap(([, ps]) => ps.filter((p) => p.yuz === 'dis'))
  .flatMap((p) => Array.from({ length: p.P.length / 3 }, (_, i) => [p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2]]));

test('bobrek hilumu: onden arkaya v. renalis, a. renalis, pelvis renalis', () => {
  const pel = noktalar('pelvis-renalis');
  const x0 = Math.min(...pel.map((p) => p[0])); // pelvisin ic (medial) ucu; hilum -X'te
  const dilim = (id) => { const d = noktalar(id).filter((p) => p[0] > x0 - 0.6 && p[0] < x0 + 0.6); assert.ok(d.length > 10, `${id} hilumda yok`); return d.reduce((s, p) => s + p[2], 0) / d.length; };
  const v = dilim('v-renalis'), a = dilim('a-renalis'), p = dilim('pelvis-renalis');
  assert.ok(v > a + 0.25, `ven ${v.toFixed(2)} arter ${a.toFixed(2)}`);
  assert.ok(a > p + 0.25, `arter ${a.toFixed(2)} pelvis ${p.toFixed(2)}`);
});
