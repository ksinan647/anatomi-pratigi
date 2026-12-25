import fs from 'node:fs';
// Uretilen GLB'yi geri okur (cizim araci ve testler)
export function glbOku(yol) {
  const b = fs.readFileSync(yol);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB degil');
  const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n);
  const oku = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = a.type === 'VEC3' ? 3 : 1;
    const [boy, fn, bol] = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 1] }[a.componentType];
    const adim = v.byteStride || boy * k, r = new Float64Array(a.count * k);
    for (let s = 0; s < a.count; s++) for (let x = 0; x < k; x++) r[s * k + x] = bin[fn](v.byteOffset + s * adim + x * boy) / (a.normalized ? bol : 1);
    return r;
  };
  const dugum = new Map();
  for (const d of j.nodes) {
    dugum.set(d.name, j.meshes[d.mesh].primitives.map((p) => {
      const P = oku(p.attributes.POSITION);
      for (let i = 0; i < P.length; i++) P[i] = P[i] * d.scale[i % 3] + d.translation[i % 3];
      return { yuz: p.extras.yuz, P, N: oku(p.attributes.NORMAL), AO: oku(p.attributes._AO), K: p.attributes._KENAR !== undefined ? oku(p.attributes._KENAR) : null, I: Uint32Array.from(oku(p.indices)) };
    }));
  }
  return { json: j, dugum };
}
