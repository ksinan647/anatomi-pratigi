// Model sinavi verisi: GLB/JSON sozlesmesi, yildizlar, olcu ve yon denetimleri
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { glbOku } from './lib/glboku.mjs';
import { bvh, isin } from './lib/isin.mjs';

const V = new URL('../veri/', import.meta.url).pathname;
const MODELLER = ['bobrek', 'girtlak', 'bas', 'kadinpelvis', 'erkekpelvis', 'perine', 'akciger', 'pankreas', 'govdekas', 'kafatabani', 'kalp', 'retroperiton', 'kemikpelvis', 'karaciger', 'mide'];
const DOKU = 'kas tendon kemik kikirdak yag deri mukoza mesane bagirsak arter ven sinir beyin beyincik akcak akciger bronsagaci kalpkasi kapak bobrek-korteks bobrek-piramit bobrek-pelvis pankreas karaciger dalak safra bez testis erektil uterus zar dis'.split(' ');
const M = Object.fromEntries(MODELLER.map((ad) => [ad, { j: JSON.parse(fs.readFileSync(`${V}${ad}.json`)), g: glbOku(`${V}${ad}.glb`), bayt: fs.statSync(`${V}${ad}.glb`).size }]));
const dugumAdi = (j, id, gor) => (j.gorunumler.length === 1 ? id : `${id}@${gor}`);

test('dizin ve butce', () => {
  const d = JSON.parse(fs.readFileSync(`${V}dizin.json`));
  assert.deepEqual(d.map((x) => x.model), MODELLER);
  let top = 0;
  for (const x of d) {
    const m = M[x.model];
    assert.equal(x.bayt, m.bayt, x.model); assert.equal(x.yapi, m.j.yapilar.length, x.model);
    const ucgen = [...m.g.dugum.values()].flat().reduce((s, p) => s + p.I.length / 3, 0);
    assert.ok(ucgen <= 250000, `${x.model} ${ucgen} ucgen`); assert.ok(m.bayt <= 9e6); top += m.bayt;
  }
  assert.ok(top < 80e6);
});

test('GLB: eklenti, oznitelik, sonlu sayi, dugum adlari, kesit _KENAR', () => {
  for (const [ad, { j, g }] of Object.entries(M)) {
    assert.deepEqual(g.json.extensionsUsed, ['KHR_mesh_quantization'], ad);
    const idler = new Set(j.yapilar.map((y) => y.id));
    assert.equal(idler.size, j.yapilar.length, `${ad}: tekil olmayan id`);
    for (const [n, ps] of g.dugum) {
      const [id, gor] = n.split('@');
      assert.match(id, /^[a-z0-9-]+$/, n); assert.ok(idler.has(id), `${ad}: JSON'da olmayan dugum ${n}`);
      assert.equal(!!gor, j.gorunumler.length > 1, `${ad}: ${n}`);
      assert.ok(ps.length >= 1 && ps.length <= 2, `${ad}: ${n} parca ${ps.length}`);
      for (const p of ps) {
        assert.ok(p.yuz === 'dis' || p.yuz === 'kesit');
        assert.equal(!!p.K, p.yuz === 'kesit', `${ad}: ${n} _KENAR`);
        for (const a of [p.P, p.N, p.AO, p.K || []]) assert.ok(a.every(Number.isFinite), `${ad}: ${n} NaN`);
        const np = p.P.length / 3; assert.ok(p.I.every((i) => i < np), `${ad}: ${n} indis`);
      }
    }
  }
});

test('JSON alanlari; her ag yapisinin dugumu, her noktanin tasiyicisi var', () => {
  for (const [ad, { j, g }] of Object.entries(M)) {
    for (const k of ['model', 'ad', 'alt', 'gorunumler', 'kaydirma', 'yaricap', 'kamera', 'yapilar', 'eksik', 'atif']) assert.ok(k in j, `${ad}.${k}`);
    for (const y of j.yapilar) {
      assert.ok(DOKU.includes(y.doku), `${ad}/${y.id}: doku ${y.doku}`);
      assert.match(y.renk, /^#[0-9a-f]{6}$/i); assert.ok(y.latince && y.turkce && y.kaynak, `${ad}/${y.id}`);
      const t = y.tur === 'nokta' ? y.tasiyici : y.id;
      assert.ok(j.gorunumler.some((v) => g.dugum.has(dugumAdi(j, t, v))), `${ad}/${y.id}: dugum yok (${t})`);
      if (y.soru) assert.ok(y.yildiz, `${ad}/${y.id}: soru var yildiz yok`);
    }
    for (const e of j.eksik) assert.ok(e.latince && e.neden);
  }
});

function uzaklik2(p, P, I, en) {
  const f = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const k = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
  dis: for (let t = 0; t < I.length; t += 3) {
    for (let x = 0; x < 3; x++) { const u = P[3 * I[t] + x] - p[x], v = P[3 * I[t + 1] + x] - p[x], w = P[3 * I[t + 2] + x] - p[x]; if ((u > 0.1 && v > 0.1 && w > 0.1) || (u < -0.1 && v < -0.1 && w < -0.1)) continue dis; }
    const a = k(I[t]), b = k(I[t + 1]), c = k(I[t + 2]);
    const ab = f(b, a), ac = f(c, a), ap = f(p, a), d1 = d(ab, ap), d2 = d(ac, ap), bp = f(p, b), d3 = d(ab, bp), d4 = d(ac, bp), cp = f(p, c), d5 = d(ab, cp), d6 = d(ac, cp);
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    let v = 0, w = 0;
    if (d1 <= 0 && d2 <= 0) { /* a */ } else if (d3 >= 0 && d4 <= d3) v = 1; else if (d6 >= 0 && d5 <= d6) w = 1;
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3); else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6);
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + (d5 - d6)); v = 1 - w; } else { const s = 1 / (va + vb + vc); v = vb * s; w = vc * s; }
    const q = [0, 1, 2].map((x) => a[x] + ab[x] * v + ac[x] * w - p[x]);
    en = Math.min(en, d(q, q));
  }
  return en;
}

test('yildiz: tasiyici yuzeyinde (<0.05 cm) ve kamera yonunde onu acik', () => {
  const kotu = [];
  for (const [ad, { j, g }] of Object.entries(M)) {
    const onbellek = new Map();
    const kokAl = (v, gizle = []) => { const k = v + gizle.join(); if (!onbellek.has(k)) onbellek.set(k, bvh([...g.dugum].filter(([n]) => (j.gorunumler.length === 1 || n.endsWith('@' + v)) && !gizle.includes(n.split('@')[0])).flatMap(([n, ps]) => ps.map((p) => ({ P: p.P, I: p.I, kimlik: n }))))); return onbellek.get(k); };
    for (const y of j.yapilar) {
      if (!y.yildiz) continue;
      const { nokta, kamera, gorunum } = y.yildiz, ps = g.dugum.get(dugumAdi(j, y.tur === 'nokta' ? y.tasiyici : y.id, gorunum));
      if (!ps) { kotu.push(`${ad}/${y.id}: ${gorunum} gorunumunde tasiyici yok`); continue; }
      let e = 1e9; for (const p of ps) e = uzaklik2(nokta, p.P, p.I, e);
      if (!y.bosluk && Math.sqrt(e) >= 0.05) kotu.push(`${ad}/${y.id}: yuzeyden ${Math.sqrt(e).toFixed(3)}`);
      const h = isin(kokAl(gorunum, y.yildiz.gizle), nokta.map((x, i) => x + 0.03 * kamera[i]), kamera, 1e-4);
      if (h) kotu.push(`${ad}/${y.id}: onunde ${h.k} (${h.t.toFixed(2)} cm)`);
    }
  }
  assert.deepEqual(kotu, []);
});

// olcu ve yon: kutu ortasi (dugumler) ya da yildiz noktasi (nokta yapilari)
function kutu(ad, id) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  let n = 0;
  for (const [d, ps] of M[ad].g.dugum) if (d.split('@')[0] === id && (M[ad].j.gorunumler.length === 1 || d.endsWith('@' + (M[ad].j.gorunumler.includes('butun') ? 'butun' : 'kesit')))) for (const p of ps) for (let i = 0; i < p.P.length; i++) { const a = i % 3; mn[a] = Math.min(mn[a], p.P[i]); mx[a] = Math.max(mx[a], p.P[i]); n++; }
  if (!n) { const y = M[ad].j.yapilar.find((y) => y.id === id); assert.ok(y?.yildiz, `${ad}/${id} yok`); return { mn: y.yildiz.nokta, mx: y.yildiz.nokta, o: y.yildiz.nokta }; }
  return { mn, mx, o: mn.map((v, i) => (v + mx[i]) / 2) };
}
const EKSEN = { sol: [0, 1], sag: [0, -1], ust: [1, 1], alt: [1, -1], on: [2, 1], arka: [2, -1] };
const YONLER = `
bobrek pelvis-renalis alt cortex-renalis -
bobrek ureter alt pelvis-renalis
bobrek a-renalis sag cortex-renalis
girtlak cartilago-epiglottica ust cartilago-cricoidea
girtlak os-hyoideum ust cartilago-thyroidea
girtlak cartilago-thyroidea ust cartilago-cricoidea
girtlak trachea alt cartilago-cricoidea
girtlak cartilago-thyroidea on trachea
bas concha-nasalis-superior ust concha-nasalis-media
bas concha-nasalis-media ust concha-nasalis-inferior
bas maxilla ust mandibula
bas labium-superius ust labium-inferius
bas os-hyoideum alt mandibula
bas cerebellum arka lingua
bas nasus on pons
kadinpelvis fundus-uteri ust cervix-uteri
kadinpelvis vesica-urinaria on rectum
kadinpelvis rectum on os-sacrum
kadinpelvis os-pubis on rectum
kadinpelvis os-coccygis alt os-sacrum
kadinpelvis ovarium ust vagina
erkekpelvis vesica-urinaria ust prostata
erkekpelvis rectum arka prostata
erkekpelvis os-pubis on rectum
erkekpelvis testis alt vesica-urinaria
perine os-coccygis arka arcus-pubicus
perine centrum-tendineum-perinei on anus
akciger lobus-superior-dexter sag trachea
akciger lobus-superior-sinister sol trachea
akciger lobus-superior-dexter ust lobus-medius-dexter
akciger apex-pulmonis ust basis-pulmonis
akciger diaphragma alt cor
akciger cor sol v-cava-superior
akciger oesophagus arka cor
pankreas caput-pancreatis sag cauda-pancreatis
pankreas splen sol caput-pancreatis
pankreas vesica-biliaris sag splen
pankreas pars-superior-duodeni ust pars-horizontalis-duodeni
pankreas v-mesenterica-superior sag a-mesenterica-superior
govdekas m-pectoralis-major sag m-pectoralis-minor
govdekas m-pectoralis-major ust m-iliacus
govdekas m-erector-spinae arka linea-alba
kafatabani os-frontale on os-occipitale
kafatabani crista-galli on foramen-magnum
kafatabani clivus on foramen-magnum
kalp apex-cordis sol atrium-dextrum
kalp apex-cordis alt arcus-aortae
kalp atrium-dextrum sag ventriculus-sinister
kalp ventriculus-dexter on atrium-sinistrum
kalp v-cava-superior ust v-cava-inferior
govdekas m-rectus-abdominis on m-erector-spinae
govdekas m-quadratus-lumborum arka m-rectus-abdominis
govdekas m-latissimus-dorsi arka m-pectoralis-major
govdekas m-pyramidalis alt umbilicus
perine m-bulbospongiosus on centrum-tendineum-perinei
perine centrum-tendineum-perinei on m-sphincter-ani-externus
perine bulbus-penis on m-sphincter-ani-externus
perine m-transversus-perinei-profundus on m-sphincter-ani-externus
girtlak plica-vestibularis ust plica-vocalis
girtlak ventriculus-laryngis ust plica-vocalis
girtlak vestibulum-laryngis ust plica-vestibularis
girtlak cavitas-infraglottica alt plica-vocalis
kadinpelvis m-rectus-abdominis on vesica-urinaria
kadinpelvis canalis-analis alt rectum
kadinpelvis fundus-uteri ust vesica-urinaria
erkekpelvis m-rectus-abdominis on vesica-urinaria
erkekpelvis m-sphincter-ani-externus alt rectum
bas sinus-frontalis on sinus-sphenoidalis
kalp auricula-sinistra sol auricula-dextra
`.trim().split('\n').map((s) => s.split(' '));

test(`yon ve komsuluk (${YONLER.length} denetim)`, () => {
  assert.ok(YONLER.length >= 25);
  const kotu = [];
  for (const [ad, a, yon, b] of YONLER) {
    const [e, s] = EKSEN[yon], x = kutu(ad, a).o[e], y = kutu(ad, b).o[e];
    if (!((x - y) * s > 0)) kotu.push(`${ad}: ${a} ${yon} ${b} degil (${x.toFixed(2)} / ${y.toFixed(2)})`);
  }
  assert.deepEqual(kotu, []);
});

test('olculer', () => {
  const boy = (ad, id, e) => { const k = kutu(ad, id); return k.mx[e] - k.mn[e]; };
  const arasi = (v, a, b, ad) => assert.ok(v >= a && v <= b, `${ad}: ${v.toFixed(2)} cm (${a}-${b})`);
  arasi(boy('bobrek', 'capsula-fibrosa', 1), 10, 13, 'bobrek boyu');
  arasi(boy('girtlak', 'cartilago-thyroidea', 0), 3, 6, 'thyroidea eni');
  arasi(boy('akciger', 'lobus-superior-dexter', 1), 8, 24, 'ust lob boyu');
  arasi(boy('kalp', 'ventriculus-sinister', 1), 5, 11, 'sol karincik');
  arasi(boy('pankreas', 'splen', 1), 6, 14, 'dalak');
  arasi(boy('erkekpelvis', 'prostata', 1), 2, 6, 'prostat boyu');
  const t = kutu('girtlak', 'cartilago-thyroidea'), e = kutu('girtlak', 'cartilago-epiglottica');
  assert.ok(e.mx[1] > t.mx[1] && e.o[2] < t.mx[2], 'epiglottis thyroidea nin ust-arkasinda');
});

test('kalp: kesit ve butun gorunumunde buyuk damarlar bagli (bosluk <= 0.2 cm)', () => {
  const kose = (n) => M.kalp.g.dugum.get(n).flatMap((p) => Array.from({ length: p.P.length / 3 }, (_, i) => [p.P[3 * i], p.P[3 * i + 1], p.P[3 * i + 2]]));
  for (const [a, b] of [['v-cava-superior', 'atrium-dextrum'], ['v-cava-inferior', 'atrium-dextrum'], ['aorta-ascendens', 'valva-aortae'], ['aorta-ascendens', 'arcus-aortae'], ['vv-pulmonales', 'atrium-sinistrum']]) for (const g of ['butun', 'kesit']) {
    const B = kose(`${b}@${g}`);
    let en = 1e9;
    for (const p of kose(`${a}@${g}`)) for (const q of B) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < en) en = d; }
    assert.ok(Math.sqrt(en) <= 0.2, `${g}: ${a} - ${b} ${Math.sqrt(en).toFixed(2)} cm`);
  }
});

test('kalp: akciger atardamari kapagi kesit gorunumunde askida durmaz', () => {
  assert.ok(!M.kalp.g.dugum.has('valva-trunci-pulmonalis@kesit'));
  assert.equal(M.kalp.j.yapilar.find((y) => y.id === 'valva-trunci-pulmonalis').yildiz.gorunum, 'butun');
});

// yildiz duzeltmelerini kilitleyen komsuluk denetimleri 
const yap = (ad, id) => M[ad].j.yapilar.find((y) => y.id === id);
const mutlak = (ad, p) => p.map((v, i) => v + M[ad].j.kaydirma[i]);
const nk = (ad, id) => mutlak(ad, yap(ad, id).yildiz.nokta);
const koseler = (ad, id, gor) => [...M[ad].g.dugum].filter(([n]) => n === id || n === `${id}@${gor}`).flatMap(([, ps]) => ps).flatMap((p) => Array.from({ length: p.P.length / 3 }, (_, i) => mutlak(ad, [p.P[3 * i], p.P[3 * i + 1], p.P[3 * i + 2]])));
const enAz = (p, l) => Math.min(...l.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])));

test('kafa tabani: canalis opticus iki yanda ve clinoideus un ic yaninda; lamina crista nin yaninda', () => {
  const p = nk('kafatabani', 'canalis-opticus'), sfe = koseler('kafatabani', 'os-sphenoidale', 'kesit'), x0 = -0.07;
  assert.ok(enAz([2 * x0 - p[0], p[1], p[2]], sfe) < 0.35, 'karsi yanda simetrik yuzey yok');
  assert.ok(Math.abs(p[0] - x0) > 0.5 && Math.abs(p[0] - x0) < 1.5, 'kanal orta hattan 0.5-1.5 cm yanda');
  const l = nk('kafatabani', 'lamina-cribrosa'), c = nk('kafatabani', 'crista-galli');
  assert.ok(Math.abs(l[0] - c[0]) > 0.25 && l[1] < c[1] - 0.2, 'lamina crista nin yaninda ve altinda');
  assert.equal(yap('kafatabani', 'foramen-magnum').bosluk, true);
});

test('pankreas: SMV pars horizontalis in onunde, papilla ile ampulla ayri', () => {
  const v = koseler('pankreas', 'v-mesenterica-superior', 'butun'), d = koseler('pankreas', 'pars-horizontalis-duodeni', 'butun');
  let denetim = 0;
  for (const p of v) { const q = d.filter((r) => Math.abs(r[0] - p[0]) < 0.25 && Math.abs(r[1] - p[1]) < 0.25); if (q.length < 3) continue; denetim++; assert.ok(p[2] > Math.max(...q.map((r) => r[2])) - 0.15, `SMV duodenumun icinde (${p.map((x) => x.toFixed(1))})`); }
  assert.ok(denetim > 5);
  const a = nk('pankreas', 'ampulla-hepatopancreatica'), pa = nk('pankreas', 'papilla-duodeni-major');
  assert.ok(Math.hypot(a[0] - pa[0], a[1] - pa[1], a[2] - pa[2]) > 0.5);
});

test('es adlar: cift cevap ve tekil bicimler', () => {
  assert.ok(yap('bobrek', 'pyramis-renalis').es.includes('medulla renalis') && yap('bobrek', 'medulla-renalis').es.includes('pyramis renalis'));
  assert.ok(yap('bobrek', 'columnae-renales').es.includes('columna renalis'));
  assert.ok(yap('girtlak', 'lig-vocale').es.includes('plica vocalis') && yap('girtlak', 'plica-vocalis').es.includes('lig. vocale'));
  assert.ok(!yap('bas', 'palatum-durum').es.includes('maxilla'));
  assert.ok(!yap('erkekpelvis', 'v-testicularis').es.includes('plexus pampiniformis'));
});

test('kadin pelvisi: uretra ve mesane boynu vajinanin onunde, arada duvar >= 0.25 cm', () => {
  const orta = -0.91, u = koseler('kadinpelvis', 'urethra-feminina', 'kesit').filter((p) => p[0] > orta - 0.25), v = koseler('kadinpelvis', 'vagina', 'kesit').filter((p) => p[0] > orta - 0.25);
  assert.ok(u.length > 20 && v.length > 20);
  for (const p of u) assert.ok(enAz(p, v) >= 0.25, `uretra-vajina ${enAz(p, v).toFixed(2)} cm`);
});

test('perine: merkez kirisi sfinktere ve bulbospongiosus a degiyor; ischiocavernosus tubere ulasiyor', () => {
  const ct = koseler('perine', 'centrum-tendineum-perinei', 'butun');
  for (const id of ['m-sphincter-ani-externus', 'm-bulbospongiosus']) { const l = koseler('perine', id, 'butun'); assert.ok(Math.min(...ct.map((p) => enAz(p, l))) <= 0.25, id); }
  const isk = koseler('perine', 'm-ischiocavernosus', 'butun'), kemik = koseler('perine', 'os-coxae', 'butun');
  const tub = kemik.filter((p) => p[0] < -3).reduce((a, p) => (p[1] < a[1] ? p : a));
  assert.ok(enAz(tub, isk) < 1.2, `tuber ${enAz(tub, isk).toFixed(2)}`);
});

test('govde: ic egik crista iliaca ya iniyor; ', () => {
  const io = koseler('govdekas', 'm-obliquus-internus', 'butun'), hip = koseler('govdekas', 'os-coxae', 'butun').filter((p) => p[0] > 0);
  assert.ok(Math.min(...io.map((p) => enAz(p, hip))) < 0.9);
});

test('akciger: oesophagus trakeanin arkasinda', () => {
  const o = koseler('akciger', 'oesophagus', 'butun'), t = koseler('akciger', 'trachea', 'butun');
  let n = 0;
  for (const p of o) { const q = t.filter((r) => Math.abs(r[0] - p[0]) < 0.2 && Math.abs(r[1] - p[1]) < 0.2); if (q.length < 3) continue; n++; assert.ok(p[2] < Math.min(...q.map((r) => r[2])) + 0.15, 'oesophagus trakeanin icinde'); }
});

test('cakisan yuzler: kalp bolmesi ve pelvis deri-yag sinirinda pay < %0.5', () => {
  const f = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tri = (m, n) => (M[m].g.dugum.get(n) || []).flatMap((p) => Array.from({ length: p.I.length / 3 }, (_, t) => [0, 1, 2].map((k) => [0, 1, 2].map((a) => p.P[3 * p.I[3 * t + k] + a]))));
  const pay = (m, a, b) => {
    const h = 0.4, H = new Map();
    for (const t of tri(m, b)) { const u = [0, 1, 2].map((i) => Math.floor((Math.min(t[0][i], t[1][i], t[2][i]) - 0.03) / h)), v = [0, 1, 2].map((i) => Math.floor((Math.max(t[0][i], t[1][i], t[2][i]) + 0.03) / h)); for (let i = u[0]; i <= v[0]; i++) for (let j = u[1]; j <= v[1]; j++) for (let k = u[2]; k <= v[2]; k++) { const a_ = `${i},${j},${k}`; if (!H.has(a_)) H.set(a_, []); H.get(a_).push(t); } }
    let top = 0, es = 0;
    for (const t of tri(m, a)) {
      const n = x(f(t[1], t[0]), f(t[2], t[0])), alan = Math.hypot(...n) / 2; if (alan < 1e-8) continue; top += alan;
      const c = [0, 1, 2].map((i) => (t[0][i] + t[1][i] + t[2][i]) / 3);
      if ((H.get(c.map((v) => Math.floor(v / h)).join()) || []).some((s) => {
        const e1 = f(s[1], s[0]), e2 = f(s[2], s[0]), m2 = x(e1, e2), l = Math.hypot(...m2); if (l < 1e-9) return false;
        const u = m2.map((v) => v / l), uz = d(f(c, s[0]), u); if (Math.abs(d(u, n)) / (2 * alan) < 0.93 || Math.abs(uz) >= 0.02) return false;
        const q = f(f(c, s[0]), u.map((v) => v * uz)), a11 = d(e1, e1), a12 = d(e1, e2), a22 = d(e2, e2), b1 = d(q, e1), b2 = d(q, e2), det = a11 * a22 - a12 * a12, v = (a22 * b1 - a12 * b2) / det, w = (a11 * b2 - a12 * b1) / det;
        return v >= -1e-6 && w >= -1e-6 && v + w <= 1 + 1e-6;
      })) es += alan;
    }
    assert.ok(top > 0, `${m}/${a} yok`);
    return (100 * es) / top;
  };
  for (const g of ['butun', 'kesit']) for (const [a, b] of [['ventriculus-dexter', 'septum-interventriculare'], ['ventriculus-sinister', 'septum-interventriculare'], ['ventriculus-dexter', 'ventriculus-sinister']]) { const v = pay('kalp', `${a}@${g}`, `${b}@${g}`); assert.ok(v < 0.5, `${g} ${a}/${b}: ${v.toFixed(2)}%`); }
  for (const m of ['kadinpelvis', 'erkekpelvis']) { const v = pay(m, 'cutis', 'tela-subcutanea'); assert.ok(v < 0.5, `${m} deri/yag ${v.toFixed(2)}%`); }
});

// kesit kapagi kose listesi (mutlak koordinat)
const kapak = (ad, id) => (M[ad].g.dugum.get(id) || []).filter((p) => p.yuz === 'kesit').flatMap((p) => Array.from({ length: p.P.length / 3 }, (_, i) => mutlak(ad, [p.P[3 * i], p.P[3 * i + 1], p.P[3 * i + 2]])));
const aralik = (a, b) => Math.min(...a.map((p) => enAz(p, b)));

test('erkek: rektum ile anal kanal kesiti birlesik; uretra mesane agzina degiyor (<= 0.05 cm)', () => {
  assert.ok(aralik(kapak('erkekpelvis', 'rectum'), kapak('erkekpelvis', 'canalis-analis')) <= 0.05, 'rektum-kanal');
  for (const m of ['erkekpelvis', 'kadinpelvis']) { const u = aralik(kapak(m, m === 'erkekpelvis' ? 'urethra' : 'urethra-feminina'), kapak(m, 'vesica-urinaria')); assert.ok(u <= 0.05, `${m} uretra-mesane ${u.toFixed(2)}`); }
});

test('kadin: mesanenin on ucu symphysis in arkasinda', () => {
  const b = koseler('kadinpelvis', 'vesica-urinaria', 'kesit'), s = koseler('kadinpelvis', 'symphysis-pubica', 'kesit');
  for (const p of b) { const d = s.filter((q) => Math.abs(q[1] - p[1]) < 0.3); if (d.length > 3) assert.ok(p[2] < Math.min(...d.map((q) => q[2])) + 0.2, `mesane symphysis in onune tasiyor (y ${p[1].toFixed(1)})`); }
  assert.ok(Math.max(...b.map((p) => p[2])) < Math.max(...s.map((q) => q[2])) - 1);
});

test('akciger: sol agac ve damarlar lob disina tasmiyor (< %1)', () => {
  const { g, j } = M.akciger, ag = (n) => (g.dugum.get(n) || []);
  const kok = bvh(['lobus-superior-sinister@butun', 'lobus-inferior-sinister@butun'].flatMap(ag).map((p) => ({ P: p.P, I: p.I, kimlik: 'l' })));
  for (const id of ['arbor-bronchialis', 'aa-pulmonales-intrapulmonales', 'vv-pulmonales-intrapulmonales']) {
    let n = 0, dis = 0;
    for (const p of ag(`${id}@kesit`)) if (p.yuz === 'dis') for (let i = 0; i < p.P.length; i += 3) { const q = [p.P[i], p.P[i + 1], p.P[i + 2]]; n++; if (!isin(kok, q, [0, -1, 0], 1e-3) && !isin(kok, q, [0, 1, 0], 1e-3)) dis++; }
    assert.ok(n > 0 && dis / n < 0.01, `${id}: ${((100 * dis) / n).toFixed(1)}% lob disinda`);
  }
});
