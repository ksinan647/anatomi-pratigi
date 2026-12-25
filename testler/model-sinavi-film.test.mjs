import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../canli.js';
import { TARIFLER, planKur, durumAl, KATMAN, katSoyulma } from '../film.js';

const VERI = new URL('../veri/', import.meta.url);
const veriler = JSON.parse(fs.readFileSync(new URL('dizin.json', VERI))).map((d) => JSON.parse(fs.readFileSync(new URL(`${d.model}.json`, VERI))));
const tara = (son, adim, f) => { for (let t = 0; t < son; t += adim) f(t); };

test('kalp: atrioventriküler ve yarım ay kapakları hiçbir anda birlikte açık değil', () => {
  let avAcik = 0, yaAcik = 0;
  tara(10, 0.002, (t) => {
    const h = C.kalp(t);
    assert.equal(Math.min(h.av, h.ya), 0, `t=${t} av=${h.av} ya=${h.ya}`);
    if (h.av > 0.99) avAcik++; if (h.ya > 0.99) yaAcik++;
  });
  assert.ok(avAcik > 500 && yaAcik > 300);
});
test('kalp: 72/dk ve önce atrium, sonra ventrikül', () => {
  assert.ok(Math.abs(60 / C.KALP_ATIM - 72) < 1e-9);
  assert.ok(C.kalp(0.08 * C.KALP_ATIM).atrium > 0.8 && C.kalp(0.08 * C.KALP_ATIM).ventrikul === 0);
  const s = C.kalp(0.42 * C.KALP_ATIM);
  assert.ok(s.ventrikul > 0.9 && s.atrium === 0 && s.av === 0 && s.ya > 0.9, 'sistolde mitral kapalı, aort açık');
  const d = C.kalp(0.8 * C.KALP_ATIM);
  assert.ok(d.av === 1 && d.ya === 0 && d.ventrikul === 0, 'diyastolde mitral açık, aort kapalı');
});
test('kalp: kan tanesi kapağı yalnız açıkken geçer ve geri gitmez', () => {
  let gecis = 0;
  for (let i = 0; i < 40; i++) {
    let once = C.kanTanesi(0, i / 40);
    tara(2 * C.KALP_ATIM * 3, 0.002, (t) => {
      const s = C.kanTanesi(t, i / 40);
      if (once.gorunur > 0.05 && s.gorunur > 0.05) {
        assert.ok(s.s >= once.s - 1e-9, `geri aktı t=${t}`);
        if (once.s < C.YOL.avKapak && s.s >= C.YOL.avKapak) { assert.ok(C.kalp(t).av > 0.5, `av kapalıyken geçti t=${t}`); gecis++; }
        if (once.s < C.YOL.yaKapak && s.s >= C.YOL.yaKapak) { assert.ok(C.kalp(t).ya > 0.3, `yarım ay kapalıyken geçti t=${t}`); gecis++; }
      }
      once = s;
    });
  }
  assert.ok(gecis > 100);
});

test('soluk: alışta diafragma iner, akciğer büyür; verişte yükselir; 15/dk', () => {
  assert.equal(60 / C.SOLUK, 15);
  tara(C.SOLUK * 2, 0.05, (t) => {
    const a = C.soluk(t), b = C.soluk(t + 0.01);
    if (b.hacim > a.hacim + 1e-6) assert.ok(b.diyaframY < a.diyaframY);
    if (b.hacim < a.hacim - 1e-6) assert.ok(b.diyaframY > a.diyaframY);
  });
  assert.ok(C.soluk(0.42 * C.SOLUK).diyaframY < -1.5 && C.soluk(0).diyaframY === 0);
});
test('soluk: hava alışta içeri, verişte dışarı', () => {
  assert.ok(C.havaTanesi(1.0, 0.1).s > C.havaTanesi(0.8, 0.1).s);
  assert.ok(C.havaTanesi(3.0, 0.1).s < C.havaTanesi(2.8, 0.1).s);
});

test('gırtlak: solukta açık, seste kapalı ve titreşimli, yutmada epiglot kapanır ve larinks yükselir', () => {
  assert.equal(C.girtlak(2).aciklik, 1);
  const ses = C.girtlak(5);
  assert.ok(ses.aciklik === 0 && ses.ses === 1);
  assert.notEqual(C.girtlak(5.03).titresim, C.girtlak(5.1).titresim);
  const y = C.girtlak(7.5);
  assert.ok(y.epiglot === 1 && y.yukselme === 1 && y.aciklik === 0);
});
test('baş: lokma gırtlak ağzından geçerken epiglot kapalı, damak yukarıda, hava durur', () => {
  tara(C.BAS_TUR, 0.01, (t) => {
    const h = C.bas(t);
    if (h.lokmaVar > 0.5 && h.lokma > 0.4 && h.lokma < 0.75) { assert.ok(h.epiglot > 0.95, `t=${t}`); assert.ok(h.damak > 0.5); assert.ok(h.hava < 0.05); }
  });
  assert.equal(C.bas(1).epiglot, 0);
});
test('perine ve kas hareketi 0..1 arasında', () => tara(12, 0.05, (t) => {
  for (const v of [C.perine(t), C.mesane(t), C.kasilma(t, 2)]) assert.ok(v >= 0 && v <= 1);
}));

test('açılma: dışında tam sıfır, ortada tam açık', () => {
  assert.equal(C.acilma(9.99, 10, 12, 15, 18), 0);
  assert.equal(C.acilma(10, 10, 12, 15, 18), 0);
  assert.equal(C.acilma(13, 10, 12, 15, 18), 1);
  assert.equal(C.acilma(18, 10, 12, 15, 18), 0);
});

test('her modelin tarifi var', () => { for (const v of veriler) assert.ok(TARIFLER[v.model]?.duraklar.length, v.model); });
for (const v of veriler) {
  const P = planKur(v);
  test(`${v.model}: süre 45-90 sn, durak sayısı ve süresi`, () => {
    assert.ok(P.sure >= 45 && P.sure <= 90, `${P.sure}`);
    assert.ok(P.duraklar.length >= 8 && P.duraklar.length <= 16, `${P.duraklar.length} durak; atlanan ${P.atlanan}`);
    for (const d of P.duraklar) assert.ok(d.son - d.bas >= 3 - 1e-9 && d.ipucu.length > 10 && d.latince);
  });
  test(`${v.model}: döngü bağlanır ve açılma sıfıra döner`, () => {
    const a = durumAl(P, 0), b = durumAl(P, P.sure), c = durumAl(P, P.sure - 1e-4);
    assert.deepEqual(a, b);
    for (const k of ['az', 'el', 'zoom']) assert.ok(Math.abs(a.kamera[k] - c.kamera[k]) < 1e-3, `${k} ${a.kamera[k]} ${c.kamera[k]}`);
    assert.equal(a.gorunum, c.gorunum);
    assert.equal(a.kirp, c.kirp);
    assert.equal(a.genlik, 0); assert.ok(c.genlik < 1e-3);
    assert.equal(a.acil, 0); assert.equal(c.acil, 0);
    assert.equal(durumAl(P, P.t.acilma[1]).acil, 0);
    assert.ok(durumAl(P, P.t.acilma[0] + 4).acil > 0.99);
    assert.deepEqual(durumAl(P, 17.3), durumAl(P, 17.3));
  });
  test(`${v.model}: kamera sıçramaz`, () => {
    let once = durumAl(P, 0).kamera;
    tara(P.sure, 1 / 30, (t) => {
      const k = durumAl(P, t).kamera;
      assert.ok(Math.abs(Math.atan2(Math.sin(k.az - once.az), Math.cos(k.az - once.az))) < 0.12 && Math.abs(k.el - once.el) < 0.1 && Math.abs(k.zoom / once.zoom - 1) < 0.1, `t=${t}`);
      once = k;
    });
  });
}
test('olmayan id sessizce atlanır ve listelenir', () => {
  const v = structuredClone(veriler.find((x) => x.model === 'kalp'));
  v.yapilar = v.yapilar.filter((y) => y.id !== 'arcus-aortae');
  const P = planKur(v);
  assert.ok(P.atlanan.includes('arcus-aortae') && !P.duraklar.some((d) => d.id === 'arcus-aortae'));
});
test('akış sırası: duraklar tarifteki anatomik sırada', () => {
  const sira = planKur(veriler.find((x) => x.model === 'kalp')).duraklar.map((d) => d.id);
  const once = (a, b) => assert.ok(sira.indexOf(a) >= 0 && sira.indexOf(a) < sira.indexOf(b), `${a} < ${b}`);
  once('atrium-dextrum', 'ventriculus-dexter'); once('ventriculus-dexter', 'truncus-pulmonalis');
  once('truncus-pulmonalis', 'atrium-sinistrum'); once('atrium-sinistrum', 'ventriculus-sinister'); once('ventriculus-sinister', 'arcus-aortae');
});
test('gövde: katmanlar yüzeyden derine soyulur ve geri gelir', () => {
  assert.equal(katSoyulma(0, 0), 0);
  assert.ok(katSoyulma(0.3, 0) === 1 && katSoyulma(0.3, 1) < 1 && katSoyulma(0.3, 2) === 0);
  for (let k = 0; k < 4; k++) assert.equal(katSoyulma(1, k), 1);
  assert.ok(KATMAN['m-pectoralis-major'] < KATMAN['m-pectoralis-minor'] && KATMAN['m-obliquus-externus'] < KATMAN['m-obliquus-internus'] && KATMAN['m-obliquus-internus'] < KATMAN['m-transversus-abdominis']);
});

test('dinlenmede hareket alanı sıfırdır (Öğren ve Sınav modeli bozulmaz)', async () => {
  const THREE = await import('three');   // malzeme.js tarayıcı yolu (/motor.js) içerdiği için parça kaynaktan okunur
  const k = fs.readFileSync(new URL('../malzeme.js', import.meta.url), 'utf8');
  const parca = k.match(/const sifir4 = [\s\S]*?hareketUniformlari = \(\) => \(\{[\s\S]*?\n\}\);/)[0].replace('export ', '');
  const u = new Function('THREE', 'BOLGE', `${parca} return hareketUniformlari();`)(THREE, 6);
  for (const v of [...u.uBolgeC.value, ...u.uBolgeD.value, u.uKapakE.value, u.uSoluk.value]) assert.equal(v.w, 0);
  assert.equal(u.uSis.value, 0); assert.equal(u.uDonA.value, 0); assert.equal(u.uOtele.value.length(), 0);
});

test('durak gizleyeceklerini taşır ve görünüş değişiminde kısa geçiş yapar', () => {
  const v = structuredClone(veriler.find((x) => x.model === 'kalp'));
  const y = v.yapilar.find((x) => x.id === 'atrium-dextrum');
  y.yildiz.gizle = ['v-cava-superior']; y.yildiz.gorunum = 'butun';
  const P = planKur(v), d = P.duraklar.find((x) => x.id === 'atrium-dextrum');
  assert.deepEqual(durumAl(P, d.bas + 1.5).gizle, ['v-cava-superior']);
  assert.equal(durumAl(P, d.bas + 1.5).gorunum, 'butun');
  const g = durumAl(P, d.bas).gecisG;
  assert.ok(g && g.eski === 'kesit' && g.yeni === 'butun' && g.p > 0.4 && g.p < 0.6);
  assert.equal(durumAl(P, d.bas + 1.5).gecisG, null);
});

// ---------- kadraj: gerçek GLB köşeleriyle ----------
const THREE = await import('three');
const { GLTFLoader } = await import('../kutuphane/three/addons/loaders/GLTFLoader.js');
const { filmAlani, filmOlcusu, izGorunurlugu } = await import('../film.js');

async function koseler(veri) {
  const b = fs.readFileSync(new URL(`${veri.model}.glb`, VERI));
  const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  g.scene.updateMatrixWorld(true);
  const P = planKur(veri), m = new Map(), v = new THREE.Vector3();
  for (const dugum of g.scene.children) {
    const [id] = (dugum.userData.name ?? dugum.name).split('@');          // sahnedeki gibi iki görünüşün köşeleri birlikte
    const liste = m.get(id) ?? [];
    dugum.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, adim = Math.max(1, Math.floor(p.count / 160));
      for (let i = 0; i < p.count; i += adim) liste.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray());
    });
    m.set(id, liste);
  }
  return { P, m };
}
// noktanın ekran yeri (piksel): sahnedeki projeksiyonun aynısı
function ekrana(p, d, olcu, hedef, W, H, alan) {
  const k = new THREE.PerspectiveCamera(30, W / H, 0.5, 5000);
  const { az, el, zoom } = d.kamera;
  k.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(olcu.uzak).add(hedef);
  k.lookAt(hedef); k.zoom = zoom;
  k.setViewOffset(W, H, W / 2 - (alan.x0 + alan.x1) / 2, H / 2 - (alan.y0 + alan.y1) / 2, W, H);
  k.updateProjectionMatrix(); k.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(k);
  return [(v.x + 1) * W / 2, (1 - v.y) * H / 2];
}
for (const model of ['kalp', 'bobrek', 'girtlak', 'kafatabani']) {
  for (const [W, H] of [[1280, 720], [412, 915]]) {
    test(`${model} ${W}x${H}: durakta yapı güvenli alanda, yakınlaşma 1-4x, kamera dış kürenin dışında`, async () => {
      const veri = veriler.find((x) => x.model === model), { P, m } = await koseler(veri);
      const alan = filmAlani(W, H), harita = new Map(veri.yapilar.map((y) => [y.id, y]));
      const olcu = filmOlcusu(P, harita, m, [...m.values()].flat(), W, H, alan);
      let enYakin = 0;
      for (const d of P.duraklar) {
        const hedef = new THREE.Vector3(...olcu.hedef[d.id]);
        assert.ok(olcu.zoom[d.id] >= 1.4 && olcu.zoom[d.id] <= 4);
        assert.ok(olcu.uzak - hedef.distanceTo(new THREE.Vector3(...olcu.merkez)) >= olcu.r + 0.3, 'kamera ağın içine girebilir');
        enYakin = Math.max(enYakin, olcu.zoom[d.id]);
        const y = harita.get(d.id);
        // iri yapıda (taşan) tamamı değil yıldız noktası alanda kalır
        const noktalar = y.tur === 'nokta' || olcu.tasan.has(d.id) ? [y.yildiz.nokta] : m.get(d.id);
        for (const an of [d.son - 0.4, d.son - 0.15]) {
          const durum = durumAl(P, an, olcu);
          for (const p of noktalar) {
            let [x, yy] = ekrana(p, durum, olcu, hedef, W, H, alan);
            yy += olcu.kaydir[d.id];
            assert.ok(x >= alan.x0 - 4 && x <= alan.x1 + 4 && yy >= alan.y0 - 4 && yy <= alan.y1 + 4, `${d.id} t=${an.toFixed(1)} (${x.toFixed(0)}, ${yy.toFixed(0)}) alan dışı`);
          }
        }
      }
      assert.ok(enYakin > 2, `en yakın durak ${enYakin.toFixed(2)}x`);
    });
  }
  test(`${model}: maket yalnız girişte ve kapanışta bütün sığar`, async () => {
    const veri = veriler.find((x) => x.model === model), { P, m } = await koseler(veri);
    const [W, H] = [1280, 720], alan = filmAlani(W, H), tumu = [...m.values()].flat();
    const olcu = filmOlcusu(P, new Map(veri.yapilar.map((y) => [y.id, y])), m, tumu, W, H, alan);
    const hedef = new THREE.Vector3(...olcu.merkez);
    for (const an of [0, 2, 4, P.sure - 0.01]) {
      const d = durumAl(P, an, olcu);
      assert.ok(d.kamera.zoom <= 1.01);
      for (const p of tumu) {
        const [x, y] = ekrana(p, d, olcu, hedef, W, H, alan);
        assert.ok(x >= alan.x0 - 8 && x <= alan.x1 + 8 && y >= alan.y0 - 8 && y <= alan.y1 + 8, `t=${an} (${x.toFixed(0)}, ${y.toFixed(0)})`);
      }
    }
  });
}
test('gizli yapıya giden iz oraya varmadan söner', () => {
  const varMi = [true, true, true, false];
  assert.equal(izGorunurlugu(varMi, 0.5), 1);
  assert.equal(izGorunurlugu(varMi, 1), 0);
  assert.ok(izGorunurlugu(varMi, 2 / 3 + 0.19) === 0 && izGorunurlugu(varMi, 2 / 3 + 0.05) < 1);
});

test('gırtlak: ses teli açılırken üst mukoza, plica ve alt mukoza ayrılmaz', async () => {
  const veri = veriler.find((x) => x.model === 'girtlak'), { m } = await koseler(veri);
  const b = fs.readFileSync(new URL('girtlak.glb', VERI));
  const g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  g.scene.updateMatrixWorld(true);
  const tum = (ad) => {
    const L = [], v = new THREE.Vector3();
    for (const n of g.scene.children) {
      const [id, gorunum] = (n.userData.name ?? n.name).split('@');
      if (id !== ad || gorunum === 'butun') continue;
      n.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) L.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray()); } });
    }
    return L;
  };
  const tel = m.get('lig-vocale'), merkez = [0, 1, 2].map((k) => (Math.min(...tel.map((p) => p[k])) + Math.max(...tel.map((p) => p[k]))) / 2);
  const plica = tum('plica-vocalis'), komsular = ['tunica-mucosa-laryngis', 'lig-vocale', 'plica-vestibularis'].flatMap(tum);
  const ciftler = [];
  for (const p of plica) for (const q of komsular) if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.05) { ciftler.push([p, q]); break; }
  assert.ok(ciftler.length > 100, `ortak kenar noktası ${ciftler.length}`);
  let enCok = 0, enOteleme = 0;
  tara(C.GIRTLAK_TUR, 0.01, (t) => {
    const bolge = C.sesBolgesi(merkez, t);
    enOteleme = Math.max(enOteleme, Math.abs(bolge.t[0]));
    if (Math.abs(bolge.t[0]) < 0.39) return;                     // yalnız en uç anlar
    for (const [p, q] of ciftler) {
      const a = C.alanOtelemesi(bolge, p), c = C.alanOtelemesi(bolge, q);
      const once = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      const sonra = Math.hypot(p[0] + a[0] - q[0] - c[0], p[1] + a[1] - q[1] - c[1], p[2] + a[2] - q[2] - c[2]);
      enCok = Math.max(enCok, sonra - once);
    }
  });
  assert.ok(enOteleme >= 0.39 && enCok <= 0.05, `ayrılma ${enCok.toFixed(3)} cm`);
});
