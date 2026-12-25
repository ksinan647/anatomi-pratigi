// Ucgen BVH: isin testi ve vokselle kapanma
export function bvh(parcalar) { // [{P,I,kimlik}]
  const T = [];
  for (const m of parcalar) for (let t = 0; t < m.I.length; t += 3) {
    const v = [m.I[t], m.I[t + 1], m.I[t + 2]].map((i) => [m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]]);
    T.push({ a: v[0], b: v[1], c: v[2], k: m.kimlik, m: [0, 1, 2].map((x) => (v[0][x] + v[1][x] + v[2][x]) / 3) });
  }
  const kur = (l) => {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const t of l) for (const p of [t.a, t.b, t.c]) for (let x = 0; x < 3; x++) { if (p[x] < mn[x]) mn[x] = p[x]; if (p[x] > mx[x]) mx[x] = p[x]; }
    if (l.length <= 8) return { mn, mx, l };
    const d = [0, 1, 2].map((x) => mx[x] - mn[x]), e = d.indexOf(Math.max(...d));
    l.sort((p, q) => p.m[e] - q.m[e]);
    return { mn, mx, s: kur(l.slice(0, l.length >> 1)), r: kur(l.slice(l.length >> 1)) };
  };
  return T.length ? kur(T) : null;
}
export function isin(kok, o, d, enAz = 1e-4) {
  let en = Infinity, k = null;
  const iv = d.map((x) => 1 / (x || 1e-12));
  const y = [kok];
  while (y.length) {
    const n = y.pop(); if (!n) continue;
    let t0 = enAz, t1 = en;
    for (let x = 0; x < 3; x++) { let a = (n.mn[x] - o[x]) * iv[x], b = (n.mx[x] - o[x]) * iv[x]; if (a > b) { const s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b; }
    if (t0 > t1 + 1e-9) continue;
    if (!n.l) { y.push(n.s, n.r); continue; }
    for (const q of n.l) {
      const e1x = q.b[0] - q.a[0], e1y = q.b[1] - q.a[1], e1z = q.b[2] - q.a[2], e2x = q.c[0] - q.a[0], e2y = q.c[1] - q.a[1], e2z = q.c[2] - q.a[2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const sx = o[0] - q.a[0], sy = o[1] - q.a[1], sz = o[2] - q.a[2], u = (sx * px + sy * py + sz * pz) / det;
      if (u < -1e-6 || u > 1 + 1e-6) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < -1e-6 || u + v > 1 + 1e-6) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (t > enAz && t < en) { en = t; k = q.k; }
    }
  }
  return k === null ? null : { t: en, k };
}
export function kapanma(parcalar, yaricap) { // her parcaya m.AO yazar
  const h = Math.max(0.08, yaricap / 110), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const m of parcalar) for (let i = 0; i < m.P.length; i += 3) for (let x = 0; x < 3; x++) { mn[x] = Math.min(mn[x], m.P[i + x]); mx[x] = Math.max(mx[x], m.P[i + x]); }
  const o = mn.map((v) => v - 3 * h), n = [0, 1, 2].map((x) => Math.ceil((mx[x] + 3 * h - o[x]) / h) + 1);
  const V = new Uint8Array(n[0] * n[1] * n[2]);
  const at = (x, y, z) => { const i = Math.floor((x - o[0]) / h), j = Math.floor((y - o[1]) / h), k = Math.floor((z - o[2]) / h); return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : i + n[0] * (j + n[1] * k); };
  for (const m of parcalar) for (let t = 0; t < m.I.length; t += 3) {
    const [a, b, c] = [m.I[t], m.I[t + 1], m.I[t + 2]].map((i) => [m.P[3 * i], m.P[3 * i + 1], m.P[3 * i + 2]]);
    const s = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])) / (h * 0.7)));
    for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = i / s, v = j / s, q = at(...[0, 1, 2].map((x) => a[x] + u * (b[x] - a[x]) + v * (c[x] - a[x]))); if (q >= 0) V[q] = 1; }
  }
  const yonler = [];
  for (let i = 0; i < 20; i++) { const z = 1 - (i + 0.5) / 20, r = Math.sqrt(1 - z * z), f = i * 2.39996; yonler.push([r * Math.cos(f), r * Math.sin(f), z]); }
  for (const m of parcalar) {
    m.AO = new Float32Array(m.P.length / 3);
    for (let i = 0; i < m.AO.length; i++) {
      const nx = m.N[3 * i], ny = m.N[3 * i + 1], nz = m.N[3 * i + 2];
      let tx = Math.abs(nx) < 0.9 ? 1 : 0, ty = 1 - tx, tz = 0;
      const d = tx * nx + ty * ny; tx -= d * nx; ty -= d * ny; tz -= d * nz;
      const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const px = m.P[3 * i] + nx * h * 1.8, py = m.P[3 * i + 1] + ny * h * 1.8, pz = m.P[3 * i + 2] + nz * h * 1.8;
      let kapali = 0, top = 0;
      for (const [a, b, c] of yonler) {
        const dx = a * tx + b * bx + c * nx, dy = a * ty + b * by + c * ny, dz = a * tz + b * bz + c * nz;
        top += c;
        for (let s = 0; s < 9; s++) { const r = s * h * 1.3, q = at(px + dx * r, py + dy * r, pz + dz * r); if (q < 0) break; if (V[q]) { kapali += c * (1 - s / 11); break; } }
      }
      m.AO[i] = Math.max(0.25, 1 - 0.85 * kapali / top);
    }
  }
}
