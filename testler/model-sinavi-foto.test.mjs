// Fotoğraf desteği kapalı mı, depoda görsel ya da fotoğraf verisi var mı; yerleşim hesabı; böbrek sınav dışı listesi
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { konumla, sigdir } from '../foto.js';
import { FOTOGRAF, UYARI, SINAVDISI } from '../ayar.js';

const KOK = new URL('../', import.meta.url);
const oku = (ad) => JSON.parse(fs.readFileSync(new URL(ad, KOK)));
const veriler = oku('veri/dizin.json').map((d) => oku(`veri/${d.model}.json`));
const ATLA = new Set(['.git', '.claude', 'ekran', 'fotograf']);
const dosyalar = (dizin = KOK) => fs.readdirSync(dizin, { withFileTypes: true }).filter((e) => !ATLA.has(e.name))
  .flatMap((e) => (e.isDirectory() ? dosyalar(new URL(`${e.name}/`, dizin)) : [new URL(e.name, dizin)]));

test('fotoğraf desteği kapalı', () => assert.equal(FOTOGRAF, false));
test('görsel dosyası ve fotoğraf verisi yok', () => {
  for (const u of dosyalar()) assert.ok(!/\.(jpe?g|png|webp|gif|heic|tiff?|bmp|avif|pdf|mp4|mov)$/i.test(u.pathname) && !u.pathname.endsWith('foto.json'), u.pathname);
  for (const v of veriler) for (const y of v.yapilar) for (const k of ['fotograf', 'foto', 'kitap']) assert.equal(y[k], undefined, `${v.model}/${y.id}.${k}`);
});
test('metinlerde base64 görsel yok', () => {
  for (const u of dosyalar()) if (/\.(js|mjs|json|html|css|md)$/.test(u.pathname) && !u.pathname.includes('/testler/')) assert.ok(!/data:image\/[a-z]+;base64|\/9j\/4AAQ|iVBORw0KGgo/.test(fs.readFileSync(u, 'utf8')), u.pathname);
});
test('böbrek: uyarı var, sıraya bağlı yapılar sınav dışı ve veride mevcut', () => {
  assert.match(UYARI.bobrek, /sırası yanlış/);
  const b = veriler.find((v) => v.model === 'bobrek');
  assert.deepEqual(SINAVDISI.bobrek, ['a-renalis', 'v-renalis', 'pelvis-renalis']);
  for (const id of SINAVDISI.bobrek) assert.ok(b.yapilar.some((y) => y.id === id), id);
});
test('konumla: işaret ekranda kalır, büyük fotoğraf kenarda boşluk bırakmaz', () => {
  const resim = { en: 1600, boy: 1200 };
  for (const alan of [{ en: 940, boy: 592 }, { en: 375, boy: 330 }]) for (const x of [0.02, 0.5, 0.98]) for (const y of [0.02, 0.5, 0.98]) {
    const olcek = sigdir(resim, alan) * 4, k = konumla({ resim, alan, olcek, x, y });
    const X = k.sol + x * resim.en * olcek, Y = k.ust + y * resim.boy * olcek;
    assert.ok(X >= 0 && X <= alan.en && Y >= 0 && Y <= alan.boy);
    assert.ok(k.sol <= 0 && k.sol + resim.en * olcek >= alan.en - 0.01);
  }
});
