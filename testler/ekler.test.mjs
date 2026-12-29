import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from '../kutuphane/three/addons/loaders/GLTFLoader.js';
import { listelenebilir } from '../kapsam.js';

const oku = ad => fs.readFileSync(new URL('../veri/' + ad, import.meta.url));
const sorular = veri => veri.yapilar.filter(y => y.soru !== false && y.yildiz).map(y => y.id).sort();
const boy = kutu => kutu.getSize(new T.Vector3()).length();
const modeller = new Map();
async function incele(ad) {
  if (modeller.has(ad)) return modeller.get(ad);
  const { organEkle } = await import('../organ-ekleri.js');
  const veri = JSON.parse(oku(ad + '.json'));
  const once = sorular(veri);
  const kaynak = oku(ad + '.glb');
  const { scene } = await new GLTFLoader().parseAsync(kaynak.buffer.slice(kaynak.byteOffset, kaynak.byteOffset + kaynak.byteLength), '');
  scene.updateMatrixWorld(true);
  const temel = new T.Box3().setFromObject(scene);
  const eski = new Set(scene.children);
  organEkle(T, veri, scene);
  scene.updateMatrixWorld(true);
  const ek = scene.children.filter(o => !eski.has(o) && o.userData.ek);
  const sonuc = { veri, once, temel, ek };
  modeller.set(ad, sonuc);
  return sonuc;
}

const gruplar = [['pankreas'], ['bobrek'], ['kadinpelvis','perine'], ['erkekpelvis'], ['govdekas']];
for (const grup of gruplar) test(grup.join(' + ') + ' ekleri gerçek model ölçeğinde seçilebilir üçgen ağlardır', async () => {
  let adet = 0;
  for (const ad of grup) {
    const { veri, temel, ek } = await incele(ad);
    const pay = boy(temel) * 0.25;
    const sinir = temel.clone().expandByScalar(pay);
    for (const dugum of ek) {
      const [id] = (dugum.userData.name ?? dugum.name).split('@');
      const y = veri.yapilar.find(y => y.id === id);
      assert.ok(y && listelenebilir(y, true), ad + '/' + id);
      const kutu = new T.Box3().setFromObject(dugum, true);
      assert.ok(sinir.containsBox(kutu) && boy(kutu) > boy(temel) * 0.00001, id);
      let ucgen = 0;
      dugum.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry, p = g.getAttribute('position');
        assert.ok(p && p.count >= 3 && p.array.every(Number.isFinite), id);
        assert.equal(typeof o.raycast, 'function');
        if (g.index) assert.ok(g.index.array.every(i => i < p.count), id);
        ucgen += (g.index ?? p).count / 3;
      });
      assert.ok(Number.isInteger(ucgen) && ucgen > 0, id);
      adet++;
    }
  }
  assert.ok(adet > 0, 'Ek ağ bulunamadı');
});

test('Öğren ağları 15 maketin kaynak soru kayıtlarını değiştirmez', async () => {
  for (const { model } of JSON.parse(oku('dizin.json'))) {
    const { veri, once } = await incele(model);
    assert.deepEqual(sorular(veri), once, model);
    for (const y of veri.yapilar.filter(y => y.ek)) assert.equal(y.soru, false, y.id);
    assert.equal(new Set(veri.yapilar.map(y => y.id)).size, veri.yapilar.length, model);
  }
});
