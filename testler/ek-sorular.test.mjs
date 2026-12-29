import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from '../kutuphane/three/addons/loaders/GLTFLoader.js';
import { organEkle } from '../organ-ekleri.js';
import { sinavVerisi, agGorunur } from '../ek-sorular.js';
import { denetle } from '../sinav.js';

const oku = ad => fs.readFileSync(new URL('../veri/' + ad, import.meta.url));
const modeller = JSON.parse(oku('dizin.json')).map(({model}) => JSON.parse(oku(model + '.json')));
const havuz = modeller.map(sinavVerisi).flatMap(v => v.yapilar);
const puanli = y => y.soru !== false && y.yildiz;
const ekler = havuz.filter(y => y.ekSoru);

test('323 kaynak sorusu korunur, 38 ek hedef tekil ve cevaplanabilir', () => {
  assert.equal(ekler.length, 38);
  assert.equal(havuz.filter(puanli).length, 361);
  for (const v of modeller) {
    const yeni = sinavVerisi(v).yapilar;
    assert.equal(new Set(yeni.map(y => y.id)).size, yeni.length);
    for (const y of v.yapilar.filter(puanli)) assert.ok(yeni.includes(y), y.id);
  }
  for (const y of ekler) {
    for (const ad of [y.latince, ...y.es]) assert.equal(denetle(ad, y, havuz), 'dogru', ad);
    assert.equal(denetle('', y, havuz), 'yanlis');
  }
  for (const id of ['m-pubococcygeus','m-puborectalis','m-iliococcygeus']) {
    assert.equal(denetle('m. levator ani', ekler.find(y => y.id === id), havuz), 'yanlis');
  }
});

async function sahne(ad) {
  const b = oku(ad + '.glb');
  return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset+b.byteLength), '')).scene;
}
for (const kaynak of modeller) {
  const sorular = sinavVerisi(kaynak).yapilar.filter(y => y.ekSoru);
  if (!sorular.length) continue;
  test(kaynak.model + ' · her ek yıldızın önündeki ilk yüzey doğru yapıya ait', async () => {
    const veri = structuredClone(kaynak);
    const kok = await sahne(veri.model);
    organEkle(T, veri, kok, veri.model === 'kemikpelvis' ? await sahne('perine') : null);
    kok.updateMatrixWorld(true);
    for (const y of sorular) {
      const kayit = veri.yapilar.find(a => a.id === y.id);
      assert.ok(kayit?.ekAg, y.id);
      assert.equal(kayit.latince, y.latince);
      assert.equal(kayit.sematik, y.sematik);
      const { nokta, kamera, gorunum, gizle } = y.yildiz;
      assert.ok(veri.gorunumler.includes(gorunum));
      const aglar = [];
      for (const grup of kok.children) {
        const [id, g] = (grup.userData.name ?? grup.name).split('@');
        if ((g && g !== gorunum) || gizle.includes(id) || /^(diameter|conjugata)-/.test(id)) continue;
        grup.traverse(a => {
          if (!a.isMesh || !agGorunur(a, true)) return;
          if (a.userData.ek) assert.ok(!agGorunur(a, false));
          a.material.side = T.DoubleSide;
          a.userData.id = id;
          aglar.push(a);
        });
      }
      const hedef = new T.Vector3(...nokta), yon = new T.Vector3(...kamera).normalize();
      const goz = hedef.clone().addScaledVector(yon, 100);
      const ilk = new T.Raycaster(goz, yon.negate()).intersectObjects(aglar, false)[0];
      assert.equal(ilk?.object.userData.id, y.id, y.id);
      assert.ok(hedef.distanceTo(ilk.point) < 0.001, y.id);
    }
  });
}

import { ilkBakis, belirgin } from '../ilk-bakis.js';
import { KARELER } from '../hoca-veri.js';

test('İlk bakış 15 maketten seçer, ilk 10 soruda yapı ve maket tekrarlanmaz', () => {
  const adaylar = modeller.map(sinavVerisi).flatMap(v =>
    v.yapilar.filter(puanli).map(yapi => ({ model: v.model, yapi })));
  const tam = ilkBakis(adaylar, 'hepsi', 7);
  assert.equal(tam.length, 85);
  assert.equal(new Set(tam.map(a => a.model)).size, 15);
  assert.ok(tam.every(a => belirgin(a.model,a.yapi.id)));
  for (let i = 0; i < 100; i++) {
    const tur = ilkBakis(adaylar, '10', i);
    assert.equal(tur.length, 10);
    assert.equal(new Set(tur.map(a => a.model)).size, 10);
    const uzun = ilkBakis(adaylar, '20', i);
    assert.equal(new Set(uzun.map(a => a.yapi.id)).size, 20);
    assert.deepEqual(uzun.slice(0,10), tur);
  }
  assert.equal(adaylar.length,361);
  const foto = KARELER.flatMap(k => k.etiketler.filter(x => x.nokta && belirgin(x.model,x.id)));
  assert.equal(new Set(foto.map(x => x.id)).size, 47);
});

test('361 hedefte Latince ad kabul edilir, Türkçe açıklama puan almaz', () => {
  for (const y of havuz.filter(puanli)) {
    assert.equal(denetle(y.latince, y, havuz), 'dogru', y.latince);
    if (y.turkce) assert.equal(denetle(y.turkce, y, havuz), 'yanlis', y.turkce);
    if (y.id === 'oesophagus') assert.equal(denetle('osephagus', y, havuz), 'dogru');
    if (/dext/.test(y.latince)) for (const s of ['dexrti','dexturum']) {
      assert.equal(denetle(y.latince.replace(/dext\w+/,s), y, havuz), 'dogru', y.latince);
    }
  }
});
