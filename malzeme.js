// malzeme.js: boyalı ve vernikli laboratuvar maketi malzemeleri. Bütün desen kodla üretilir ve model
// uzayında (cm, dünya konumu) örneklenir: yüzey döndürünce kaymaz.
import * as THREE from 'three';
import { tohumlu } from './motor.js';

// 64^3 döşenebilir gürültü: R yumuşak, G hücre merkezine uzaklık (F1), B hücre sınırı (F2-F1), A ikinci yumuşak.
function gurultuDokusu() {
  const N = 64, H = 8, r = tohumlu(20261221);
  const deger = (n) => {
    const k = new Float32Array(n * n * n).map(() => r());
    const al = (x, y, z) => k[((x % n) + n) % n + n * ((((y % n) + n) % n) + n * (((z % n) + n) % n))];
    const y = (t) => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
    return (u, v, w) => {
      const x = u * n, yy = v * n, z = w * n, xi = Math.floor(x), yi = Math.floor(yy), zi = Math.floor(z);
      const fx = y(x - xi), fy = y(yy - yi), fz = y(z - zi);
      return L(L(L(al(xi, yi, zi), al(xi + 1, yi, zi), fx), L(al(xi, yi + 1, zi), al(xi + 1, yi + 1, zi), fx), fy),
        L(L(al(xi, yi, zi + 1), al(xi + 1, yi, zi + 1), fx), L(al(xi, yi + 1, zi + 1), al(xi + 1, yi + 1, zi + 1), fx), fy), fz);
    };
  };
  const a1 = deger(8), a2 = deger(16), b1 = deger(8), b2 = deger(16);
  const nokta = new Float32Array(H * H * H * 3).map(() => 0.1 + 0.8 * r());
  const veri = new Uint8Array(N * N * N * 4);
  let i = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = z / N;
    const px = u * H, py = v * H, pz = w * H, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
    let f1 = 9, f2 = 9;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const gx = cx + dx, gy = cy + dy, gz = cz + dz;
      const j = 3 * (((gx + H) % H) + H * (((gy + H) % H) + H * ((gz + H) % H)));
      const ex = gx + nokta[j] - px, ey = gy + nokta[j + 1] - py, ez = gz + nokta[j + 2] - pz;
      const d = ex * ex + ey * ey + ez * ez;
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    f1 = Math.sqrt(f1); f2 = Math.sqrt(f2);
    veri[i++] = 255 * (a1(u, v, w) * 0.68 + a2(u, v, w) * 0.32);
    veri[i++] = 255 * Math.min(1, f1);
    veri[i++] = 255 * Math.min(1, f2 - f1);
    veri[i++] = 255 * (b1(u, v, w) * 0.6 + b2(u, v, w) * 0.4);
  }
  const t = new THREE.Data3DTexture(veri, N, N, N);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
let gurultu = null;

// ---------- hareket: bütün ağlar aynı alanı kullanır, komşular birbirinden kopmaz; kesit kapağı yüzeyiyle oynar ----------
export const BOLGE = 6;
const HAREKET_GLSL = `
uniform vec4 uBolgeC[${BOLGE}], uBolgeD[${BOLGE}];   // C: merkez, yarıçap · D: öteleme, oransal büyüme
uniform float uAlan, uSis, uDonA;
uniform vec3 uOtele, uDonP, uKayma, uSolukC;
uniform vec4 uKapakC, uKapakE, uSoluk;                // kapak: merkez, yarıçap · eksen, açıklık · soluk: yApex, yKubbe, yKenar, cm
vec3 hareket(vec3 w, vec3 n) {
  vec3 q = w - uKayma;                                 // açılma ötelemesi düğümde; alan yerinde hesaplanır
  vec3 s = q;
  if (uKapakE.w > 0.0) {
    vec3 r = q - uKapakC.xyz; vec3 dik = r - uKapakE.xyz * dot(r, uKapakE.xyz);
    float u = length(dik), k = clamp(1.0 - u / uKapakC.w, 0.0, 1.0);
    s += (dik / max(u, 1e-4)) * (k * uKapakC.w * 0.65 * uKapakE.w) + uKapakE.xyz * (k * uKapakC.w * 0.7 * uKapakE.w);
  }
  if (uDonA != 0.0) {
    vec3 r = s - uDonP; float c = cos(uDonA), sn = sin(uDonA);
    s = uDonP + vec3(r.x, r.y * c - r.z * sn, r.y * sn + r.z * c);
  }
  s += uOtele + n * uSis;
  for (int i = 0; i < ${BOLGE}; i++) {
    if (uBolgeC[i].w <= 0.0) continue;
    vec3 r = q - uBolgeC[i].xyz;
    float a = exp(-dot(r, r) / (uBolgeC[i].w * uBolgeC[i].w)) * uAlan;
    s += a * (uBolgeD[i].xyz + r * uBolgeD[i].w);
  }
  if (uSoluk.w != 0.0) {
    float h = clamp((uSoluk.x - q.y) / (uSoluk.x - uSoluk.y), 0.0, 1.0) * smoothstep(uSoluk.z - 1.0, uSoluk.y - 2.0, q.y);
    s.y += uSoluk.w * h;
    s.xz += (q.xz - uSolukC.xz) * (-uSoluk.w * 0.035) * h;
  }
  return s + uKayma;
}
`;
const PROJE = `vec4 dunya = modelMatrix * vec4(transformed, 1.0);
  dunya.xyz = hareket(dunya.xyz, normalize(mat3(modelMatrix) * objectNormal));
  vec4 mvPosition = viewMatrix * dunya;
  gl_Position = projectionMatrix * mvPosition;`;
// Vector4() varsayılanı (0,0,0,1): w burada yarıçap, büyüme ve genlik olduğu için dinlenmede açıkça 0 olmalı.
const sifir4 = () => new THREE.Vector4(0, 0, 0, 0);
export const hareketUniformlari = () => ({
  uBolgeC: { value: Array.from({ length: BOLGE }, () => sifir4()) },
  uBolgeD: { value: Array.from({ length: BOLGE }, () => sifir4()) },
  uAlan: { value: 1 }, uSis: { value: 0 }, uDonA: { value: 0 },
  uOtele: { value: new THREE.Vector3() }, uDonP: { value: new THREE.Vector3() }, uKayma: { value: new THREE.Vector3() },
  uSolukC: { value: new THREE.Vector3() }, uKapakC: { value: sifir4() }, uKapakE: { value: sifir4() },
  uSoluk: { value: sifir4() },
});

// Her doku: GLSL gövdesi. Girdiler p (cm), L (lif yönü), M (merkez), e (kesit kenarına uzaklık, cm).
// Çıktılar: renk, purz (pürüzlülük), h (kabartı, cm), vern (vernik 0-1). G(q,f): santimde f özellik.
// "dis" organ yüzeyi, "kesit" kapak; kesit yoksa dis kullanılır.
const DOKU = {
  kas: {
    dis: `vec3 q = lifli(p, L, 0.93); vec4 a = G(q, 7.0), b = G(q, 19.0);
      renk *= 0.74 + 0.52 * a.r + 0.30 * (b.a - 0.5);
      renk = mix(renk, vec3(0.80,0.55,0.48), smoothstep(0.62, 0.80, b.r) * 0.32);
      h = a.r * 0.045 + b.r * 0.022; purz = 0.40; vern = 0.55;`,
    kesit: `vec4 a = G(p, 4.2), b = G(p, 11.0);
      vec4 c = G(lifli(p, L, 0.8), 12.0);
      renk *= 0.86 + 0.18 * a.a + 0.22 * (c.r - 0.5);
      renk = mix(vec3(0.82,0.62,0.55), renk, 0.55 + 0.45 * smoothstep(0.01, 0.09, a.b));
      renk *= 0.93 + 0.12 * smoothstep(0.02, 0.2, b.b);
      h = 0.012 * a.b; purz = 0.52; vern = 0.3;`,
  },
  tendon: {
    dis: `vec3 q = lifli(p, L, 0.965); vec4 a = G(q, 11.0), b = G(q, 27.0);
      renk = mix(renk, vec3(0.86,0.83,0.76), 0.35);
      renk *= 0.80 + 0.30 * a.r + 0.14 * b.a; h = a.r * 0.02 + b.r * 0.008; purz = 0.30; vern = 0.75;`,
  },
  kemik: {
    dis: `vec4 a = G(p, 1.3), b = G(p, 9.0);
      renk *= 0.88 + 0.22 * a.r + 0.06 * b.a;
      renk *= 1.0 - 0.28 * (1.0 - smoothstep(0.16, 0.30, b.g)) * smoothstep(0.45, 0.7, a.a);
      h = a.r * 0.03 + b.r * 0.012; purz = 0.50; vern = 0.30;`,
    kesit: `vec4 a = G(p, 4.6), b = G(p, 1.2);
      float ic = smoothstep(0.17, 0.27, e + (b.r - 0.5) * 0.12);
      float duvar = 1.0 - smoothstep(0.07, 0.24, a.b);
      vec3 ilik = mix(vec3(0.20,0.035,0.03), vec3(0.42,0.11,0.08), a.a);
      vec3 sunger = mix(ilik, renk * 0.92, duvar);
      renk = mix(renk * (0.96 + 0.1 * a.r), sunger, ic);
      h = duvar * ic * 0.03; purz = 0.55; vern = 0.22;`,
  },
  kikirdak: {
    dis: `vec4 a = G(p, 1.1); renk *= 0.93 + 0.14 * a.r; h = a.a * 0.012; purz = 0.44; vern = 0.5;`,
    kesit: `vec4 a = G(p, 1.8), b = G(p, 9.0); renk = mix(renk, vec3(0.75,0.84,0.88), 0.22) * (0.94 + 0.10 * a.r);
      renk *= 1.0 - 0.10 * (1.0 - smoothstep(0.14, 0.26, b.g)); h = 0.0; purz = 0.66; vern = 0.10;`,
  },
  yag: {
    dis: `vec4 a = G(p, 2.6), b = G(p, 9.0);
      float ara = smoothstep(0.02, 0.22, a.b);
      renk = mix(renk * vec3(0.62,0.45,0.25), renk * (0.92 + 0.28 * a.a), ara);
      h = (1.0 - a.g) * 0.11 + b.r * 0.012; purz = 0.36; vern = 0.65;`,
  },
  deri: {
    dis: `vec4 a = G(p, 1.6), b = G(p, 13.0); renk *= 0.92 + 0.16 * a.r + 0.06 * b.a; h = b.g * 0.01 + a.r * 0.02; purz = 0.48; vern = 0.3;`,
    kesit: `vec4 a = G(p, 3.0);
      vec3 yagR = mix(vec3(0.55,0.33,0.07), vec3(0.80,0.58,0.16) * (0.9 + 0.3 * a.a), smoothstep(0.02, 0.2, a.b));
      float der = smoothstep(0.16, 0.30, e + (a.r - 0.5) * 0.12);
      renk = mix(renk, yagR, der);
      renk = mix(vec3(0.36,0.17,0.12), renk, smoothstep(0.07, 0.11, e));
      h = der * (1.0 - a.g) * 0.04; purz = 0.46; vern = 0.35;`,
  },
  mukoza: {
    dis: `vec4 a = G(p, 1.1), b = G(p, 2.1), c = G(p, 5.5);
      renk *= 0.88 + 0.24 * a.r;
      float d1 = 1.0 - smoothstep(0.0, 0.055, abs(b.r - 0.5)), d2 = 1.0 - smoothstep(0.0, 0.07, abs(c.a - 0.5));
      renk = mix(renk, renk * vec3(0.72,0.30,0.34), max(d1 * 0.7, d2 * 0.4) * smoothstep(0.35, 0.65, a.a));
      h = a.r * 0.05 + c.r * 0.008; purz = 0.24; vern = 1.0;`,
    kesit: `vec4 a = G(p, 3.4), b = G(p, 8.0);
      renk *= 0.86 + 0.28 * a.r;
      renk = mix(renk, vec3(0.83,0.56,0.52), (1.0 - smoothstep(0.03, 0.13, b.b)) * 0.45);
      renk = mix(vec3(0.82,0.52,0.50), renk, smoothstep(0.08, 0.16, e));
      h = 0.0; purz = 0.45; vern = 0.35;`,
  },
  mesane: {
    dis: `vec4 a = G(p + G(p, 0.7).raa * 0.5, 1.5), c = G(p, 6.0);
      float kivrim = 1.0 - smoothstep(0.0, 0.16, abs(a.r - 0.5));
      renk *= 0.84 + 0.26 * kivrim + 0.08 * c.a; h = kivrim * 0.11; purz = 0.27; vern = 0.95;`,
    kesit: `vec3 q = p + G(p, 1.4).raa * 0.35; vec4 a = G(q, 5.0);
      renk *= 0.80 + 0.36 * a.r; renk = mix(renk, vec3(0.80,0.55,0.50), (1.0 - smoothstep(0.02, 0.12, a.b)) * 0.5);
      renk = mix(vec3(0.84,0.60,0.56), renk, smoothstep(0.1, 0.18, e)); h = 0.01 * a.b; purz = 0.46; vern = 0.35;`,
  },
  bagirsak: {
    dis: `vec4 a = G(p, 1.0), c = G(p, 6.0);
      float halka = pow(0.5 + 0.5 * sin(dot(p, L) * 11.0 + a.r * 7.0), 2.0);
      renk *= 0.86 + 0.18 * halka + 0.12 * c.r; h = halka * 0.07 + c.r * 0.01; purz = 0.28; vern = 0.9;`,
    kesit: `vec4 a = G(p, 5.0); float ic = smoothstep(0.12, 0.2, e + (a.r - 0.5) * 0.1);
      renk = mix(renk * vec3(0.78,0.55,0.52) * (0.9 + 0.3 * a.a), mix(renk, vec3(0.88,0.62,0.55), 0.35) * (0.85 + 0.3 * a.r), ic);
      h = 0.0; purz = 0.46; vern = 0.35;`,
  },
  arter: { dis: `vec4 a = G(p, 1.4); renk *= 0.92 + 0.16 * a.r; h = a.a * 0.008; purz = 0.24; vern = 1.0;`,
    kesit: `float duvar = 1.0 - smoothstep(0.09, 0.13, e); renk = mix(renk * 0.35, mix(renk, vec3(0.9,0.68,0.6), 0.35), duvar); h = 0.0; purz = 0.4; vern = 0.5;` },
  ven: { dis: `vec4 a = G(p, 1.4); renk *= 0.92 + 0.16 * a.r; h = a.a * 0.008; purz = 0.24; vern = 1.0;`,
    kesit: `float duvar = 1.0 - smoothstep(0.07, 0.11, e); renk = mix(renk * 0.35, mix(renk, vec3(0.62,0.74,0.92), 0.35), duvar); h = 0.0; purz = 0.4; vern = 0.5;` },
  sinir: {
    dis: `vec3 q = lifli(p, L, 0.96); vec4 a = G(q, 13.0); renk *= 0.78 + 0.45 * a.r; h = a.r * 0.015; purz = 0.34; vern = 0.7;`,
  },
  safra: { dis: `vec4 a = G(p, 1.5), b = G(p, 8.0); renk *= 0.86 + 0.26 * a.r + 0.06 * b.a; h = a.a * 0.02; purz = 0.22; vern = 1.0;`,
    kesit: `float duvar = 1.0 - smoothstep(0.09, 0.14, e); renk = mix(renk * 0.45, mix(renk, vec3(0.8,0.85,0.6), 0.3), duvar); h = 0.0; purz = 0.4; vern = 0.5;` },
  beyin: {
    dis: `vec4 a = G(p, 1.4), b = G(p, 1.9);
      renk *= 0.90 + 0.2 * a.r;
      renk = mix(renk, vec3(0.45,0.08,0.07), (1.0 - smoothstep(0.0, 0.03, abs(b.a - 0.5))) * 0.4);
      h = a.a * 0.02; purz = 0.34; vern = 0.7;`,
    kesit: `vec4 a = G(p, 2.2), b = G(p, 12.0);
      float kabuk = 1.0 - smoothstep(0.30, 0.36, e + (a.r - 0.5) * 0.22);
      vec3 ak = vec3(0.79,0.73,0.62) * (0.94 + 0.1 * a.a);
      renk = mix(ak, renk * (0.9 + 0.2 * b.r), kabuk); h = 0.0; purz = 0.46; vern = 0.35;`,
  },
  beyincik: {
    dis: `vec4 a = G(p, 1.2); float yaprak = abs(sin(p.y * 16.0 + a.r * 6.0));
      renk *= 0.74 + 0.36 * sqrt(yaprak); h = sqrt(yaprak) * 0.07; purz = 0.36; vern = 0.6;`,
    kesit: `vec4 a = G(p, 2.0), b = G(p, 4.5);
      float dal = sin(e * 26.0 + b.r * 13.0 + a.a * 8.0);
      float ak = smoothstep(0.35, 0.75, dal) * smoothstep(0.12, 0.3, e) + smoothstep(0.75, 1.0, e);
      renk = mix(renk * (0.9 + 0.2 * a.r), vec3(0.80,0.74,0.63), clamp(ak, 0.0, 1.0)); h = 0.0; purz = 0.45; vern = 0.35;`,
  },
  akcak: {
    dis: `vec3 q = lifli(p, L, 0.9); vec4 a = G(q, 9.0); renk *= 0.88 + 0.22 * a.r; h = a.r * 0.012; purz = 0.36; vern = 0.6;`,
  },
  akciger: {
    dis: `vec4 w = G(p, 0.9); vec4 a = G(p + (w.raa - 0.5) * 0.55, 1.15), b = G(p, 7.0);
      float cizgi = 1.0 - smoothstep(0.015, 0.11, a.b);
      renk *= 0.90 + 0.22 * w.a + 0.06 * b.r;
      renk = mix(renk, renk * vec3(0.66,0.50,0.54), cizgi * 0.75);
      h = smoothstep(0.0, 0.3, a.b) * 0.10 + b.r * 0.004; purz = 0.32; vern = 0.8;`,
    kesit: `vec4 a = G(p, 3.3), b = G(p, 8.0);
      renk = mix(renk, renk * vec3(0.66,0.40,0.45), 0.8) * (0.82 + 0.3 * b.r);     // kesitte kanlı, koyu
      float delik = 1.0 - smoothstep(0.17, 0.24, a.g), halka = (1.0 - smoothstep(0.24, 0.33, a.g)) - delik;
      renk = mix(renk, renk * 0.35, delik); renk = mix(renk, vec3(0.86,0.66,0.62), halka * 0.55);
      h = -delik * 0.04; purz = 0.44; vern = 0.4;`,
  },
  bronsagaci: {
    dis: `vec4 a = G(p, 1.5); float halka = pow(0.5 + 0.5 * sin(dot(p, L) * 17.0 + a.r * 2.0), 3.0);
      renk *= 0.90 + 0.14 * halka + 0.08 * a.a; h = halka * 0.025; purz = 0.26; vern = 0.95;`,
  },
  kalpkasi: {
    dis: `vec3 q = lifli(p + (G(p, 0.5).raa - 0.5) * 1.3, L, 0.9); vec4 a = G(q, 6.0), b = G(q, 17.0);
      renk *= 0.76 + 0.48 * a.r + 0.2 * (b.a - 0.5); h = a.r * 0.04 + b.r * 0.016; purz = 0.32; vern = 0.75;`,
    kesit: `vec3 q = lifli(p, L, 0.75); vec4 a = G(q, 7.0), b = G(p, 12.0);
      renk *= 0.80 + 0.34 * a.r; renk = mix(renk, vec3(0.78,0.50,0.45), (1.0 - smoothstep(0.02, 0.1, b.b)) * 0.3);
      h = 0.008 * a.r; purz = 0.46; vern = 0.35;`,
  },
  kapak: {
    dis: `vec4 a = G(lifli(p, L, 0.9), 12.0); renk = mix(renk, vec3(0.9,0.86,0.78), 0.25) * (0.88 + 0.22 * a.r); h = a.r * 0.01; purz = 0.3; vern = 0.8;`,
  },
  'bobrek-korteks': {
    // organ yüzeyi: koyu, cilalı kapsül
    dis: `vec4 a = G(p, 0.8), b = G(p, 7.0); renk *= 0.82 + 0.3 * a.r + 0.08 * b.a; h = a.a * 0.025 + b.r * 0.004; purz = 0.20; vern = 1.0;`,
    kesit: `vec3 d = p - M; vec3 n = normalize(d * vec3(1.0, 1.0, 0.2));
      vec4 isin = G(n * 26.0 + d * 0.025, 2.6), kalin = G(n * 9.0 + d * 0.02, 2.6), tane = G(p, 9.0);
      renk *= 0.80 + 0.24 * G(p, 1.2).r + 0.22 * kalin.a;
      renk = mix(renk, renk * 1.7 + vec3(0.14,0.08,0.05), smoothstep(0.50, 0.74, isin.r) * 0.6);
      renk = mix(renk, renk * 0.50, smoothstep(0.50, 0.70, isin.a) * 0.6);
      renk = mix(renk, renk * 0.45, (1.0 - smoothstep(0.20, 0.34, tane.g)) * 0.55);
      h = tane.g * 0.012; purz = 0.34; vern = 0.6;`,
  },
  'bobrek-piramit': {
    dis: `vec3 d = p - M; vec3 n = normalize(d * vec3(1.0, 1.0, 0.2));
      vec4 isin = G(n * 30.0 + d * 0.02, 2.6), ince = G(n * 52.0 + d * 0.02, 2.6);
      renk *= 0.72 + 0.34 * G(p, 1.6).r + 0.34 * isin.a;
      renk = mix(renk, vec3(0.80,0.52,0.48), smoothstep(0.54, 0.74, ince.r) * 0.45 + smoothstep(0.62, 0.80, isin.r) * 0.25);
      h = isin.r * 0.020 + ince.r * 0.010; purz = 0.30; vern = 0.75;`,
  },
  'bobrek-pelvis': {
    dis: `vec4 a = G(p, 1.3), b = G(p, 6.0); renk *= 0.93 + 0.14 * a.r + 0.05 * b.a; h = a.a * 0.016; purz = 0.40; vern = 0.55;`,
    kesit: `vec4 a = G(p, 3.0); renk *= 0.9 + 0.18 * a.r; renk = mix(renk * 1.15, renk * 0.82, smoothstep(0.06, 0.14, e)); h = 0.0; purz = 0.44; vern = 0.35;`,
  },
  pankreas: {
    dis: `vec4 w = G(p, 1.2); vec4 a = G(p + (w.raa - 0.5) * 0.3, 3.1), b = G(p, 9.0);
      float ara = smoothstep(0.015, 0.2, a.b);
      renk = mix(renk * vec3(0.55,0.42,0.32), renk * (0.88 + 0.3 * a.a + 0.08 * b.r), ara);
      h = ara * 0.07 + (1.0 - a.g) * 0.04 + b.r * 0.01; purz = 0.36; vern = 0.65;`,
  },
  karaciger: { dis: `vec4 a = G(p, 0.9), b = G(p, 10.0); renk *= 0.86 + 0.24 * a.r + 0.1 * b.g; h = a.a * 0.02 + b.g * 0.006; purz = 0.24; vern = 0.95;`,
    kesit: `vec4 a = G(p, 5.0); renk *= 0.82 + 0.3 * a.g; renk = mix(renk, vec3(0.75,0.55,0.45), 1.0 - smoothstep(0.1, 0.18, a.g)); h = 0.0; purz = 0.45; vern = 0.35;` },
  dalak: { dis: `vec4 a = G(p, 0.9), b = G(p, 9.0); renk *= 0.84 + 0.28 * a.r + 0.08 * b.a; h = a.a * 0.025 + b.r * 0.005; purz = 0.26; vern = 0.9;`,
    kesit: `vec4 a = G(p, 3.5), b = G(p, 9.0); renk *= 0.8 + 0.3 * b.r; renk = mix(renk, vec3(0.80,0.62,0.62), (1.0 - smoothstep(0.16, 0.26, a.g)) * 0.7); h = 0.0; purz = 0.45; vern = 0.35;` },
  bez: {
    dis: `vec4 a = G(p, 4.5), b = G(p, 1.0); float ara = smoothstep(0.015, 0.2, a.b);
      renk *= 0.68 + 0.32 * ara + 0.2 * b.r; h = ara * 0.05; purz = 0.36; vern = 0.65;`,
  },
  testis: {
    dis: `vec4 a = G(p, 1.2), b = G(p, 2.2); renk *= 0.92 + 0.14 * a.r;
      renk = mix(renk, vec3(0.55,0.16,0.18), (1.0 - smoothstep(0.0, 0.028, abs(b.r - 0.5))) * 0.55); h = a.a * 0.01; purz = 0.24; vern = 1.0;`,
    kesit: `vec3 d = p - M; vec4 isin = G(normalize(d) * 4.0 + d * 0.1, 2.6), tub = G(p, 8.0);
      renk *= 0.85 + 0.28 * tub.b;
      renk = mix(renk, vec3(0.90,0.86,0.76), (1.0 - smoothstep(0.0, 0.06, abs(isin.r - 0.5))) * 0.8);
      renk = mix(vec3(0.90,0.87,0.80), renk, smoothstep(0.08, 0.13, e)); h = tub.b * 0.01; purz = 0.42; vern = 0.4;`,
  },
  erektil: {
    dis: `vec4 a = G(p, 4.0); renk *= 0.82 + 0.3 * a.r; h = a.b * 0.02; purz = 0.34; vern = 0.65;`,
    kesit: `vec4 a = G(p, 5.5), b = G(p, 1.5);
      float bag = 1.0 - smoothstep(0.05, 0.2, a.b);
      renk = mix(renk * (0.30 + 0.3 * b.r), mix(renk, vec3(0.82,0.62,0.56), 0.45), bag);
      renk = mix(vec3(0.85,0.76,0.66), renk, smoothstep(0.09, 0.15, e)); h = bag * 0.02; purz = 0.45; vern = 0.35;`,
  },
  uterus: {
    dis: `vec3 q = lifli(p + (G(p, 0.8).raa - 0.5) * 0.9, L, 0.85); vec4 a = G(q, 6.0);
      renk *= 0.88 + 0.24 * a.r; h = a.r * 0.02; purz = 0.30; vern = 0.8;`,
    kesit: `vec3 q = p + (G(p, 0.9).raa - 0.5) * 1.1; vec4 a = G(q, 3.0);
      float kivrim = 1.0 - smoothstep(0.0, 0.07, abs(a.r - 0.5));
      renk *= 0.86 + 0.2 * G(p, 9.0).a; renk = mix(renk, vec3(0.85,0.62,0.56), kivrim * 0.6); h = 0.0; purz = 0.45; vern = 0.35;`,
  },
  zar: {
    dis: `vec4 a = G(lifli(p, L, 0.94), 10.0), b = G(p, 1.0); renk *= 0.74 + 0.40 * a.r + 0.14 * b.a; h = a.r * 0.045; purz = 0.32; vern = 0.75;`,
  },
  // adlandırılmamış yumuşak doku: arkalık gibi düz boyalı, dikkat çekmez
  dolgu: {
    dis: `vec4 a = G(p, 0.7), b = G(p, 6.0); renk *= 0.93 + 0.12 * a.r + 0.04 * b.a; h = a.a * 0.02; purz = 0.55; vern = 0.2;`,
  },
  dis: {
    dis: `vec4 a = G(p, 1.5); renk *= 0.95 + 0.08 * a.r; h = 0.0; purz = 0.18; vern = 1.0;`,
  },
};
export const DOKULAR = Object.keys(DOKU);

/**
 * @param {object} yapi  veri/<model>.json içindeki yapı
 * @param {object} o     { kesit: bool, ao: bool, kenar: bool, merkez: Vector3 }
 */
export function malzemeKur(yapi, o) {
  gurultu ??= gurultuDokusu();
  const dolgu = !!yapi.sematik && /dolgu/i.test(`${yapi.kaynak} ${yapi.turkce}`);
  const tur = dolgu ? 'dolgu' : DOKU[yapi.doku] ? yapi.doku : 'zar';
  const yuz = o.kesit && DOKU[tur].kesit ? 'kesit' : 'dis';
  const govde = DOKU[tur][yuz];
  const saydam = yapi.saydam ?? 1;
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(yapi.renk ?? '#b9877a'),
    roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: o.kesit ? 0.34 : 0.16,
    specularIntensity: 0.55, side: THREE.DoubleSide,
    transparent: saydam < 1, opacity: saydam, depthWrite: saydam >= 1,
  });
  const u = {
    uGur: { value: gurultu },
    uLif: { value: new THREE.Vector3(...(yapi.lif ?? [0, 1, 0])).normalize() },
    uMerkez: { value: o.merkez.clone() },
    uVurgu: { value: 0 }, uSolgun: { value: 0 },
    uKirp: { value: new THREE.Vector4(0, 0, 1, 1e6) }, uDalga: { value: 0 }, uDalgaT: { value: 0 }, uSolma: { value: 0 },
    ...hareketUniformlari(),
  };
  m.userData.u = u;
  m.userData.dolgu = dolgu;
  const tanim = `${o.kesit ? '#define KESIT\n' : ''}${o.ao ? '#define AOVAR\n' : ''}${o.kenar ? '#define KENARVAR\n' : ''}${dolgu ? '#define GERI\n' : ''}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = tanim + `varying vec3 vDunya, vKesY; varying float vAo; varying float vKenar;
#ifdef AOVAR
attribute float _ao;
#endif
#ifdef KENARVAR
attribute float _kenar;
#endif
${HAREKET_GLSL}
` + s.vertexShader.replace('#include <project_vertex>', PROJE)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n  worldPosition = dunya;\n#endif')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
  vDunya = (modelMatrix * vec4(transformed, 1.0)).xyz - uKayma;    // desen yüzeye yapışık kalır
  vKesY = dunya.xyz;
  vAo = 1.0; vKenar = 1.0;
#ifdef AOVAR
  vAo = _ao;
#endif
#ifdef KENARVAR
  vKenar = _kenar;
#endif
#ifdef GERI
  // yalnız derinlik 2,5 cm geriye: kesit düzleminin hemen ardındaki yapılar (beyin, burun boşluğu) önde kalır
  vec4 geri = projectionMatrix * (mvPosition + vec4(0.0, 0.0, -2.5, 0.0));
  gl_Position.z = geri.z / geri.w * gl_Position.w;
#endif`);
    s.fragmentShader = tanim + `varying vec3 vDunya, vKesY; varying float vAo; varying float vKenar;
uniform highp sampler3D uGur; uniform vec3 uLif, uMerkez; uniform float uVurgu, uSolgun, uDalga, uDalgaT, uSolma;
uniform vec4 uKirp;
vec4 G(vec3 q, float f) { return texture(uGur, q * (f / 8.0)); }
vec3 lifli(vec3 p, vec3 L, float k) { return p - L * (dot(p, L) * k); }
vec3 kabart(vec3 yuzey, vec3 n, float h, float yon) {
  vec3 sx = dFdx(yuzey), sy = dFdy(yuzey), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * yon;
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}
` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  if (dot(vKesY, uKirp.xyz) > uKirp.w) discard;    // kesit açılırken süpürme düzlemi
  if (uSolma > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < uSolma) discard;   // soyulan kat erir
  float purz = 0.4, h = 0.0, vern = 0.5;
  {
    vec3 renk = diffuseColor.rgb, p = vDunya, L = uLif, M = uMerkez; float e = vKenar;
    { ${govde} }
#ifdef KESIT
    // kesit yüzü: düz boyalı, kenarında ince koyu çizgi
    float w = max(fwidth(e), 0.004);
    float cizgi = 1.0 - smoothstep(0.028, 0.028 + w * 1.2, e);
    renk = mix(renk * 1.05, renk * 0.22, cizgi);
    h *= 1.0 - cizgi;
#endif
    if (!gl_FrontFacing) renk *= 0.72;
    renk *= mix(0.62, 1.0, vAo);                  // boyada kıvrım gölgesi
    float gri = dot(renk, vec3(0.3, 0.6, 0.1));
    diffuseColor.rgb = mix(renk, mix(vec3(gri), vec3(0.55), 0.35), uSolgun);
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = purz;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = kabart(-vViewPosition, normal, h, faceDirection);`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
  clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.45));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  material.clearcoat *= vern;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    float kiyi = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
    totalEmissiveRadiance += uVurgu * (vec3(0.03, 0.30, 0.45) + vec3(0.1, 0.65, 0.9) * kiyi);
    // kasılmada lif yönünde yürüyen ışık
    totalEmissiveRadiance += uDalga * vec3(0.9, 0.55, 0.3) * pow(0.5 + 0.5 * sin(dot(vDunya, uLif) * 1.1 - uDalgaT * 9.0), 4.0) * 0.55;
  }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  {
    float ao = vAo * vAo * 0.5 + vAo * 0.5;
    reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao;
    reflectedLight.directDiffuse *= mix(1.0, ao, 0.3);
#ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= ao;
#endif
  }`);
  };
  m.customProgramCacheKey = () => `${tur}|${yuz}|${tanim}`;
  // gölge de aynı hareketi izler
  const derin = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  derin.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = HAREKET_GLSL + s.vertexShader.replace('#include <project_vertex>', PROJE.replace('normalize(mat3(modelMatrix) * objectNormal)', 'vec3(0.0)'));
  };
  derin.customProgramCacheKey = () => 'derinlik';
  m.userData.derinlik = derin;
  return m;
}
